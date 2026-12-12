"""Regression gates for cross-user access, migration safety, and analytics totals."""

from datetime import date
from decimal import Decimal

import pytest

from conftest import A, B, HABIT_A, HABIT_B, DATABASE


def seed_analytics(db):
    for user in (A, B):
        for hour in (9, 10):
            db.execute(
                "INSERT INTO activities (user_id, category, start_time, end_time) "
                "VALUES (%s, 'Work', %s, %s)",
                (user, f"2026-12-09 {hour}:00+00", f"2026-12-09 {hour + 1}:00+00"),
            )
        for amount in (10, 20):
            db.execute(
                "INSERT INTO transactions (user_id, amount, type, category, date) "
                "VALUES (%s, %s, 'expense', 'Food', '2026-12-09')",
                (user, amount),
            )
        db.execute(
            "INSERT INTO transactions (user_id, amount, type, category, date) "
            "VALUES (%s, 100, 'income', 'Work', '2026-12-09')",
            (user,),
        )
        for _ in range(2):
            db.execute(
                "INSERT INTO interruptions (user_id, time, type) "
                "VALUES (%s, '2026-12-09 09:30+00', 'Phone')",
                (user,),
            )
        db.execute(
            "INSERT INTO energy_logs (user_id, date, energy_level, stress_level) "
            "VALUES (%s, '2026-12-09', 3, 3)",
            (user,),
        )
        db.execute(
            "INSERT INTO tasks (user_id, title, due_date) VALUES (%s, 'Task', '2026-12-09')",
            (user,),
        )


@pytest.mark.parametrize("user", [A, B])
@pytest.mark.parametrize(
    "view",
    [
        "time_money_correlation",
        "energy_spending_correlation",
        "interruption_task_correlation",
    ],
)
def test_views_obey_callers_rls(db, user, view):
    from psycopg import sql

    seed_analytics(db)
    db.execute("SET ROLE authenticated")
    db.execute("SELECT set_config('request.jwt.claim.sub', %s, false)", (user,))
    rows = db.execute(
        sql.SQL("SELECT user_id FROM {}").format(sql.Identifier(view))
    ).fetchall()
    assert [str(row[0]) for row in rows] == [user]


def test_time_money_totals_do_not_multiply_joined_rows(db):
    seed_analytics(db)
    row = db.execute(
        "SELECT activity_count, total_hours, interruption_count, daily_expenses, daily_income "
        "FROM time_money_correlation WHERE user_id = %s",
        (A,),
    ).fetchone()
    assert row == (2, Decimal("2"), 2, Decimal("30"), Decimal("100"))


@pytest.mark.parametrize("role", ["authenticated", "service_role"])
def test_database_rejects_cross_owner_habit_links(db, role):
    from psycopg import errors, sql

    db.execute(sql.SQL("SET ROLE {}").format(sql.Identifier(role)))
    db.execute("SELECT set_config('request.jwt.claim.sub', %s, false)", (A,))
    with pytest.raises(errors.ForeignKeyViolation):
        db.execute(
            "INSERT INTO habit_logs (habit_id, user_id, date) VALUES (%s, %s, CURRENT_DATE)",
            (HABIT_B, A),
        )


@pytest.mark.parametrize("existing_log", [False, True])
def test_api_cannot_write_another_users_habit(client, db, existing_log):
    if existing_log:
        db.execute(
            "INSERT INTO habit_logs (habit_id, user_id, date, completed) "
            "VALUES (%s, %s, CURRENT_DATE, false)",
            (HABIT_B, B),
        )
    before = db.execute("SELECT * FROM habit_logs").fetchall()
    habit_before = db.execute(
        "SELECT * FROM habits WHERE id = %s", (HABIT_B,)
    ).fetchone()
    response = client.post(
        "/api/planner/habits/log",
        json={
            "habit_id": HABIT_B,
            "date": date.today().isoformat(),
            "completed": True,
        },
    )
    assert response.status_code == 404
    assert db.execute("SELECT * FROM habit_logs").fetchall() == before
    assert (
        db.execute("SELECT * FROM habits WHERE id = %s", (HABIT_B,)).fetchone()
        == habit_before
    )


def test_owner_can_log_and_repeat_without_duplicate(client, db):
    payload = {"habit_id": HABIT_A, "date": date.today().isoformat(), "completed": True}
    first = client.post("/api/planner/habits/log", json=payload)
    second = client.post("/api/planner/habits/log", json={**payload, "note": "updated"})
    assert first.status_code == second.status_code == 200
    assert first.json()["id"] == second.json()["id"]
    assert second.json()["note"] == "updated"
    assert db.execute("SELECT count(*) FROM habit_logs").fetchone()[0] == 1
    assert db.execute(
        "SELECT current_streak, best_streak FROM habits WHERE id = %s",
        (HABIT_A,),
    ).fetchone() == (1, 1)


def test_api_missing_habit_returns_404(client):
    response = client.post(
        "/api/planner/habits/log",
        json={
            "habit_id": "10000000-0000-0000-0000-000000000099",
            "date": date.today().isoformat(),
        },
    )
    assert response.status_code == 404


def test_patch_preflight_for_allowed_frontend(client):
    from app.core.config import settings

    origin = settings.cors_origins_list[0]
    response = client.options(
        "/api/planner/tasks/example",
        headers={
            "Origin": origin,
            "Access-Control-Request-Method": "PATCH",
            "Access-Control-Request-Headers": "authorization,content-type",
        },
    )
    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == origin


