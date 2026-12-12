# iRoutine implementation phases

Updated: 2026-12-12. Owner: Sabin. Start authorization: build the reviewed plan in smaller deliverables.

The first product outcome is: **Can I meet this deadline, and which available actions improve the result without breaking my commitments?**

This implements the sequence in [PLAN_REVIEW.md](PLAN_REVIEW.md), based on Sabin's supplied `plan.md` and strategy report. Keep Next.js, FastAPI and Supabase. Preserve the broader Reality Engine vision; features outside the first release remain deferred. Development follows [Sabin Guidelines](sabin-guidelines/SKILL.md).

## Work packages and acceptance gates

Each milestone has two smaller deliverables where useful. Complete and verify one package before depending on it. “Implemented locally” does not mean deployed or ready for a public financial product.

| Package | Deliverable | Observable acceptance gate | Status |
| --- | --- | --- | --- |
| M0A — Ownership and verification | Secure three analytics views; enforce habit/log ownership in SQL and API; correct multiplied daily aggregates; ordered migration; PATCH CORS; independent TypeScript check and SQL regression CI | Two users cannot access each other's view rows or write habit logs; own writes still work; migration repeats and preserves records; dirty ownership data aborts safely | Implemented locally; production rollout pending |
| M0B — Reliable existing app | Fix demo reseeding and configured preview, complete monthly finance totals, CSV download, date/time and null/zero handling; review other linked-record ownership; resolve runtime/dependency release blockers | Deleting the last demo row never resets unrelated edits; >50 transactions total correctly; exports open; timezone/overnight/empty-state cases pass; configured real-account staging smoke tests and dependency review pass | In progress: demo preservation and timeline mode fixed; CSV response handling corrected; remaining gates open |
| M1A — Financial records | Define USD money/date contracts; timed account opening balances; actual vs expected payments; obligations; balanced transfers; one authenticated backend write boundary | Decimal/integer-cent exactness; no duplicated opening money; transfers conserve money; ownership and atomic write tests pass | First implementation local; hosted and release gates pending |
| M1B — First deadline forecast | Manual entry UI and API, 60-day daily forecast, due-date shortfalls, minimum buffer, minimal reconciliation, reviewed CSV import with scoped deduplication | Late deposits cannot fund earlier bills; repeat import creates no duplicate; expected-to-actual reconciliation counts once; user completes a deadline workflow | First implementation local; hosted and release gates pending |
| M2A — Available actions and constraints | User-confirmed candidate shifts/actions, approval state, work/class commitments, manual travel, rest/workload constraints, user priorities | Unknown availability remains unknown; overnight and travel conflicts rejected; no fabricated work opportunities | First implementation local; hosted and release gates pending |
| M2B — Compare and explain decisions | Small bounded candidate search, baseline vs alternatives, immutable input snapshots, result status and decision receipts | Compare against independent exhaustive small cases; no hard-constraint violations; actual records untouched by scenarios; distinguish missing data and limited search from proven infeasibility | First implementation local; hosted and release gates pending |
| M3A — Keep results current | Input revision tracking, stale receipts, full recomputation, expected/actual reconciliation and discrepancy classification | Changed/cancelled inputs invalidate affected results; older computation never replaces a newer result; reproduce historical receipts | Planned |
| M3B — Assistant and learning loop | Reuse the existing AI adapter with authorized read/calculation tools; explanations tied to receipts; synthetic regression cases from confirmed defects | Core workflow works without AI; model cannot invent authoritative amounts or mutate records; evaluate changes against held-out fixtures | Planned |
| M4A — Supported payroll and documents | One observed payroll configuration and one real document format, reviewed extraction, versioned rules and provenance | Official applicable examples match; uncertain net remains labeled estimated; duplicate documents cannot duplicate money | Deferred until observed demand |
| M4B — Selected expansion | Further supported payroll, banking, travel, education, household and automation features | Each module solves a measured pilot bottleneck and passes its own permissions, correctness and cost gates | Deferred |

M0A is the first implementation slice, not completion of M0. The bounded deadline workflow is now implemented locally; do not market it as deployed or the full Reality Engine as complete.

## M0A implementation record

- `backend/database/migrations/202612090001_trust_foundation.sql`: transactional upgrade, PostgreSQL 15+ guard, bounded lock wait, cross-owner data preflight, composite ownership foreign key and invoker-secured views. No records deleted or automatically reassigned.
- `backend/database/complete_schema.sql`: matching definitions for new installations.
- `backend/app/routers/planner.py`: parent ownership check before service-role upsert; preserve 404; scope streak reads/updates to the owner.
- `backend/main.py`: permit PATCH preflights from configured frontend origins.
- `backend/integration_tests`: real PostgreSQL constraints/RLS and HTTP handler tests, upgrade compatibility, repeatability, failure rollback, own-user behavior and aggregate arithmetic.
- Frontend fixture types corrected; `npm run typecheck` and PostgreSQL integration checks added to CI.

The daily time/money view still uses activity days and the existing database date semantics. A future money forecast must include all relevant dates and explicit local-date contracts; it must not reuse this descriptive correlation view as a ledger.

