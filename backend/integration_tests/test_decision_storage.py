import json
from pathlib import Path
import pytest
from psycopg.types.json import Jsonb
from conftest import A, B

MIGRATIONS = Path(__file__).resolve().parents[1] / "database" / "migrations"


def install(db):
    db.execute(
        "DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon NOLOGIN; END IF; END $$"
    )
    db.execute((MIGRATIONS / "202612120001_linked_ownership.sql").read_text())
    db.execute((MIGRATIONS / "202612120002_decision_workspace.sql").read_text())


def test_atomic_versions_history_and_isolation(db):
    install(db)
    install(db)
    state = {"accounts": [], "events": []}
    assert (
        db.execute(
            "SELECT save_decision_workspace(%s,0,%s)", (A, Jsonb(state))
        ).fetchone()[0]
        == 1
    )
    assert (
        db.execute(
            "SELECT save_decision_workspace(%s,0,%s)", (A, Jsonb(state))
        ).fetchone()[0]
        is None
    )
    assert (
        db.execute(
            "SELECT save_decision_workspace(%s,1,%s)", (A, Jsonb(state))
        ).fetchone()[0]
        == 2
    )
    assert (
        db.execute(
            "SELECT count(*) FROM decision_workspace_history WHERE user_id=%s", (A,)
        ).fetchone()[0]
        == 2
    )
    db.execute("SET ROLE authenticated")
    db.execute("SELECT set_config('request.jwt.claim.sub',%s,false)", (B,))
    assert db.execute("SELECT * FROM decision_workspaces").fetchall() == []
    assert db.execute("SELECT * FROM decision_workspace_history").fetchall() == []
    with pytest.raises(Exception, match="permission denied"):
        db.execute("SELECT save_decision_workspace(%s,2,%s)", (A, Jsonb(state)))
    db.execute("SELECT set_config('request.jwt.claim.sub',%s,false)", (A,))
    assert len(db.execute("SELECT * FROM decision_workspaces").fetchall()) == 1
    with pytest.raises(Exception, match="permission denied"):
        db.execute("UPDATE decision_workspaces SET state=%s", (Jsonb({}),))
    db.execute("RESET ROLE")


def test_linked_record_owner_and_delete_preservation(db):
    install(db)
    activity = db.execute(
        "INSERT INTO activities(user_id,category,start_time,end_time) VALUES (%s,'Work',now(),now()+interval '1 hour') RETURNING id",
        (A,),
    ).fetchone()[0]
    with pytest.raises(Exception, match="interruptions_activity_owner_fk"):
        db.execute(
            "INSERT INTO interruptions(user_id,activity_id,time,type) VALUES (%s,%s,now(),'Phone')",
            (B, activity),
        )
    db.execute(
        "INSERT INTO interruptions(user_id,activity_id,time,type) VALUES (%s,%s,now(),'Phone')",
        (A, activity),
    )
    db.execute("DELETE FROM activities WHERE id=%s", (activity,))
    assert db.execute("SELECT user_id,activity_id FROM interruptions").fetchone() == (
        pytest.importorskip("uuid").UUID(A),
        None,
    )


