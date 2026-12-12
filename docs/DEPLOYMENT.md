> Current release gates and all four migration files: [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md). The earlier M0A instructions below remain historical context. Current frontend requires Node 22; backend CI targets Python 3.12 and the Render blueprint pins 3.12.16. `/ready` now checks database/schema availability; `/health` is liveness only.

# M0A deployment guide

Prepared 2026-12-09. The changes are local. No Vercel, Supabase or backend hosting project has been changed or inspected through its authenticated dashboard in this task.

## Required service changes

| Service | Required action | Does M0A require a new service or paid tier? |
| --- | --- | --- |
| Supabase | Apply the ownership/view migration to the existing database after preflight; verify two-user access | No |
| Vercel | Verify Root Directory is `frontend`, Next.js preset and frontend public environment variables; redeploy when shipping frontend changes | No |
| Backend host | Deploy updated API; retain backend-only service-role secret; set exact frontend origins in `CORS_ORIGINS` | No |

## Supabase: existing installation

1. Use the existing database's backup procedure and test this migration against a staging copy first. Confirm the project is healthy before schema work. Do not run the legacy reset scripts or recreate production tables.
2. Run these read-only preflight queries in the SQL editor as the database owner:

```sql
SHOW server_version;

SELECT l.id AS log_id, l.habit_id, l.user_id AS log_owner, h.user_id AS habit_owner
FROM public.habit_logs l
JOIN public.habits h ON h.id = l.habit_id
WHERE l.user_id <> h.user_id;
```

The server must be PostgreSQL 15 or newer. If the ownership query returns rows, preserve and review them before making a repair. The correct owner cannot be inferred safely from the corrupted row alone; the migration aborts instead of choosing one. No automatic repair script is included.

3. Apply the complete file [202612090001_trust_foundation.sql](../backend/database/migrations/202612090001_trust_foundation.sql) as one transaction. Existing grants and view column shapes are preserved. The migration waits at most five seconds for locks and has a sixty-second statement timeout. A timeout rolls the operation back; retry during a quieter window after inspecting the cause. If the SQL editor session remains in an aborted transaction, issue `ROLLBACK` before retrying.
4. Verify the database definitions:

```sql
SELECT c.relname, c.reloptions
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relname IN (
    'time_money_correlation', 'energy_spending_correlation', 'interruption_task_correlation'
  );
-- Each must contain security_invoker=true.

SELECT conname, convalidated, pg_get_constraintdef(oid)
FROM pg_constraint
WHERE conrelid = 'public.habit_logs'::regclass
  AND conname = 'habit_logs_habit_owner_fkey';
-- One validated FK: (habit_id, user_id) -> habits(id, user_id).
```

5. Deploy the backend change and smoke-test two test accounts through the actual app/API. Each account should see only its own analytics. Attempting to log the other account's habit through the API should return 404; logging one's own habit twice for the same day should update one log. Verify normal sign-in, habit creation and deletion. Never put a service-role key in a browser to perform this test.

For a **new empty installation**, run the updated [complete_schema.sql](../backend/database/complete_schema.sql). It already includes M0A. Track this as the baseline; later migrations run in filename order. For existing installations, use the targeted migration instead of rerunning every historical schema script. There is no automatic migration runner yet; record filename, time, project and outcome in the deployment record without credentials.

The migration is additive and repeatable. Prefer a forward repair if rollout uncovers a problem; reverting the ownership constraint or view security restores known vulnerabilities. A failure inside this migration rolls back its changes without deleting rows.

