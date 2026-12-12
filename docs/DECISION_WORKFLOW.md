# Deadline planning implementation

First-release scope: one person, USD cash accounts, at most 60 days and 12 candidate actions. Existing tracker records remain intact; they are not silently reinterpreted as reconciled cash.

## Supported workflow

Finances → Plan a deadline. Enter cash accounts with opening balances measured **before** all entries on the opening date. Add incoming payments and obligations, their availability/due dates, actual/expected/cancelled state and user-estimated/confirmed evidence. An internal transfer updates both cash accounts without creating income. Reconcile by editing the original expected event to actual; never add a second event for the same money.

Add fixed commitments and user-confirmed available actions. Record actual interval offsets, each-way travel, net proceeds, incremental cost and its payment date. Unknown availability stays excluded. Set rest and rolling seven-day work/travel limits, cash buffer and calendar timezone. Calculation compares the recorded subsets exhaustively; it does not infer employer availability or statutory payroll.

Same-day ordering is conservative: outflows before inflows. A negative individual account is a violation even if aggregate cash is positive. A later deposit cannot repair an earlier shortfall. Overdue expected events are excluded with a warning until reconciled or rescheduled. Forecasts contain explicit future-payment warnings; they are conditional, never guarantees.

CSV imports require external_id,name,date,amount,kind,state. Preview is read-only; confirmation saves atomically with a revision check. Deduplication is scoped to account + source + external ID. Changed evidence is rejected for manual reconciliation; equal amounts alone are not deduplicated. Import supports income/expense, not inferred transfers or payroll documents.

## Storage and concurrency

For this bounded single-person release, the typed financial aggregate is saved as JSONB in a per-user workspace row. All money is integer cents. Pydantic validates references, intervals, limits and duplicate IDs before a service-only SQL compare-and-swap saves the entire aggregate plus an immutable revision history in one transaction. This is an explicit implementation tradeoff versus many mutable ledger tables: cross-account transfers and reconciliation cannot partially commit. Do not add unbounded bank-sync data to this aggregate; normalize or partition it before that expansion.

The backend derives identity exclusively from verified authentication. Authenticated database roles can read their own snapshots/receipts under RLS but cannot bypass API validation to mutate them. Each receipt stores input snapshot, evaluation window, rules version, result and source revision. A newer saved revision makes old receipts stale; comparisons never modify actual records. Records/history are removed when the account is deleted.

The existing daily plan/review widgets are still browser-local, account-scoped and labeled accordingly. This limitation does not apply to the new financial workspace.

## Verification boundaries

Calculation tests cover SAI conditional arithmetic, late deposits, same-day ordering, actual history, transfers, reconciliation, duplicates, travel/rest/work constraints, invalid references, limits, deterministic results and an independently enumerated small candidate case. Real PostgreSQL tests cover revisions, rollback/conflicts, repeat migrations, RLS, cross-user receipts and HTTP routing with injected test identity. A synthetic backup/restore test checks recovered data and RLS.

These tests do not prove live Supabase Auth, hosted PostgREST, provider backup retention or production configuration. Browser tests cover existing sample flows; the new financial UI has component interaction tests and still requires a configured-account browser acceptance run before public launch.
