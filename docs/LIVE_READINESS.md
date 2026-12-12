> Superseded by the December 12 continued implementation record in [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md). The assessment below describes the earlier review, before the new financial workflow was built.

# Live-user readiness review

Reviewed December 12, 2026 against Sabin's supplied `README (2).md`, especially sections 14–15, current source and local verification records. The attachment is a product reference, not evidence of implemented features. Main checkout: `/Users/god/Documents/ChatGPT/iRoutine`.

## Release decision

Not ready for public real-data use. Sabin confirmed that the first release includes deadline forecasts and action comparisons. Preserve the restored interface and current architecture. Complete M0, M1 and M2, plus stale-result protection, before that release. Do not expand the first release to every integration in the master reference.

## Reference roadmap mapped to implementation

| Reference phase | Current evidence | Remaining work |
| --- | --- | --- |
| P0 foundation | Existing tracker; M0A ownership/view/migration fixes locally tested; restored UI; demo preservation fixes | M0B correctness, runtime/dependency upgrades, other ownership paths; M1 accounts, exact ledger, reconciliation, obligations and forecasts; hosted verification |
| P0 imports | Calendar import and export foundations exist; authenticated CSV download response corrected locally | Reviewed CSV preview/commit, duplicate protection, atomic ingestion; PDF/screenshot extraction is later scope |
| P1 flagship | Product specification and acceptance criteria only | M2 opportunities, constraints, scenario comparison and reproducible receipts; minimum M3A invalidation before saved receipts can be trusted |
| P1 assistant | Existing optional narration adapter | Authenticated tools, grounded explanations and failure fallback; advanced assistant can follow deterministic launch |
| P1 broader use | Tasks, habits, general goals and basic recurring finance foundation | Full salary, freelance, education, loan and commute workflows remain future work |
| P2 automation | No verified production integrations for the proposed scope | Provider authorization, import fallback, native location app, routing/banking/FX validation; deferred |
| P3 expansion | Vision only | Household permissions, investments, tax/benefit coverage, institutional distribution; deferred |

M0A is locally implemented, not production verified. M0B is in progress. M1/M2 are not implemented. M3/M4 remain planned except that stale receipt protection is a first-release acceptance gate.

## Necessary reference adjustments

- Keep the technology families, but do not freeze obsolete framework/runtime versions from the reference. Resolve the dependency findings before deployment.
- Separate confirmed/user-estimated net deposits from statutory payroll calculations. The SAI estimated net amounts are conditional arithmetic fixtures, never validated withholding examples.
- Start with one person, USD and a bounded 60-day forecast. Defer broad payroll, document extraction, banking and native mobility; their appearance in P0 of the master vision does not make them first-beta requirements.
- Include revision checks and visible stale status for saved decisions at launch. Background notifications and incremental recomputation can follow.
- Validate real Supabase authentication and two-user isolation in staging; local SQL tests inject identity and cannot establish hosted auth behavior.

## Current release blockers

1. Finance totals depend on a 50-row list; monthly bounds and independent aggregation need correction.
2. Account-local plans/reviews, temporal boundaries, null/zero values and remaining linked-record ownership need verification and fixes.
3. Dependency/runtime remediation and aligned CI/hosting remain outstanding. The earlier December 12 production npm audit reported six affected packages (one critical, five high); this review did not rerun that audit.
4. The ledger, deadline forecast and constrained action comparison are missing.
5. Migration staging, real-account browser flows, backup restore/repair, operational monitoring and deployment configuration are unverified. Local changes remain unpublished.

## Work and checks in this review

Authenticated export now reads the backend's raw CSV response instead of expecting a JSON download URL. Existing JSON callers retain their interface. Shared requests preserve HeadersInit and expose backend error details. Added three regression cases for raw responses, bearer authentication, JSON compatibility and backend errors.

Frontend Jest: 25 tests passed. TypeScript and whitespace validation recorded separately in the task outcome. Browser download behavior, real-account export completeness and production deployment were not exercised here. Earlier UI/M0A verification remains historical evidence in UI_REFRESH.md and M0A_VERIFICATION.md, not a newly rerun suite.

## Next delivery order

Finish M0B and its regression checks; build M1 records and forecast with late-deposit/double-counting fixtures; build M2 constrained comparisons and receipts with stale detection; run hosted staging acceptance; release to a small pilot only after gates pass. Maintain truthfully scoped public copy throughout.