The first regression run reproduced 13 failures with one existing owner-path success. Verification outcomes and deployment boundaries are recorded in [M0A_VERIFICATION.md](M0A_VERIFICATION.md). Supabase Auth and hosted PostgREST are not simulated end to end by the local database adapter.

## Next package: M0B order

1. Protect local data: seed only an uninitialized demo workspace; isolate account-local plans/reviews; respect configured demo mode consistently.
2. Correct money and exports: totals independent of the visible transaction page, bounded month ranges, raw CSV response handling.
3. Correct temporal/empty cases: explicit energy/reflection dates, local calendar handling, overnight and negative intervals, optional durations, zero denominators, month boundaries and ICS timezone semantics.
4. Review remaining parent/child ownership links and error handling; add targeted SQL/API cases for any confirmed violations.
5. Reassess dependencies, upgrade the runtime/framework deliberately, align package engines/CI/hosting, and rerun production build plus configured-account browser flows.

Do not silently fold remaining defects into “done.” Expand this record as each package lands with its verification evidence.

## M1 design constraints

- Start with one person, USD and a 60-day horizon. Encode amounts without binary floating-point drift; document rounding and API serialization before schema changes.
- Opening balances have an explicit effective time and transaction inclusion rule. Transfers are paired atomic postings, never income or spending.
- Separate work date, expected deposit date, actual availability date and obligation due date. Same-day ordering and uncertain pay timing must be visible assumptions.
- Keep legacy transaction data intact. Migration into the authoritative ledger needs a reviewed mapping, idempotency keys and reconciliation rather than automatically assuming every old row is a bank posting.
- Estimated net income is allowed if labeled. Do not imply verified withholding until the applicable rules and inputs are supported.
- Preserve the SAI example as separate arithmetic, scheduling, payroll and end-to-end fixtures. Its final surplus alone does not establish day-by-day feasibility.

## Parallel product work

Interview working students with variable income; observe their current deadline decisions and where available shifts come from. Recruit a small pilot, measure time to first useful result, return across pay cycles, correctness and actual payment willingness. Record observed problems and proposed changes separately. No interviews or customer messages have been sent by this implementation task.

## Release discipline

For every package: state the supported behavior, reproduce its failure, implement the smallest complete path, run relevant tests, record results and update this file. Add a new migration for each later database change; do not edit an already deployed migration. Keep product truth in code, tests, decisions and receipts. This is a repeatable improvement process, not automatic training of the assistant.

## December 12 reference review

See [LIVE_READINESS.md](LIVE_READINESS.md) for the supplied README roadmap mapping and current launch blockers. Sabin confirmed M1/M2 belong in the first live release. Include input revision checks and visible stale status for saved receipts before launch; automated notifications remain later work.

## M0B progress: finance and explicit daily dates

- Monthly dashboard totals now use an independent, owner-filtered paginated query with an exclusive next-month bound; the recent list remains limited to 50. Demo and account views share summary logic. Browser calendar dates no longer shift through UTC when selecting month starts or default transaction dates. Budget totals use integer cents for existing two-decimal records and guard zero budgets. This is not the future authoritative M1 ledger.
- Failed monthly queries show a retry state instead of misleading zero totals.
- Energy and daily reflection request schemas now accept explicit calendar dates; a field/type name collision previously rejected them. Leap-day validation remains enforced.
- Verification: 28 frontend tests, 14 backend tests, TypeScript, lint and whitespace checks passed during this slice. Added monthly boundary/pagination/error tests and explicit-date validation. Hosted Supabase/browser acceptance and production build for this slice remain outstanding.
- M0B remains in progress: account-local isolation, other temporal/null/ownership issues, dependency/runtime remediation and hosted acceptance gates remain open. Do not advance its status to complete.

## Continued release implementation

See [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md) for current evidence and open gates, and [DECISION_WORKFLOW.md](DECISION_WORKFLOW.md) for the implemented first-release contract. M0B and M1/M2 remain gated on configured-account acceptance and cloud rollout; no production-ready claim is made. Basic revision-based receipt invalidation is implemented; broader M3 assistant/notifications remain later work.

### December 12 hosted database progress

The existing Supabase project is backed up locally, with an isolated auth/public restore verified across 42 existing tables. All five release migrations were rehearsed twice and applied atomically; existing data checksums were preserved. Read-only owner visibility checks passed across three users and 19 public tables. Hosted API/Auth smoke testing, browser acceptance and deployment remain open; see RELEASE_CHECKLIST.md.

### December 12 continuation: recovery and release verification

Password recovery and both email callback formats are implemented. A disposable hosted account verified password replacement, rejection of the old password and reused token, and rejection of external redirect destinations. CSV preview/confirmation/reconciliation and 65-row financial totals passed against Supabase; CSV and JSON exports each returned 1,005 synthetic activity rows. All disposable accounts and their rows were removed.

The release branch is pushed. GitHub CI passed both jobs on code commit `892fa5e`. Vercel built an authenticated preview. Public launch remains gated by hosting configuration/access, actual email delivery, operator privacy/retention details and production smoke tests.