def test_schema_and_migration_are_repeatable(db):
    schema = (DATABASE / "complete_schema.sql").read_text()
    migration = (DATABASE / "migrations/202612090001_trust_foundation.sql").read_text()
    db.execute(schema)
    db.execute(migration)
    db.execute(migration)
    seed_analytics(db)
    db.execute("SET ROLE authenticated")
    db.execute("SELECT set_config('request.jwt.claim.sub', %s, false)", (A,))
    assert db.execute("SELECT count(*) FROM time_money_correlation").fetchone()[0] == 1


def legacy_habit_constraints(db):
    db.execute(
        "ALTER TABLE habit_logs DROP CONSTRAINT IF EXISTS habit_logs_habit_owner_fkey"
    )
    db.execute("ALTER TABLE habits DROP CONSTRAINT IF EXISTS habits_id_user_id_key")


def test_migration_upgrades_existing_rows_and_views(db):
    legacy_habit_constraints(db)
    # Restore the actual old view shape to catch CREATE OR REPLACE type conflicts.
    db.execute("""
        CREATE OR REPLACE VIEW time_money_correlation WITH (security_invoker = false) AS
        SELECT a.user_id, DATE(a.start_time) AS date,
            COUNT(DISTINCT a.id) AS activity_count,
            SUM(EXTRACT(EPOCH FROM (a.end_time - a.start_time))/3600) AS total_hours,
            COUNT(DISTINCT i.id) AS interruption_count,
            COALESCE(SUM(CASE WHEN t.type = 'expense' THEN t.amount ELSE 0 END), 0) AS daily_expenses,
            COALESCE(SUM(CASE WHEN t.type = 'income' THEN t.amount ELSE 0 END), 0) AS daily_income
        FROM activities a
        LEFT JOIN interruptions i ON i.user_id = a.user_id AND DATE(i.time) = DATE(a.start_time)
        LEFT JOIN transactions t ON t.user_id = a.user_id AND t.date = DATE(a.start_time)
        GROUP BY a.user_id, DATE(a.start_time);
        ALTER VIEW energy_spending_correlation SET (security_invoker = false);
        ALTER VIEW interruption_task_correlation SET (security_invoker = false);
    """)
    db.execute(
        "INSERT INTO habit_logs (habit_id, user_id, date) VALUES (%s, %s, CURRENT_DATE)",
        (HABIT_A, A),
    )
    before = db.execute("SELECT * FROM habit_logs").fetchall()
    db.execute((DATABASE / "migrations/202612090001_trust_foundation.sql").read_text())
    assert db.execute("SELECT * FROM habit_logs").fetchall() == before
    test_time_money_totals_do_not_multiply_joined_rows(db)
    db.execute("SET ROLE authenticated")
    db.execute("SELECT set_config('request.jwt.claim.sub', %s, false)", (A,))
    for view in (
        "time_money_correlation",
        "energy_spending_correlation",
        "interruption_task_correlation",
    ):
        from psycopg import sql

        assert (
            db.execute(
                sql.SQL("SELECT count(*) FROM {}").format(sql.Identifier(view))
            ).fetchone()[0]
            == 1
        )
    db.execute("RESET ROLE")
    test_database_rejects_cross_owner_habit_links(db, "service_role")


def test_view_without_claim_has_no_user_data(db):
    seed_analytics(db)
    db.execute("SET ROLE authenticated")
    assert db.execute("SELECT count(*) FROM time_money_correlation").fetchone()[0] == 0


def test_activity_only_day_has_zero_related_totals(db):
    db.execute(
        "INSERT INTO activities (user_id, category, start_time, end_time) "
        "VALUES (%s, 'Work', '2026-12-09 09:00+00', '2026-12-09 10:00+00')",
        (A,),
    )
    assert db.execute(
        "SELECT activity_count, total_hours, interruption_count, daily_expenses, daily_income "
        "FROM time_money_correlation"
    ).fetchone() == (1, Decimal("1"), 0, Decimal("0"), Decimal("0"))


def test_owner_direct_write_and_delete_cascade(db):
    db.execute("SET ROLE authenticated")
    db.execute("SELECT set_config('request.jwt.claim.sub', %s, false)", (A,))
    db.execute(
        "INSERT INTO habit_logs (habit_id, user_id, date) VALUES (%s, %s, CURRENT_DATE)",
        (HABIT_A, A),
    )
    db.execute("DELETE FROM habits WHERE id = %s", (HABIT_A,))
    assert db.execute("SELECT count(*) FROM habit_logs").fetchone()[0] == 0


def test_migration_aborts_on_existing_cross_owner_data(db):
    from psycopg.errors import RaiseException

    legacy_habit_constraints(db)
    db.execute("ALTER VIEW time_money_correlation SET (security_invoker = false)")
    db.execute(
        "INSERT INTO habit_logs (habit_id, user_id, date) VALUES (%s, %s, CURRENT_DATE)",
        (HABIT_B, A),
    )
    with pytest.raises(RaiseException, match="cross-owner habit logs"):
        db.execute(
            (DATABASE / "migrations/202612090001_trust_foundation.sql").read_text()
        )
    db.execute("ROLLBACK")
    assert db.execute("SELECT count(*) FROM habit_logs").fetchone()[0] == 1
    assert db.execute(
        "SELECT reloptions FROM pg_class WHERE oid = 'time_money_correlation'::regclass"
    ).fetchone()[0] == ["security_invoker=false"]