The view mechanism follows [Supabase's RLS guidance](https://supabase.com/docs/guides/database/postgres/row-level-security): `security_invoker` makes the caller's underlying table permissions and RLS apply on PostgreSQL 15+. The backend service role still bypasses RLS; its ownership checks remain necessary.

## Vercel: frontend configuration

- Project Root Directory: **`frontend`**. Framework: **Next.js**. Install: **`npm ci`**. Build: **`npm run build`**. Leave the Next.js output directory default.
- The root `vercel.json` only contains a schema URL. It does not install/build the frontend subdirectory. `frontend/vercel.json` already declares Next.js; a new Vercel project is unnecessary if the current project's settings are correct.
- Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (or the supported `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` alternative), and `NEXT_PUBLIC_API_URL` for each intended environment. Use the backend's HTTPS origin without `/api` appended; callers append `/api/...` themselves.
- Keep `SUPABASE_SERVICE_ROLE_KEY` exclusively on the backend host. Use a separate test Supabase project/backend for preview deployments that exercise real data.
- Verify the app's production URL in Supabase Auth Site URL/redirect configuration and add only required callback URLs. Verify the same frontend origin in backend `CORS_ORIGINS`.
- Redeploy after changing public environment variables: these are consumed by the frontend build.

Root Directory is a Vercel project setting, not something this local migration changes. See [Vercel build configuration](https://vercel.com/docs/builds/configure-a-build) and [environment variables](https://vercel.com/docs/environment-variables).

Runtime/dependency remediation remains M0B: the current package engines and CI pin Node 20, while this local verification used Node 22.14.0. Do not treat this slice as a completed runtime/security upgrade or public-release approval.

## Backend host

With host Root Directory `backend`, use `pip install -r requirements.txt` and `python -m uvicorn main:app --host 0.0.0.0 --port $PORT`. The existing root `render.yaml` uses commands that change into `backend` themselves; use that root layout or the backend-root layout, not both.

Set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY` and comma-separated `CORS_ORIGINS` with exact frontend origins and no trailing path. The new API permits PATCH preflights. Verify allowed and disallowed origins against the deployed endpoint. `/health` currently checks process liveness only; an `ok` response does not prove database readiness.

## Supabase Realtime log issue

The supplied `MigrationsFailedToRun` / connection queue timeout logs are a separate service-health issue. This code does not currently subscribe to Realtime channels. M0A does not claim to fix that outage. Check live project database health, connection utilization, current Realtime logs and platform status before changing limits or retrying service migrations. Do not run database-drop commands from diagnostic log suggestions.

## Local database regression tests

Use a disposable PostgreSQL 15+ server, never a production connection. The test account needs permission to create/drop test databases and create the two cluster roles if absent. Tests create uniquely named `iroutine_test_*` databases, apply a minimal Auth schema substitute, and drop those databases afterward. Existing application databases are not used. Test roles remain on the disposable cluster.

```bash
cd backend
python -m pip install -r requirements-test.txt
export TEST_DATABASE_ADMIN_URL='postgresql://postgres:test-only@localhost:5432/postgres'
python -m pytest integration_tests --no-cov
```

Without that variable the integration suite skips explicitly. CI provisions PostgreSQL 15 and supplies it. The suite executes real RLS and SQL constraints and the FastAPI HTTP routes, with authenticated identity injected and a small SQL adapter replacing the Supabase query client. Hosted Auth token verification and PostgREST transport still need staging verification.

## Authentication release configuration (December 12)

Set Supabase Auth Site URL to the final HTTPS frontend origin. For the current Vercel domain this is `https://i-routine.vercel.app`; confirm it remains the chosen production domain before configuring it.

Allow these exact redirect URLs for the chosen frontend origin:
- `/auth/callback`
- `/auth/callback?next=/auth/reset-password`

For local verification, the same paths use `http://localhost:3100`. Remove local redirect entries if no longer needed after launch. Avoid broad production redirect wildcards.

The application supports the default PKCE callback and token-hash email confirmation. For confirmation links that work on another device, use these Supabase email-template destinations:
- Confirm signup: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`
- Reset password: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`

Configure custom SMTP (or an equivalent Send Email hook) and verify delivery to an operator-owned test inbox. No test email has been sent by the verification scripts. The default Supabase SMTP restricts recipients to organization members, so local token tests do not establish public email delivery. See https://supabase.com/docs/guides/auth/auth-smtp and https://supabase.com/docs/guides/auth/passwords.
