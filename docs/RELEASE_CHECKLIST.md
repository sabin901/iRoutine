# First live release gate

Updated December 12, 2026. User selected the existing Supabase project after backup. Project reference: `nbylefpryatipeotqvis`. The supplied dashboard screenshot confirms Free plan has no scheduled project backups. Five verified migrations have now been applied to this project; existing data checksums were preserved. Read-only owner visibility checks passed for all three existing users across all 19 public tables (57 checks); authenticated clients cannot directly write decision workspace/history/receipt tables. Frontend/backend deployments are still pending.

## Implemented locally

- Restored the user-selected dark photographic login/signup and original teal/sky logo, with a simplified homepage and responsive navigation.
- M0A ownership/views/aggregation corrections and ordered migration.
- M0B demo preservation, consistent preview checks, account-scoped local plans/reviews, complete monthly dashboard totals, CSV response handling, explicit-date schemas, interruption validation, additional linked-record ownership, null/zero handling and supported dependency upgrades.
- First M1/M2 workflow: cash accounts, exact-cent payments/obligations/transfers, expected-to-actual reconciliation, reviewed idempotent CSV imports, bounded forecast, available actions and constraints, exhaustive recorded comparisons, immutable receipts and revision-based staleness. See DECISION_WORKFLOW.md for exact scope and limitations.
- Complete account JSON export, explicit permanent account deletion and a draft data notice.
- Readiness endpoint checks the release schema/database; liveness remains separate. CI now runs browser checks and dependency audits.

## Local evidence

- Frontend unit/component tests: 35 passed, including password recovery, financial account entry and account-local storage isolation.
- Backend unit/API tests: 32 passed, including independent small-subset calculation reference.
- PostgreSQL regression suite: 26 passed, including synthetic backup/restore.
- Existing Chromium demo flows: 8 passed after framework upgrade.
- Production build passed with the new decisions and privacy routes. TypeScript passed; lint has no errors but 52 legacy hook/compiler warnings remain. Backend fatal-error lint passed.
- Frontend production npm audit: zero findings. Full frontend audit: 18 moderate development-tool findings, no high/critical. Updated Python environment pip-audit: zero findings.
- Local Python is 3.12.2; CI uses current 3.12 and Render blueprint pins 3.12.16. Hosting must run the supported patch and pass CI/deployment checks; local results do not verify the hosted runtime.

## Release gates — do not mark production ready

1. Completed: direct connectivity verified (PostgreSQL 17.6), full custom database archive and role definitions saved privately outside Git. Auth/public restore verified across 42 existing tables; all five migrations rehearsed twice without changing existing data. Managed Supabase extensions/services were not recreated by this scoped restore. No Storage objects existed at backup time.
2. Completed: applied the following migrations together in one live transaction, with unchanged existing row checksums and RLS enabled on every public table:
   - 202612090001_trust_foundation.sql
   - 202612120001_linked_ownership.sql
   - 202612120002_decision_workspace.sql
   - 202612120003_calendar_helpers.sql
   - 202612120004_product_feedback.sql
3. Configure backend secrets, exact CORS origin, Vercel public Supabase/API values and Auth redirects. Do not put service credentials in NEXT_PUBLIC values. Keep optional AI disabled until its provider/data handling is reviewed.
4. Hosted Auth/PostgREST two-account tests and the real-browser financial workflow passed. Hosted CSV preview/confirmation/idempotency/reconciliation, 65-row totals, CSV/JSON exports and recovery-token password updates passed. Browser recovery rejected unauthenticated changes, reused tokens and external redirects. Still verify actual signup/recovery email delivery and repeat checks through the deployed services. Account deletion was exercised only on disposable test accounts.
5. Desktop/mobile visual inspection and authenticated browser checks passed locally. Repeat smoke checks on the deployed domains; local production builds do not verify hosting configuration.
6. Confirm operator contact information, production privacy/retention/backup policy, alert routing and service plan suitability. Draft data notice is not a completed policy review.
7. Review/publish the release branch, run hosted CI, deploy backend/frontend, check /ready, perform production smoke checks and retain a rollback/forward-repair path.

## Backup helper

`scripts/backup_database.py` prompts for the database password in the local terminal, writes outside the repository with private permissions, checks client/server compatibility and archive readability, and records a checksum. It performs no writes to the remote database. A readable archive is not a verified restore. Connection details must come from Supabase Connect; do not guess the pooler region. Keep database passwords and service keys out of chat and Git.

References: https://supabase.com/docs/guides/platform/backups and https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore.

## Hosted verification runner

After backup and migrations, run `backend/venv/bin/python scripts/verify_hosted.py` with API keys saved in `backend/.env`. It uses two disposable, auto-confirmed test accounts, checks actual hosted Auth/PostgREST through the local API, and deletes those accounts. It does not establish email delivery, browser signup, or deployed-service readiness. This runner passed against the live project on December 12. Both disposable accounts were cleaned up. Local production-browser login, financial account save, forecast, receipt reload, stale indication, receipt download and mobile layout also passed; expanded action-comparison and final visual regression also passed. The final browser run saved a cash account, a $1,200 obligation and a $300 available action, verified the baseline shortfall and the feasible comparison, then checked stale receipt export and mobile layout. The disposable browser account was deleted.

## Backup and migration evidence

Private backup directory: `~/.codex/backups/iroutine/20261212T202750Z/`. It contains the archive, roles without passwords, checksum manifest, scoped restore report and migration receipt. Do not commit this directory or expose its Auth data. The database password shared in chat must be rotated; put replacement credentials in a local secret store, not chat.

## December 12 continuation

- Added forgot-password/reset-password pages, PKCE callback and token-hash confirmation routes. The restored photographic login remains intact with a small recovery link.
- Password recovery was verified with a real disposable Supabase account without sending mail: new password accepted, old password rejected, reused token rejected, anonymous reset disabled, external redirect ignored. All test accounts were deleted.
- Fixed activity/interruption CSV exports to exhaust response pages. A capped 20-row response test verified 65 unique exported activity rows.
- Email transport remains unverified. Supabase's built-in SMTP is restricted to team recipients and is not intended for public production use: https://supabase.com/docs/guides/auth/auth-smtp.

- Hosted pagination follow-up: CSV and account JSON exports both returned all 1,005 synthetic activity rows; all test data was removed with the disposable accounts.
- Release branch is published as `codex/trust-foundation`. Draft PR creation was refused by the GitHub integration (403); no merge/deployment occurred. Initial remote CI caught an unsupported moving Ubuntu image and missing pg_dump test authentication; the workflow now pins Ubuntu 24.04 and database client 16, and the restore subprocess inherits the test password privately. Remote rerun passed both frontend and backend jobs for code commit `892fa5e` (run 49025241991).

## Published verification

- Release branch: `codex/trust-foundation`; verified code commit: `892fa5e8ee11e045c201348c56b9f486e5106782`.
- GitHub CI: https://github.com/sabin901/iRoutine/actions/runs/49025241991 — both jobs passed, including browser tests/build, production dependency audits, backend tests and database restore/isolation tests.
- Automatic Vercel Preview succeeded: https://i-routine-6j4sfgqto-sabins-projects-3cc84844.vercel.app. Anonymous requests redirect to Vercel sign-in; hosted application behavior and environment configuration have not been inspected.
- No merge or production application promotion was performed. Supabase database migrations are already applied as described above.
