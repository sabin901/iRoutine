"""Restore a synthetic disposable database, never a production backup."""

import os
from pathlib import Path
import shutil
import subprocess
from uuid import uuid4
import pytest
import psycopg
from psycopg import sql
from psycopg.types.json import Jsonb
from test_decision_storage import install
from conftest import A


def test_synthetic_backup_can_be_restored(db, tmp_path):
    assert db.info.dbname.startswith("iroutine_test_")
    binary = Path(os.environ.get("PG_BIN", "/usr/bin"))
    dump = (
        str(binary / "pg_dump")
        if (binary / "pg_dump").exists()
        else shutil.which("pg_dump")
    )
    restore = (
        str(binary / "pg_restore")
        if (binary / "pg_restore").exists()
        else shutil.which("pg_restore")
    )
    if not dump or not restore:
        pytest.skip("Install PostgreSQL client tools to verify restore")
    install(db)
    state = {"accounts": [{"name": "Synthetic cash", "opening_cents": 12345}]}
    db.execute("SELECT save_decision_workspace(%s,0,%s)", (A, Jsonb(state)))
    archive = tmp_path / "synthetic.backup"
    args = [
        "--host",
        db.info.host,
        "--port",
        str(db.info.port),
        "--username",
        db.info.user,
        "--no-password",
    ]
    env = dict(os.environ)
    password = psycopg.conninfo.conninfo_to_dict(
        os.environ["TEST_DATABASE_ADMIN_URL"]
    ).get("password")
    if password:
        env["PGPASSWORD"] = password
    subprocess.run(
        [dump, *args, "--format=custom", "--file", str(archive), db.info.dbname],
        check=True,
        capture_output=True,
        env=env,
    )
    restored = "iroutine_restore_" + uuid4().hex
    admin_url = os.environ["TEST_DATABASE_ADMIN_URL"]
    with psycopg.connect(admin_url, autocommit=True) as admin:
        admin.execute(sql.SQL("CREATE DATABASE {}").format(sql.Identifier(restored)))
        try:
            subprocess.run(
                [restore, *args, "--exit-on-error", "--dbname", restored, str(archive)],
                check=True,
                capture_output=True,
                env=env,
            )
            with psycopg.connect(admin_url, dbname=restored) as check:
                assert (
                    check.execute(
                        "SELECT state FROM decision_workspaces WHERE user_id=%s", (A,)
                    ).fetchone()[0]
                    == state
                )
                assert check.execute(
                    "SELECT relrowsecurity FROM pg_class WHERE relname='decision_workspaces'"
                ).fetchone()[0]
                assert (
                    check.execute(
                        "SELECT count(*) FROM decision_workspace_history"
                    ).fetchone()[0]
                    == 1
                )
        finally:
            admin.execute(
                sql.SQL("DROP DATABASE {} WITH (FORCE)").format(
                    sql.Identifier(restored)
                )
            )
