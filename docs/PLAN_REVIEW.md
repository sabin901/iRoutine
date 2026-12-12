# iRoutine master-plan evaluation

Review date: 2026-12-09

Inputs: Sabin's `/Users/god/Downloads/plan.md` (706 lines), the supplied competitive strategy report, the repository README, and the earlier executable codebase audit. Local HEAD and remote main both resolve to `e96e1feb20141396db17f93d1c7a29064b7343d1`. The existing Sabin Guidelines documents remain present.

This is a YC-style product and engineering assessment, not an assessment issued by Y Combinator. Recommendations below are proposed changes to the implementation sequence; they do not remove the owner's long-term product vision. No product functionality or production configuration was changed during this review. The original plan remains unchanged.

## Verdict

Continue the project and retain the Reality Engine direction. Revise the first-release scope before implementing the master roadmap wholesale.

The plan is unusually explicit about provenance, financial uncertainty, reconciliation, authorization, and the distinction between proposed and shipped functionality. Those are strengths. Its weakest part is that its P0 still contains several products' worth of implementation before the flagship workflow reaches users. Its commercial case remains a hypothesis rather than demonstrated customer demand.

The first release should let one individual with variable income answer: **Can I meet this upcoming deadline, and which of my actual available options improves the outcome without violating my commitments?**

The long-term audience can remain broad. Select one initial recruitment cohort: working students with multiple income sources and recurring bills or tuition deadlines. Confirm that choice through actual interviews; the founder's detailed synthetic example does not establish market demand.

## What the investor-style evaluation finds

| Question | Evidence today | Required next evidence |
| --- | --- | --- |
| Is the problem meaningful? | Concrete scenarios involving pay dates, deadlines and shifts | Recent examples from target users, frequency, costs and current workarounds |
| Is the first customer clear? | Many audiences, with a plausible working-student entry point | One accessible recruitment channel and a narrowly defined first cohort |
| Is there a compelling product? | A detailed proposal and an existing tracking application | Users completing the financial-decision journey with their own reviewed inputs |
| Is it differentiated? | Proposed joint money/time feasibility, receipts and revalidation | Observed advantage over spreadsheets/calendars and close competitors |
| Is it trustworthy? | Thoughtful specification, but existing authorization and correctness defects | Passing isolation, calculation, migration and end-to-end tests |
| Is there a distribution path? | Potential universities and organizations listed | A repeatable way to recruit initial individual users; later partnership evidence |
| Can it make money? | Suggested prices, no paid-demand evidence | Actual payment commitments and measured support/provider costs |
| Is there a defensible advantage? | Possible reconciliation, evaluation and distribution assets | A growing body of correct, useful decisions and reliable workflows |

Do not replace these questions with another subjective average startup score. A large feature list, solver integration, private repository or patent list does not answer them. YC's published advice emphasizes shipping useful software, talking to users, iterating, and finding a small group with a strong need. [YC guidance](https://www.ycombinator.com/library/4D-yc-s-essential-startup-advice)

## Competitive claims checked

Public pages currently advertise the following:

