"""Real SQL tests. Each test gets a disposable database on a local test server."""

import json
import os
from pathlib import Path
from types import SimpleNamespace
from uuid import uuid4

import pytest

os.environ.setdefault("SUPABASE_URL", "https://placeholder.supabase.co")
os.environ.setdefault("SUPABASE_SERVICE_ROLE_KEY", "test-service-role-key")
os.environ.setdefault("SUPABASE_ANON_KEY", "test-anon-key")

DATABASE = Path(__file__).resolve().parents[1] / "database"
A = "00000000-0000-0000-0000-000000000001"
B = "00000000-0000-0000-0000-000000000002"
HABIT_A = "10000000-0000-0000-0000-000000000001"
HABIT_B = "10000000-0000-0000-0000-000000000002"


@pytest.fixture
def db():
    admin_url = os.environ.get("TEST_DATABASE_ADMIN_URL")
    if not admin_url:
        pytest.skip("Set TEST_DATABASE_ADMIN_URL to a disposable PostgreSQL 15+ server")
    import psycopg
    from psycopg import sql

    name = "iroutine_test_" + uuid4().hex
    with psycopg.connect(admin_url, autocommit=True) as admin:
        # Roles are cluster-wide; these names mirror Supabase's database roles.
        for role, attributes in (
            ("authenticated", "NOLOGIN"),
            ("service_role", "NOLOGIN BYPASSRLS"),
        ):
            if not admin.execute(
                "SELECT 1 FROM pg_roles WHERE rolname = %s", (role,)
            ).fetchone():
                admin.execute(
                    sql.SQL("CREATE ROLE {} " + attributes).format(sql.Identifier(role))
                )
        admin.execute(sql.SQL("CREATE DATABASE {}").format(sql.Identifier(name)))
        try:
            with psycopg.connect(admin_url, dbname=name, autocommit=True) as conn:
                conn.execute("""
                    CREATE SCHEMA auth;
                    CREATE TABLE auth.users (
                        id UUID PRIMARY KEY, email TEXT,
                        raw_user_meta_data JSONB DEFAULT '{}'::jsonb
                    );
                    CREATE FUNCTION auth.uid() RETURNS UUID LANGUAGE sql STABLE AS $$
                        SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
                    $$;
                    GRANT USAGE ON SCHEMA auth TO authenticated, service_role;
                    GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated, service_role;
                    """)
                conn.execute((DATABASE / "complete_schema.sql").read_text())
                conn.execute(
                    "INSERT INTO auth.users (id, email) VALUES (%s, %s), (%s, %s)",
                    (A, "a@example.test", B, "b@example.test"),
                )
                conn.execute(
                    "INSERT INTO habits (id, user_id, name) VALUES (%s, %s, 'A'), (%s, %s, 'B')",
                    (HABIT_A, A, HABIT_B, B),
                )
                yield conn
        finally:
            admin.execute(
                sql.SQL("DROP DATABASE {} WITH (FORCE)").format(sql.Identifier(name))
            )


class Query:
    """Small Supabase query adapter executing planner calls against real PostgreSQL.

    SQL constraints and filters execute normally, including under service_role.
    This does not simulate hosted Auth or the PostgREST HTTP server.
    """

    def __init__(self, conn, table):
        self.conn, self.table = conn, table
        self.filters = []
        self.payload = None
        self.operation = "select"
        self.conflict = None
        self.sort = None
        self.one = False

    def select(self, columns):
        return self

    def eq(self, column, value):
        self.filters.append((column, value))
        return self

    def order(self, column, desc=False):
        self.sort = (column, desc)
        return self

    def single(self):
        self.one = True
        return self

    def upsert(self, payload, on_conflict):
        self.operation, self.payload, self.conflict = "insert", payload, on_conflict
        return self

    def update(self, payload):
        self.operation, self.payload = "update", payload
        return self

    def execute(self):
        from psycopg import sql
        from psycopg.rows import dict_row

        params = []
        if self.operation == "select":
            statement = sql.SQL("SELECT * FROM {}").format(sql.Identifier(self.table))
        elif self.operation == "insert":
            columns = list(self.payload)
            statement = sql.SQL(
                "INSERT INTO {} ({}) VALUES ({}) ON CONFLICT ({}) DO UPDATE SET {}"
            ).format(
                sql.Identifier(self.table),
                sql.SQL(", ").join(map(sql.Identifier, columns)),
                sql.SQL(", ").join(sql.Placeholder() for _ in columns),
                sql.SQL(", ").join(map(sql.Identifier, self.conflict.split(","))),
                sql.SQL(", ").join(
                    sql.SQL("{} = EXCLUDED.{}").format(
                        sql.Identifier(c), sql.Identifier(c)
                    )
                    for c in columns
                ),
            )
            params.extend(self.payload.values())
        else:
            statement = sql.SQL("UPDATE {} SET {}").format(
                sql.Identifier(self.table),
                sql.SQL(", ").join(
                    sql.SQL("{} = %s").format(sql.Identifier(c)) for c in self.payload
                ),
            )
            params.extend(self.payload.values())
        if self.filters:
            statement += sql.SQL(" WHERE ") + sql.SQL(" AND ").join(
                sql.SQL("{} = %s").format(sql.Identifier(c)) for c, _ in self.filters
            )
            params.extend(value for _, value in self.filters)
        if self.sort:
            statement += sql.SQL(" ORDER BY {} {}").format(
                sql.Identifier(self.sort[0]), sql.SQL("DESC" if self.sort[1] else "ASC")
            )
        if self.operation != "select":
            statement += sql.SQL(" RETURNING *")
        with self.conn.cursor(row_factory=dict_row) as cursor:
            cursor.execute(statement, params)
            rows = json.loads(json.dumps(cursor.fetchall(), default=str))
        return SimpleNamespace(data=(rows[0] if rows else None) if self.one else rows)


@pytest.fixture
def client(db, monkeypatch):
    from fastapi.testclient import TestClient
    from app.core.auth import get_current_user
    from app.routers import planner
    from main import app

    # Exercise service-role bypass: the API must enforce ownership itself.
    db.execute("SET ROLE service_role")
    monkeypatch.setattr(
        planner, "supabase", SimpleNamespace(table=lambda t: Query(db, t))
    )
    app.dependency_overrides[get_current_user] = lambda: A
    try:
        with TestClient(app) as http:
            yield http
    finally:
        app.dependency_overrides.pop(get_current_user, None)
        db.execute("RESET ROLE")
