#!/usr/bin/env python3
"""Explicit hosted Auth/PostgREST smoke test using two disposable accounts.

Run with backend/venv/bin/python scripts/verify_hosted.py after migrations.
Reads backend/.env; creates synthetic users and deletes only those users.
Does not test deployed frontend/backend or email delivery.
"""

from datetime import date, timedelta
import os
from pathlib import Path
import secrets
import sys
from uuid import uuid4

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))
os.chdir(ROOT / "backend")
from app.core.config import settings
from app.core.database import supabase
from fastapi.testclient import TestClient
from supabase import create_client
from main import app

if settings.SUPABASE_URL != "https://nbylefpryatipeotqvis.supabase.co":
    sys.exit("This verification is scoped to the authorized iRoutine project.")
if any(
    "REPLACE_WITH_" in key
    for key in (settings.SUPABASE_ANON_KEY, settings.SUPABASE_SERVICE_ROLE_KEY)
):
    sys.exit("Configure backend/.env API keys before running hosted verification.")

created = []
try:
    sessions = []
    for index in range(2):
        email = f"iroutine-smoke-{uuid4().hex}@example.test"
        password = secrets.token_urlsafe(32)
        user = supabase.auth.admin.create_user(
            {
                "email": email,
                "password": password,
                "email_confirm": True,
                "user_metadata": {"name": "Disposable release verification"},
            }
        ).user
        created.append(user.id)
        public = create_client(settings.SUPABASE_URL, settings.SUPABASE_ANON_KEY)
        session = public.auth.sign_in_with_password(
            {"email": email, "password": password}
        ).session
        sessions.append(({"Authorization": f"Bearer {session.access_token}"}, public))
    a, b = sessions[0][0], sessions[1][0]
    today = date.today()
    account_id = str(uuid4())
    state = {
        "accounts": [
            {
                "id": account_id,
                "name": "Synthetic cash",
                "opening_date": str(today),
                "opening_cents": 10000,
            }
        ],
        "events": [],
    }
    with TestClient(app) as client:
        assert client.get("/ready").status_code == 200
        assert client.get("/api/decisions/workspace").status_code in (401, 403)
        saved = client.put(
            "/api/decisions/workspace", headers=a, json={"revision": 0, "state": state}
        )
        assert saved.status_code == 200, "Workspace write failed"
        assert saved.json()["revision"] == 1
        assert client.get("/api/decisions/workspace", headers=b).json()["revision"] == 0
        assert (
            client.put(
                "/api/decisions/workspace",
                headers=a,
                json={"revision": 0, "state": state},
            ).status_code
            == 409
        )
        receipt = client.post(
            "/api/decisions/evaluate",
            headers=a,
            json={
                "revision": 1,
                "start": str(today),
                "deadline": str(today + timedelta(days=7)),
            },
        )
        assert receipt.status_code == 200, "Evaluation failed"
        receipt_id = receipt.json()["id"]
        assert (
            client.get(f"/api/decisions/receipts/{receipt_id}", headers=b).status_code
            == 404
        )
        assert (
            client.get(f"/api/decisions/receipts/{receipt_id}", headers=a).json()[
                "stale"
            ]
            is False
        )
        assert (
            client.put(
                "/api/decisions/workspace",
                headers=a,
                json={"revision": 1, "state": state},
            ).status_code
            == 200
        )
        assert (
            client.get(f"/api/decisions/receipts/{receipt_id}", headers=a).json()[
                "stale"
            ]
            is True
        )
        assert (
            sessions[1][1].table("decision_workspaces").select("*").execute().data == []
        )
        try:
            sessions[0][1].table("decision_workspaces").update({"revision": 999}).eq(
                "user_id", created[0]
            ).execute()
        except Exception:
            pass
        else:
            raise AssertionError("Authenticated direct workspace writes must be denied")
        exported = client.get("/api/account/export", headers=a)
        assert exported.status_code == 200, "Complete account export failed"
        assert (
            exported.json()["data"]["decision_workspaces"][0]["user_id"] == created[0]
        )
        deleted = client.delete("/api/account", headers=a)
        assert deleted.status_code == 200, "Disposable account deletion failed"
        assert (
            supabase.table("decision_workspaces")
            .select("*")
            .eq("user_id", created[0])
            .execute()
            .data
            == []
        )
        assert (
            supabase.table("decision_receipts")
            .select("*")
            .eq("user_id", created[0])
            .execute()
            .data
            == []
        )
        created.pop(0)
    print(
        "PASS: hosted Auth login, ownership isolation, workspace CAS, comparison receipts, stale detection, RLS, export, deletion and cascade."
    )
finally:
    for user_id in created:
        supabase.auth.admin.delete_user(user_id)
    print("Disposable verification accounts cleaned up.")