- Balance: shift wages/tips, upcoming paychecks and daily balance estimates accounting for paydays and bills. [Balance](https://balance.cash/)
- iPlan: a multi-period optimization model allocating money across expenses, debt and goals. [iPlan](https://www.iplan.cash/about)
- Otherwise: cash-flow projections and changes such as a new job, reduced hours or a purchase. [Otherwise](https://www.getotherwise.app/)

These confirm that forecasting, scenarios and optimization alone are insufficient differentiation. They do not prove that competitors lack any proposed iRoutine feature. Authenticated and paid workflows were not exercised.

Test the integrated result: a user supplies confirmed opportunities, the system rejects incompatible options, evaluates payment timing, produces understandable alternatives, and revisits the result when its inputs change. The strongest current competitive claim is a testable hypothesis about this workflow, not a claim of monopoly, patent novelty or unique underlying algorithms.

## Required changes to the master plan

| Plan section | Keep | Change before implementation |
| --- | --- | --- |
| 2: Existing foundation | Incremental development on the current stack | Replace broad historical status claims with the verified baseline and explicit release blockers |
| 3 and 16: Customers | Optional overlapping profiles and a broad future audience | Commit the first experiment to one cohort, one problem and one recruitment channel |
| 6: Financial engine | Precise money, lifecycle separation, reconciliation | Scope the first version to one currency, accounts, transfers, obligations and dated expected payments; introduce verified withholding in a separately gated increment |
| 7: Reality Engine | Feasibility, scenarios, receipts and user priorities | Ship a small complete version immediately after the trusted financial core; avoid a broad platform foundation before the first comparison |
| 7.2/7.8: Result semantics | Hard constraints, assumptions and solver status | Distinguish proven infeasibility from missing data, stale data and a search that found no solution within its limits |
| 7.7: Continuous verification | Stale-result detection and historical receipts | Start with invalidation and full recomputation for the small supported scope; add selective graph recomputation only after measuring need |
| 8: Imports | Review, source provenance and deduplication | Deliver manual entry, a documented CSV mapping and corrected ICS handling first; add one observed PDF/pay-slip format next |
| 9: AI | Existing adapter, constrained tools and deterministic calculations | Start with a small read/calculation tool set; add mutation tools only after preview, authorization and idempotency contracts exist |
| 10: Dependencies | Targeted references and provider checks | Treat the table as a research backlog, not a list of mandatory initial integrations |
| 11: Architecture | A modular application using PostgreSQL | Create modules as real behavior requires them; do not pre-create the entire proposed directory tree |
| 12: UX | Progressive setup and original optional features | Make the decision workflow directly accessible; the assistant supports it rather than occupying its place in navigation |
| 13: SAI | An adversarial, clearly synthetic example | Separate arithmetic, scheduling, payroll and end-to-end feasibility fixtures; preserve unknowns explicitly |
| 14: Quality | Strong correctness and privacy gates | Add the actual audit failures; distinguish prototype, private beta and sensitive-integration release gates |
| 15: Roadmap | Discovery already begins with P0 | Shrink the first build; full withholding, universal imports and an assistant are not all prerequisites to the first user experiment |
| 16: Business | Outcome, retention and cost measurement | Test payment willingness and return across pay cycles; do not introduce multiple paid tiers before measuring demand |
| 17: IP | Honest uncertainty and license review | Keep IP research separate from product proof; do not assume specific patents establish infringement, novelty or freedom to operate |
| 18: Deployment | Existing hosting approach | Correct the repository-root install/build claim; align runtime documentation with the verified dependency/CI configuration |

## First-release contract

### In scope

- One person, one currency (USD), one short forecast horizon such as 60 days.
- Accounts with explicitly timed opening balances and transfers that preserve total money.
- Actual transactions, obligations and expected deposits with distinct dates and statuses.
- Employer/shift records needed for the first workflow, including fixed-net payments and exact gross hourly arithmetic under declared rules.
- Known or user-entered estimated net payments, prominently labeled. Unsupported withholding configurations remain estimates rather than being guessed.
- Work/class/other commitments, manually entered travel time/cost, and user-defined hard workload constraints.
- A limited set of explicitly recorded candidate opportunities and discretionary changes.
- Baseline and alternative daily balances, earliest shortfall, minimum buffer, added hours, conflicts and missing inputs.
- A compact decision receipt and an expandable explanation.
- Relevant input changes make old results visibly stale and allow reliable recomputation.
- Manual entry and reviewed CSV/ICS imports; existing productivity features remain available.

### Deferred, not deleted

Broad US/state withholding coverage, international finance, benefits cliffs, full loan/card modeling, universal document extraction, bank synchronization, native trip detection, automatic parking, broad education integrations, investment modeling and shared households remain in the master vision. Each requires its own evidence and release gate.

### A missing commercial input: available actions

The engine cannot create an available shift merely because a calendar slot is free. Learn how target users actually obtain extra work and confirm it. In the first version, opportunities can be entered by the user. Distinguish an available offer, a request awaiting approval and a hypothetical opportunity. If no recorded action closes a shortage, report that result honestly. Optimization is only as useful as the available action set.

## Architecture decisions needed before financial implementation

1. **One financial write boundary.** Put critical ledger changes, reconciliation and scenario approval behind backend services with authenticated ownership, database constraints and transaction boundaries. Avoid parallel browser/backend implementations of authoritative financial logic. This does not require rewriting unrelated existing features.
2. **Money contract.** Define currency, serialization, decimal precision, rounding and signed posting conventions. Balanced transfers must never become income or duplicate spending. Define how opening balances include/exclude transactions and how corrections work before migrating existing data.
3. **Atomic imports.** Scope idempotency by user, source, account and external event. Preserve provenance. Ambiguous matches require review; equal amounts are not enough to merge records. A partial upload must not create half a paycheck or transfer.
4. **Explicit time semantics.** Separate local calendar dates from instants and bank availability from work dates. Define cutoff, same-day ordering, holiday uncertainty and overnight handling. User timezone is not necessarily payroll jurisdiction.
5. **Reproducible receipts.** Store immutable relevant input snapshots or versioned references, rule versions, assumptions and the exact candidate set. Current record IDs alone cannot reproduce a prior result after edits. Define access and retention/deletion behavior for snapshots.
6. **Transparent solving.** Start with bounded enumeration when the opportunity set is small; introduce OR-Tools when combinations or constraints justify it. CP-SAT requires integer constraints and exposes distinct optimal, feasible, infeasible and unknown results. Preserve these distinctions. Exact financial re-evaluation must follow approximate candidate generation. [OR-Tools documentation](https://developers.google.com/optimization/cp/cp_solver/)
7. **Freshness first.** Any changed input used in a receipt must invalidate that receipt. Start with full recomputation of the supported snapshot. When asynchronous processing becomes necessary, use durable jobs and prevent older results from replacing newer versions. Optimize recalculation only against a trusted full-recomputation baseline.

## SAI verification performed in this review

Recomputed the stated arithmetic using Decimal and split the Dolo overnight interval at local midnight:

| Check | Result |
| --- | --- |
| Ollo 40 hours at $20.50 | $820.00 gross |
| Dolo hours and gross | 80 hours; $1,888.00 |
| Dolo week of Dec 7 | 26 hours; $538.00 |
| Dolo week of Dec 14 | 30 hours; $750.00 |
| Dolo week of Dec 21 | 24 hours; $600.00 |
| Tuition fee at 2.5% | $172.50 |
| Conditional terminal surplus | $686.91 |
| Additional $1,675 absent/already counted/late | $988.09 shortage under the supplied arithmetic |
| One $675 payment removed | $11.91 remaining |
| Extra $200 expense | $486.91 remaining |
| Extra $800 expense | $113.09 shortage |

These are checks of the specification's arithmetic, not tests of a built forecast engine or validated payroll outputs.

Keep four separate fixture classes:

- **Arithmetic:** fixed supplied amounts with exact expected sums, explicitly including provisional net inputs.
- **Scheduling:** dated commitments, covered/moved shifts, overnight boundaries, travel and workload constraints. Two Ollo shifts have unknown dates; their feasibility cannot be established.
- **Payroll:** official supported examples with complete elections, employer rules and payment-year versions. Do not use historical $709/$1,575.41 estimates as statutory truth. The IRS publication page checked in this review identifies the 2026 version; the January 2027 portion needs an explicitly applicable and validated rule version before being labeled verified withholding. [IRS Publication 15-T](https://www.irs.gov/publications/p15t)
- **End-to-end feasibility:** add the starting snapshot time, expense dates, actual availability of payments, holiday/cutoff assumptions, known commitments and the user's minimum buffer. A positive final balance alone does not establish that every earlier obligation is funded.

The zero-gap Dolo overnight-to-morning transition and short transitions between employers deserve explicit constraints; they are not resolved merely by proving that intervals do not overlap. Mollo's reservation is not evidence of 54 paid or active working hours.

## How to use AI and third-party projects

The existing adapter is narration, not the proposed orchestrator. Reuse it, but add tool dispatch and authorization deliberately. Initially expose forecast retrieval, source explanation, conflict checking and scenario comparison. Render monetary outputs directly from service responses. Track per-request model cost, timeout, schema validation and the provider/model version; core results must work without inference.

Ollama documents partial OpenAI API compatibility, and its cloud documentation currently says cloud models do not support structured outputs. Validate tool arguments and extracted records server-side; do not make correctness depend on JSON-constrained generation. [Compatibility](https://docs.ollama.com/api/openai-compatibility), [Cloud](https://docs.ollama.com/cloud)

| Resource group | Initial treatment |
| --- | --- |
| Existing Next.js/FastAPI/Supabase stack | Retain and correct verified defects; upgrade supported dependencies deliberately |
| OR-Tools | Use when the supported candidate set needs a solver; build a small exact baseline first |
| Actual Budget/Beancount | Study accounting/reconciliation designs; do not transplant whole applications |
| pypdf/Docling/OCR | Add against a real supported document fixture; lighter extraction first |
| PolicyEngine/Tax-Calculator | Later annual tax/benefit references; not a substitute for supported paycheck withholding |
| ActivityWatch | Later optional imports supporting existing productivity features |
| Routing/fuel/vehicle APIs | Manual confirmed estimates first; provider integration after measuring input friction |
| Banking/payroll/academic/calendar integrations | Add selectively after access, consent, production terms and actual demand are established |
| Other finance/personal-data repositories | Reference and competitive research, not mandatory dependencies |

No code from these projects was copied or license compatibility approved in this review.

## Build sequence and acceptance gates

| Milestone | Deliverable | Exit check |
| --- | --- | --- |
| M0: Trust baseline | View and habit ownership fixes, migrations, type errors, critical data-loss/date/export issues, honest dependency readiness | Two-user SQL/API tests, configured-preview/browser regression tests, independent type check, repeatable migration checks |
| M1: Trusted deadline forecast | Timed opening balances, actual/expected events, obligations, minimal reconciliation, exact daily forecast | Transfers balance; repeat import is safe; late income does not fund earlier bills; minimum balance and shortfall dates are correct |
| M2: First Reality Engine | Confirmed candidate shifts/actions, conflicts, travel input, user priorities, scenario comparisons and receipts | No hard-constraint violations; unknowns stay visible; results match independent small-case evaluation; actual records are unchanged |
| M3: Adapt and explain | Stale-receipt invalidation/recompute, actual-versus-expected reconciliation, assistant explanations | Changed/cancelled inputs invalidate old results; stale jobs cannot win; AI failure preserves deterministic workflows |
| M4: Evidence-led expansion | First supported payroll rules and document formats; then selected automation/modules | Each addition removes an observed bottleneck and passes its own accuracy/authorization tests |

Run discovery alongside M0/M1. The proposed 30-day period is a learning experiment, not a promise to complete a compliant payroll platform plus universal imports and optimization. Size implementation after defining tasks and acceptance criteria.

## Customer experiment and economics

Begin with about five observed interviews, refine the problem, and recruit roughly ten pilot users from one accessible community. Thirty interviews may be useful, but the count is not itself validation. Ask about actual past decisions, the available options, recurring frequency, and current tools; watch users solve a case without prompting the answers.

Proposed early targets, to revise after observation:

- A first useful result in about ten minutes using a small set of reviewed inputs.
- Users can explain which payments and assumptions make their plan work.
- Users voluntarily return over at least two pay cycles, especially when schedules change.
- At least some users make an actual payment commitment after experiencing value.
- No incorrect supported arithmetic, duplicated money or ownership violations in the release fixtures.

These are learning targets, not established industry benchmarks or proof of product-market fit. Log denominators, cohort dates, assisted versus unassisted usage and reasons users leave. Separate occasional deadline users from recurring pay-cycle users when evaluating retention.

Compare total effort, including onboarding and corrections, with the user's spreadsheet/calendar workflow and available competitors. A fivefold speed improvement remains a hypothesis. Track forecast errors by cause: arithmetic defect, parsing mistake, incorrect input, uncertain income or a real-world change.

Do not commit to freemium and two subscriptions merely because prices appear in the plan. Test a simple paid offer. Measure contribution after inference, documents, storage, integrations, support and payment costs across paying and nonpaying users. Also measure acquisition effort and churn. An urgent financial need does not establish ability or willingness to pay. Institutional distribution can be explored later without making a long partnership negotiation a prerequisite to the pilot.

## Learning and improvement over time

Use an explicit evidence loop rather than a promise that the AI will improve automatically:

1. Record the question, relevant inputs, assumptions, service versions and chosen plan.
2. Let users reconcile expected events against actual outcomes and correct imported facts.
3. Classify the reason for any difference; do not change statutory formulas to fit noisy outcomes.
4. Turn a confirmed product defect into a synthetic regression case.
5. Evaluate parser, model, calculation and solver changes against the existing cases plus held-out cases.
6. Release a version only after relevant checks pass; retain a repair/rollback path and revalidate affected results.
7. Update the backlog based on observed value and effort, with a decision log explaining accepted and rejected scope changes.

Personalization may use user-confirmed preferences. It must not silently convert observed behavior into new goals or share one user's private records with another. Cross-user learning from documents requires a separate consent/privacy design. The assistant's project knowledge can be maintained through repository documentation and tests; that is distinct from training or changing the underlying model.

## Specific documentation corrections

- The current master plan still understates the audit findings. Explicitly list analytics-view exposure, habit-log ownership, multiplied SQL aggregates, truncated finance totals, configured-preview failure and destructive demo reseeding as blockers or scheduled fixes.
- The earlier baseline checks passed 19 frontend tests, 13 backend tests with 72% coverage, five demo browser tests, lint and the production build. Independent TypeScript checking failed with seven test errors; frontend line coverage was 5.56% against a 70% threshold. These results are from the earlier audit, not a rerun in this review. HEAD remains the same.
- `vercel.json` at repository root contains only the schema URL. The plan's statement that existing root configuration performs the correct frontend installation/build is not established. Prefer the documented frontend-root deployment until a clean root deployment is verified.
- README Node minimum and package engines are inconsistent. Pin a supported runtime and align CI, installation and deployment documentation when dependency remediation is performed.
- Keep the public README short and accurate about current versus planned functionality. Keep the master specification and implementation milestones separately versioned. A proposal is not a shipped feature.

## Next implementation task

First create a regression proving that user A cannot read user B through the analytics views, and cannot create/overwrite B's habit log or change B's streak. Implement the narrow schema/handler corrections, verify existing behavior, and prepare a non-destructive migration. No production migration is implied by this planning recommendation.

Then proceed to the deadline forecast contract and M1. These changes improve the route toward the complete master vision while producing useful evidence before the platform expands.

## Limits of this review

Read both supplied documents and the repository README; checked unchanged local/remote revision, relevant existing configuration, prior audit evidence, selected current primary competitor/YC/solver/Ollama/IRS sources, and SAI arithmetic. Did not run the full application suites again, access production Supabase, test paid competitors, inspect all referenced repositories or their licenses, independently assess patent claims, validate actual payroll records, conduct customer interviews, or approve commercial/legal readiness. No new memory update was written and no production or application code was changed.