def test_decision_http_roundtrip_stale_receipt_and_conflict(db, monkeypatch):
    from types import SimpleNamespace
    from uuid import uuid4
    from psycopg.rows import dict_row
    from fastapi.testclient import TestClient
    from app.routers import decisions
    from app.core.auth import get_current_user
    from conftest import Query
    from main import app

    install(db)

    class DecisionQuery(Query):
        def insert(self, payload):
            self.payload = payload
            return self

        def execute(self):
            if self.payload is None:
                return super().execute()
            from psycopg import sql

            with db.cursor(row_factory=dict_row) as cur:
                cur.execute(
                    sql.SQL("INSERT INTO {} ({}) VALUES ({}) RETURNING *").format(
                        sql.Identifier(self.table),
                        sql.SQL(",").join(map(sql.Identifier, self.payload)),
                        sql.SQL(",").join(sql.Placeholder() for _ in self.payload),
                    ),
                    [
                        Jsonb(v) if isinstance(v, dict) else v
                        for v in self.payload.values()
                    ],
                )
                return SimpleNamespace(
                    data=json.loads(json.dumps(cur.fetchall(), default=str))
                )

    def rpc(name, params):
        assert name == "save_decision_workspace"
        return SimpleNamespace(
            execute=lambda: SimpleNamespace(
                data=db.execute(
                    "SELECT save_decision_workspace(%s,%s,%s)",
                    (params["p_user"], params["p_revision"], Jsonb(params["p_state"])),
                ).fetchone()[0]
            )
        )

    monkeypatch.setattr(
        decisions,
        "supabase",
        SimpleNamespace(table=lambda name: DecisionQuery(db, name), rpc=rpc),
    )
    db.execute("SET ROLE service_role")
    app.dependency_overrides[get_current_user] = lambda: A
    try:
        with TestClient(app) as client:
            state = client.get("/api/decisions/workspace").json()
            assert state["revision"] == 0
            state["state"]["accounts"] = [
                {
                    "id": str(uuid4()),
                    "name": "Cash",
                    "opening_date": "2026-12-07",
                    "opening_cents": 300000,
                }
            ]
            saved = client.put("/api/decisions/workspace", json=state)
            assert saved.status_code == 200
            assert client.put("/api/decisions/workspace", json=state).status_code == 409
            evaluated = client.post(
                "/api/decisions/evaluate",
                json={"revision": 1, "start": "2026-12-07", "deadline": "2027-01-10"},
            )
            assert evaluated.status_code == 200, evaluated.text
            receipt = evaluated.json()
            assert receipt["result"]["baseline"]["final_cents"] == 300000
            updated = saved.json()
            updated["state"]["minimum_buffer_cents"] = 10000
            assert (
                client.put("/api/decisions/workspace", json=updated).status_code == 200
            )
            assert client.get("/api/decisions/receipts/" + receipt["id"]).json()[
                "stale"
            ]
            app.dependency_overrides[get_current_user] = lambda: B
            assert client.get("/api/decisions/workspace").json()["revision"] == 0
            assert (
                client.get("/api/decisions/receipts/" + receipt["id"]).status_code
                == 404
            )
    finally:
        app.dependency_overrides.pop(get_current_user, None)
        db.execute("RESET ROLE")


def test_calendar_helper_and_account_cascade(db):
    from datetime import date

    install(db)
    db.execute((MIGRATIONS / "202612120003_calendar_helpers.sql").read_text())
    assert db.execute("SELECT get_week_start('2026-12-13'::date)").fetchone()[
        0
    ] == date(2026, 12, 7)
    db.execute("SELECT save_decision_workspace(%s,0,%s)", (A, Jsonb({"accounts": []})))
    db.execute("DELETE FROM auth.users WHERE id=%s", (A,))
    assert (
        db.execute(
            "SELECT * FROM decision_workspaces WHERE user_id=%s", (A,)
        ).fetchall()
        == []
    )
    assert (
        db.execute(
            "SELECT * FROM decision_workspace_history WHERE user_id=%s", (A,)
        ).fetchall()
        == []
    )


def test_feedback_migration_from_hosted_schema_gap(db):
    db.execute("DROP TABLE product_feedback")
    db.execute(
        "DO $$ BEGIN IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon NOLOGIN; END IF; END $$"
    )
    migration = (MIGRATIONS / "202612120004_product_feedback.sql").read_text()
    db.execute(migration)
    db.execute(migration)
    db.execute("SET ROLE authenticated")
    db.execute("SELECT set_config('request.jwt.claim.sub',%s,false)", (A,))
    db.execute(
        "INSERT INTO product_feedback(user_id,rating,message) VALUES (%s,5,'Useful forecast')",
        (A,),
    )
    db.execute("SELECT set_config('request.jwt.claim.sub',%s,false)", (B,))
    assert db.execute("SELECT count(*) FROM product_feedback").fetchone()[0] == 0
    with pytest.raises(Exception, match="row-level security"):
        db.execute(
            "INSERT INTO product_feedback(user_id,rating,message) VALUES (%s,5,'Wrong account')",
            (A,),
        )
    db.execute("RESET ROLE")
