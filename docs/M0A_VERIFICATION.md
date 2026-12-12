# M0A verification record

Date: 2026-12-09. Branch: `codex/trust-foundation`, based on `e96e1feb20141396db17f93d1c7a29064b7343d1`. Changes are local and have not been deployed.

## Failure reproduced before implementation

Ran the initial PostgreSQL/API regression suite against the unchanged application/schema. Result: **13 failed, 1 passed** (migration tests excluded because the migration did not exist yet).

- All three analytics views exposed both users' rows when queried as either authenticated user.
- Cross-owner habit log inserts succeeded under both authenticated and service roles.
- API writes to another owner's habit returned 200, including overwriting an existing log.
- A nonexistent habit returned 500 rather than 404.
- Two one-hour activities joined with two interruptions and three transactions produced twelve hours; $100 income became $400.
- PATCH preflight returned 400 for an otherwise allowed frontend origin.
- The existing legitimate owner upsert path passed and remains supported.

## Checks after implementation

| Check | Result |
| --- | --- |
| `TEST_DATABASE_ADMIN_URL=... venv/bin/pytest integration_tests --no-cov -q` | **20 passed** against PostgreSQL 15.19 |
| `venv/bin/pytest` in backend | **13 passed**, reported app coverage 72% |
| Black check of app, main and integration tests | Passed |
| Flake8 fatal-error selection E9/F63/F7/F82 | Passed |
| `npm run typecheck` | Passed; previously failing test fixtures corrected |
| `npm run lint` | Passed |
| `TZ=UTC npm test -- --watchAll=false --coverage=false` | **19 passed**, two suites |
| `npm run build` | Passed, production compilation and route generation |
| `npm run test:e2e` | **5 passed**, Chromium demo flows |
| `git diff --check` | Passed |

The 20 integration cases cover both users in each view, aggregate arithmetic, activity-only days, a missing JWT database claim, ownership constraints under both database roles, foreign/missing/own habit HTTP requests, repeat upsert and streak updates, own-user direct inserts and deletion cascade, PATCH preflight, schema/migration repeatability, upgrade from the old view definition, and rollback with existing cross-owner data. The upgrade preserves legitimate habit logs. The failure case leaves questionable records intact for review.

The API tests use actual FastAPI HTTP routing and a real SQL-backed query adapter under `service_role`. Authentication identity is injected; hosted JWT verification and PostgREST are outside this suite. Each test creates and drops its own database on an isolated local server. No production connection was used.

## Limits and remaining work

- Local versions: Node 22.14.0, Python 3.12.2, PostgreSQL 15.19. CI currently specifies Node 20/Python 3.11/PostgreSQL 15. The new CI configuration has not run on GitHub in this task; runtime alignment is part of M0B.
- Existing frontend coverage remains a separate weakness; this run did not enable or claim to pass its coverage threshold. Existing backend coverage includes test files and is not a complete security measure.
- Production build emitted nonfatal Webpack cache and outdated Browserslist-data warnings. Backend tests emitted dependency deprecation warnings.
- No dependency upgrade or new vulnerability scan was performed in this slice. The earlier audit's dependency findings remain on the M0B release backlog.
- Browser checks exercise the demo application, not a deployed configured Supabase account. Staging verification is still required before rollout.
- Ownership fixes cover these three views and habit/log relationships. Other relationships and known correctness/data-loss bugs remain explicitly scheduled in [PHASES.md](PHASES.md).
- The Supabase Realtime outage from the supplied logs is not resolved by these local changes.

Follow [DEPLOYMENT.md](DEPLOYMENT.md) for service settings, preflight, migration order and staging checks. M0A is complete locally; M0 as a whole remains in progress.
