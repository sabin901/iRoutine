"""Authenticated persistence and deterministic decision calculation boundary."""

from uuid import UUID, uuid4
from hashlib import sha256
import csv
import io
from decimal import Decimal, InvalidOperation
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field, ValidationError
from slowapi import Limiter
from slowapi.util import get_remote_address
from app.core.auth import get_current_user
from app.core.database import supabase
from app.services.calculations.decisions import (
    Workspace,
    Evaluation,
    CashEvent,
    compare,
)

router = APIRouter(prefix="/decisions")
limiter = Limiter(key_func=get_remote_address)


class SaveWorkspace(BaseModel):
    model_config = ConfigDict(extra="forbid")
    revision: int = Field(ge=0)
    state: Workspace


class EvaluateRequest(Evaluation):
    revision: int = Field(ge=1)


class ImportRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    account_id: UUID
    source: str = Field(min_length=1, max_length=80)
    csv_text: str = Field(max_length=250_000)


def read_workspace(user_id):
    result = (
        supabase.table("decision_workspaces")
        .select("revision,state")
        .eq("user_id", user_id)
        .execute()
    )
    return (
        result.data[0]
        if result.data
        else {"revision": 0, "state": Workspace().model_dump(mode="json")}
    )


@router.get("/workspace")
@limiter.limit("60/minute")
def get_workspace(request: Request, user_id: str = Depends(get_current_user)):
    return read_workspace(user_id)


@router.put("/workspace")
@limiter.limit("30/minute")
def save_workspace(
    request: Request, payload: SaveWorkspace, user_id: str = Depends(get_current_user)
):
    revision = (
        supabase.rpc(
            "save_decision_workspace",
            {
                "p_user": user_id,
                "p_revision": payload.revision,
                "p_state": payload.state.model_dump(mode="json"),
            },
        )
        .execute()
        .data
    )
    if revision is None:
        raise HTTPException(
            409, "Your records changed in another session. Reload before saving."
        )
    return {"revision": revision, "state": payload.state.model_dump(mode="json")}


@router.post("/evaluate")
@limiter.limit("10/minute")
def evaluate(
    request: Request, payload: EvaluateRequest, user_id: str = Depends(get_current_user)
):
    current = read_workspace(user_id)
    if current["revision"] != payload.revision:
        raise HTTPException(409, "Records changed. Reload before comparing.")
    try:
        state = Workspace.model_validate(current["state"])
        result = compare(state, payload)
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc
    receipt = {
        "id": str(uuid4()),
        "user_id": user_id,
        "revision": current["revision"],
        "inputs": {
            "state": state.model_dump(mode="json"),
            "evaluation": payload.model_dump(mode="json"),
        },
        "result": result,
    }
    saved = supabase.table("decision_receipts").insert(receipt).execute().data[0]
    saved["stale"] = read_workspace(user_id)["revision"] != current["revision"]
    return saved


@router.get("/receipts")
@limiter.limit("60/minute")
def list_receipts(request: Request, user_id: str = Depends(get_current_user)):
    return (
        supabase.table("decision_receipts")
        .select("id,revision,created_at")
        .eq("user_id", user_id)
        .order("created_at", desc=True)
        .limit(10)
        .execute()
        .data
    )


@router.get("/receipts/{receipt_id}")
@limiter.limit("60/minute")
def get_receipt(
    request: Request, receipt_id: UUID, user_id: str = Depends(get_current_user)
):
    rows = (
        supabase.table("decision_receipts")
        .select("*")
        .eq("id", str(receipt_id))
        .eq("user_id", user_id)
        .execute()
        .data
    )
    if not rows:
        raise HTTPException(404, "Receipt not found")
    receipt = rows[0]
    receipt["stale"] = read_workspace(user_id)["revision"] != receipt["revision"]
    return receipt


def parse_import(payload: ImportRequest, state: Workspace):
    reader = csv.DictReader(io.StringIO(payload.csv_text))
    required = {"external_id", "name", "date", "amount", "kind", "state"}
    if not required.issubset(set(reader.fieldnames or [])):
        raise ValueError("CSV needs external_id,name,date,amount,kind,state columns")
    existing = {e.import_key: e for e in state.events if e.import_key}
    imported = []
    seen = set()
    skipped = 0
    for number, row in enumerate(reader, 2):
        if number > 1001:
            raise ValueError("Import at most 1000 payments at a time")
        if any(row.get(column) is None for column in required) or None in row:
            raise ValueError(f"Row {number}: column count does not match the header")
        external = row["external_id"].strip()
        if not external or row["kind"] not in ("income", "expense"):
            raise ValueError(
                f"Row {number}: an external ID and income/expense kind are required"
            )
        amount = Decimal(row["amount"])
        if (
            not amount.is_finite()
            or amount < 0
            or amount != amount.quantize(Decimal("0.01"))
        ):
            raise ValueError(
                f"Row {number}: use a nonnegative amount with at most two decimals"
            )
        key = sha256(
            f"{payload.account_id}:{payload.source}:{external}".encode()
        ).hexdigest()
        event = CashEvent(
            id=uuid4(),
            name=row["name"],
            account_id=payload.account_id,
            kind=row["kind"],
            amount_cents=int(amount * 100),
            on=row["date"],
            state=row["state"],
            evidence="user_confirmed",
            import_key=key,
        )
        if key in seen:
            raise ValueError(f"Row {number}: repeated external ID in this file")
        seen.add(key)
        if key in existing:
            old = existing[key]
            if old.model_dump(exclude={"id"}) != event.model_dump(exclude={"id"}):
                raise ValueError(
                    f"Row {number}: existing payment differs; reconcile it manually"
                )
            skipped += 1
        else:
            imported.append(event)
    next_state = Workspace.model_validate(
        {**state.model_dump(), "events": [*state.events, *imported]}
    )
    return {
        "state": next_state.model_dump(mode="json"),
        "added": len(imported),
        "skipped": skipped,
    }


@router.post("/imports/preview")
@limiter.limit("20/minute")
def preview_import(
    request: Request, payload: ImportRequest, user_id: str = Depends(get_current_user)
):
    current = read_workspace(user_id)
    try:
        result = parse_import(payload, Workspace.model_validate(current["state"]))
    except (ValueError, InvalidOperation, KeyError) as exc:
        raise HTTPException(422, str(exc)) from exc
    return {**result, "revision": current["revision"]}
