"""Authenticated portability and account deletion."""

from datetime import datetime, timezone
from fastapi import APIRouter, Depends, Request, HTTPException
from slowapi import Limiter
from slowapi.util import get_remote_address
from app.core.auth import get_current_user
from app.core.database import supabase

router = APIRouter(prefix="/account")
limiter = Limiter(key_func=get_remote_address)
TABLES = (
    "activities",
    "interruptions",
    "transactions",
    "budgets",
    "savings_goals",
    "recurring_transactions",
    "tasks",
    "goals",
    "habits",
    "habit_logs",
    "energy_logs",
    "daily_reflections",
    "weekly_reflections",
    "monthly_reflections",
    "product_feedback",
    "decision_workspaces",
    "decision_workspace_history",
    "decision_receipts",
)


@router.get("/export")
@limiter.limit("3/hour")
def export_account(request: Request, user_id: str = Depends(get_current_user)):
    data = {}
    for table in TABLES:
        rows = []
        offset = 0
        # Stable order and actual page size: exhaust the hosted API row limit.
        order = (
            "revision"
            if table in ("decision_workspaces", "decision_workspace_history")
            else "id"
        )
        while True:
            page = (
                supabase.table(table)
                .select("*")
                .eq("user_id", user_id)
                .order(order)
                .range(offset, offset + 499)
                .execute()
                .data
            )
            if not page:
                break
            rows.extend(page)
            offset += len(page)
        data[table] = rows
    data["profile"] = (
        supabase.table("profiles").select("*").eq("id", user_id).execute().data
    )
    return {"exported_at": datetime.now(timezone.utc).isoformat(), "data": data}


@router.delete("")
@limiter.limit("3/hour")
def delete_account(request: Request, user_id: str = Depends(get_current_user)):
    try:
        # Every owned table references auth.users ON DELETE CASCADE.
        supabase.auth.admin.delete_user(user_id)
    except Exception:
        raise HTTPException(
            503, "Account deletion could not be completed. Please retry."
        )
    return {"deleted": True}
