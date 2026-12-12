#!/usr/bin/env python3
"""Read-only PostgreSQL backup; password is prompted, never an argument or file."""

import argparse
from datetime import datetime, timezone
import getpass
import hashlib
import json
import os
import re
from pathlib import Path
import shutil
import subprocess
import sys

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--host", required=True)
parser.add_argument("--port", default="5432")
parser.add_argument("--user", required=True)
parser.add_argument("--database", default="postgres")
parser.add_argument("--pg-bin", default="")
args = parser.parse_args()


def binary(name):
    candidate = Path(args.pg_bin) / name if args.pg_bin else None
    found = str(candidate) if candidate and candidate.is_file() else shutil.which(name)
    if not found:
        sys.exit(
            f"{name} is missing. Install PostgreSQL client tools and supply --pg-bin."
        )
    return found


psql, dump, restore, dumpall = [
    binary(name) for name in ("psql", "pg_dump", "pg_restore", "pg_dumpall")
]
os.umask(0o077)
connection = [
    "--host",
    args.host,
    "--port",
    args.port,
    "--username",
    args.user,
    "--dbname",
    args.database,
    "--no-password",
]
env = dict(os.environ, PGSSLMODE="require", PGCONNECT_TIMEOUT="15")
env["PGPASSWORD"] = getpass.getpass("Database password (hidden; not saved): ")


def run(command):
    result = subprocess.run(command, env=env, text=True, capture_output=True)
    if result.returncode:
        # Commands contain no password; errors are shown locally, not sent anywhere.
        sys.exit(
            result.stderr.strip() or "Backup command failed; no migration was run."
        )
    return result.stdout


server = run([psql, *connection, "-Atc", "SHOW server_version_num"]).strip()
client_major = int(re.search(r"PostgreSQL\) (\d+)", run([dump, "--version"])).group(1))
if client_major < int(server) // 10000:
    sys.exit(
        f"Install PostgreSQL {int(server) // 10000} or newer client tools; this pg_dump is {client_major}. Nothing changed."
    )
folder = (
    Path.home()
    / ".codex"
    / "backups"
    / "iroutine"
    / datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
)
folder.mkdir(parents=True, exist_ok=False, mode=0o700)
archive = folder / "database.backup"
run(
    [
        dump,
        *connection,
        "--format=custom",
        "--lock-wait-timeout=10s",
        "--file",
        str(archive),
    ]
)
contents = run([restore, "--list", str(archive)])
if not contents.strip() or archive.stat().st_size == 0:
    sys.exit("Archive validation failed. Do not migrate.")
role_connection = ["--database" if part == "--dbname" else part for part in connection]
run(
    [
        dumpall,
        *role_connection,
        "--roles-only",
        "--no-role-passwords",
        "--file",
        str(folder / "roles.sql"),
    ]
)
digest = hashlib.sha256()
with archive.open("rb") as stream:
    for chunk in iter(lambda: stream.read(1024 * 1024), b""):
        digest.update(chunk)
(folder / "manifest.json").write_text(
    json.dumps(
        {
            "server_version_num": server,
            "bytes": archive.stat().st_size,
            "sha256": digest.hexdigest(),
            "archive_readable": True,
            "restore_verified": False,
            "roles_without_passwords": True,
            "limitations": "Database archive and role definitions without passwords. Does not include Storage file objects or account/hosting configuration. Managed extensions and restore compatibility need review before migration.",
        },
        indent=2,
    )
)
env.pop("PGPASSWORD", None)
print(f"Archive created and readable: {folder}")
print(
    "Next: verify restore into an isolated database. Do not restore over the live project."
)
