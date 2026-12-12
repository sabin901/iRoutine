"""Bounded USD planning. No AI, tax inference, payments, or external side effects."""

from datetime import date, datetime, timedelta
from itertools import combinations
from typing import Annotated, Literal
from uuid import UUID
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError
from pydantic import BaseModel, ConfigDict, Field, model_validator, AwareDatetime

Cents = Annotated[int, Field(strict=True, ge=0, le=100_000_000_000)]
SignedCents = Annotated[
    int, Field(strict=True, ge=-100_000_000_000, le=100_000_000_000)
]
Name = Annotated[str, Field(min_length=1, max_length=160)]


class Record(BaseModel):
    model_config = ConfigDict(extra="forbid")
    id: UUID
    name: Name


class Account(Record):
    currency: Literal["USD"] = "USD"
    opening_date: date
    opening_cents: SignedCents


class CashEvent(Record):
    account_id: UUID
    kind: Literal["income", "expense", "transfer"]
    amount_cents: Cents
    on: date
    state: Literal["expected", "actual", "cancelled"] = "expected"
    to_account_id: UUID | None = None
    evidence: Literal["user_estimate", "user_confirmed"] = "user_estimate"
    import_key: Annotated[str, Field(max_length=300)] | None = None


class Commitment(Record):
    start: AwareDatetime
    end: AwareDatetime
    work: bool = False

    @model_validator(mode="after")
    def interval(self):
        if self.end <= self.start or self.end - self.start > timedelta(days=7):
            raise ValueError(
                "Commitment must have a positive interval of at most seven days"
            )
        return self


class Opportunity(Commitment):
    work: Literal[True] = True
    account_id: UUID
    available: bool = False
    net_cents: Cents
    cost_cents: Cents = 0
    cost_on: date
    paid_on: date
    travel_minutes: Annotated[int, Field(ge=0, le=240)]
    evidence: Literal["user_estimate", "user_confirmed"] = "user_estimate"


class Workspace(BaseModel):
    model_config = ConfigDict(extra="forbid")
    timezone: str = Field(default="America/Chicago", max_length=80)
    accounts: list[Account] = Field(default_factory=list, max_length=20)
    events: list[CashEvent] = Field(default_factory=list, max_length=2000)
    commitments: list[Commitment] = Field(default_factory=list, max_length=200)
    opportunities: list[Opportunity] = Field(default_factory=list, max_length=12)
    minimum_buffer_cents: Cents = 0
    minimum_rest_hours: Annotated[int, Field(ge=0, le=24)] = 8
    maximum_weekly_work_hours: Annotated[int, Field(ge=1, le=168)] = 48

    @model_validator(mode="after")
    def references(self):
        try:
            ZoneInfo(self.timezone)
        except ZoneInfoNotFoundError as exc:
            raise ValueError("Use a valid IANA timezone") from exc
        records = [*self.accounts, *self.events, *self.commitments, *self.opportunities]
        if len({r.id for r in records}) != len(records):
            raise ValueError("Record identifiers must be unique")
        accounts = {a.id: a for a in self.accounts}
        keys = [e.import_key for e in self.events if e.import_key]
        if len(set(keys)) != len(keys):
            raise ValueError("Imported payment identifiers must be unique")
        for event in self.events:
            if event.account_id not in accounts:
                raise ValueError("Payment account does not exist")
            if event.on < accounts[event.account_id].opening_date:
                raise ValueError(
                    "Payments before the opening snapshot must not be counted again"
                )
            if event.kind == "transfer":
                if (
                    event.to_account_id not in accounts
                    or event.to_account_id == event.account_id
                ):
                    raise ValueError("A transfer needs two different existing accounts")
                if event.on < accounts[event.to_account_id].opening_date:
                    raise ValueError(
                        "Transfer precedes the destination opening balance"
                    )
            elif event.to_account_id:
                raise ValueError("Only transfers have destination accounts")
        for opportunity in self.opportunities:
            if (
                opportunity.paid_on
                < opportunity.end.astimezone(ZoneInfo(self.timezone)).date()
            ):
                raise ValueError("Opportunity payment cannot precede completion")
            if opportunity.account_id not in accounts:
                raise ValueError("Opportunity account does not exist")
            if opportunity.cost_on < accounts[opportunity.account_id].opening_date:
                raise ValueError("Opportunity cost precedes opening balance")
        return self


class Evaluation(BaseModel):
    model_config = ConfigDict(extra="forbid")
    start: date
    deadline: date

    @model_validator(mode="after")
    def horizon(self):
        if not 0 <= (self.deadline - self.start).days < 60:
            raise ValueError("Forecast must cover between one and sixty days")
        return self


def forecast(workspace: Workspace, evaluation: Evaluation, selected=()):
    if not workspace.accounts:
        raise ValueError("Add at least one cash account with a dated opening balance")
    if any(a.opening_date > evaluation.start for a in workspace.accounts):
        raise ValueError("Every opening snapshot must be on or before forecast start")
    balances = {str(a.id): a.opening_cents for a in workspace.accounts}
    # Same-day order is unknown: evaluate outflows before inflows, conservatively.
    dated = []
    warnings = set()
    for event in workspace.events:
        if event.state == "cancelled":
            continue
        if event.state == "expected" and event.on < evaluation.start:
            warnings.add(
                "Overdue expected payments are excluded until their dates or actual status are corrected"
            )
            continue
        if event.state == "actual" and event.on > evaluation.start:
            raise ValueError(
                "Actual payments cannot be dated after the forecast start; use expected"
            )
        if event.state == "expected" and event.on <= evaluation.deadline:
            warnings.add("Forecast includes future payments that are not yet actual")
        dated.append(
            (
                event.on,
                event.kind,
                str(event.account_id),
                event.amount_cents,
                str(event.to_account_id) if event.to_account_id else None,
            )
        )
    for opportunity in selected:
        dated.extend(
            [
                (
                    opportunity.cost_on,
                    "expense",
                    str(opportunity.account_id),
                    opportunity.cost_cents,
                    None,
                ),
                (
                    opportunity.paid_on,
                    "income",
                    str(opportunity.account_id),
                    opportunity.net_cents,
                    None,
                ),
            ]
        )
        warnings.add(
            "Opportunity proceeds are future net estimates or user-confirmed amounts, not calculated payroll"
        )
    dated.sort(key=lambda row: (row[0], row[1] == "income"))
    days = []
    minimum = None
    first_shortfall = None
    index = 0
    while index < len(dated) and dated[index][0] < evaluation.start:
        _, kind, account, amount, destination = dated[index]
        if kind == "income":
            balances[account] += amount
        else:
            balances[account] -= amount
            if kind == "transfer":
                balances[destination] += amount
        index += 1
    # Include actual entries from each account's opening day through start.
    for on in (
        evaluation.start + timedelta(days=i)
        for i in range((evaluation.deadline - evaluation.start).days + 1)
    ):
        day_min = sum(balances.values())
        account_shortfall = any(value < 0 for value in balances.values())
        while index < len(dated) and dated[index][0] <= on:
            event_on, kind, account, amount, destination = dated[index]
            if kind == "income":
                balances[account] += amount
            else:
                balances[account] -= amount
                if kind == "transfer":
                    balances[destination] += amount
            # Pre-window actual history affects opening position, not current risk.
            if event_on >= evaluation.start:
                day_min = min(day_min, sum(balances.values()))
                account_shortfall = account_shortfall or any(
                    value < 0 for value in balances.values()
                )
            index += 1
        if on == evaluation.start:
            # Include final pre-window balances even when there were no current entries.
            day_min = min(day_min, sum(balances.values()))
        shortfall = max(0, workspace.minimum_buffer_cents - day_min)
        account_shortfall = account_shortfall or any(
            value < 0 for value in balances.values()
        )
        if (shortfall or account_shortfall) and first_shortfall is None:
            first_shortfall = on.isoformat()
        minimum = day_min if minimum is None else min(minimum, day_min)
        days.append(
            {
                "date": on.isoformat(),
                "balance_cents": sum(balances.values()),
                "minimum_cents": day_min,
                "shortfall_cents": shortfall,
                "account_shortfall": account_shortfall,
                "accounts": dict(balances),
            }
        )
    return {
        "days": days,
        "final_cents": sum(balances.values()),
        "minimum_cents": minimum,
        "first_shortfall": first_shortfall,
        "feasible": first_shortfall is None,
        "warnings": sorted(warnings),
    }


def conflicts(workspace: Workspace, selected, evaluation=None):
    intervals = [(c.start, c.end, c.name, c.work) for c in workspace.commitments]
    intervals += [
        (
            o.start - timedelta(minutes=o.travel_minutes),
            o.end + timedelta(minutes=o.travel_minutes),
            o.name,
            True,
        )
        for o in selected
    ]
    horizon_start = horizon_end = None
    if evaluation is not None:
        zone = ZoneInfo(workspace.timezone)
        horizon_start = datetime.combine(evaluation.start, datetime.min.time(), zone)
        horizon_end = datetime.combine(
            evaluation.deadline + timedelta(days=1), datetime.min.time(), zone
        )
        intervals = [
            row
            for row in intervals
            if row[1] > horizon_start - timedelta(days=7) and row[0] < horizon_end
        ]
    intervals.sort(key=lambda row: row[0])
    reasons = []
    for i, left in enumerate(intervals):
        for right in intervals[i + 1 :]:
            if left[1] > right[0] and (
                horizon_start is None or min(left[1], right[1]) > horizon_start
            ):
                reasons.append(f"Overlap: {left[2]} / {right[2]}")
    work = [row for row in intervals if row[3]]
    for left, right in zip(work, work[1:]):
        if (horizon_start is None or right[0] >= horizon_start) and right[0] - left[
            1
        ] < timedelta(hours=workspace.minimum_rest_hours):
            reasons.append(f"Insufficient rest: {left[2]} / {right[2]}")
    # Rolling seven-day window is explicit and avoids arbitrary calendar-week boundaries.
    for start in [row[0] for row in work] + [
        row[1] - timedelta(days=7) for row in work
    ]:
        end = start + timedelta(days=7)
        seconds = sum(
            max(0, (min(row[1], end) - max(row[0], start)).total_seconds())
            for row in work
        )
        if (
            horizon_start is None or end > horizon_start
        ) and seconds > workspace.maximum_weekly_work_hours * 3600:
            reasons.append("Work and travel exceed the rolling seven-day limit")
            break
    return sorted(set(reasons))


def compare(workspace: Workspace, evaluation: Evaluation):
    baseline = forecast(workspace, evaluation)
    candidates = [
        o
        for o in workspace.opportunities
        if o.available
        and o.start.astimezone(ZoneInfo(workspace.timezone)).date() >= evaluation.start
        and o.paid_on <= evaluation.deadline
        and o.cost_on >= evaluation.start
    ]
    excluded = [
        {
            "id": str(o.id),
            "reason": "Not confirmed available, outside horizon, or paid after deadline",
        }
        for o in workspace.opportunities
        if o not in candidates
    ]
    alternatives = []
    rejected_count = 0
    for size in range(len(candidates) + 1):
        for chosen in combinations(candidates, size):
            violations = conflicts(workspace, chosen, evaluation)
            if violations:
                rejected_count += 1
                continue
            result = forecast(workspace, evaluation, chosen)
            minutes = round(
                sum(
                    (o.end - o.start).total_seconds() / 60 + o.travel_minutes * 2
                    for o in chosen
                )
            )
            alternatives.append(
                {
                    "opportunity_ids": [str(o.id) for o in chosen],
                    "names": [o.name for o in chosen],
                    "additional_minutes": minutes,
                    "forecast": result,
                }
            )
    alternatives.sort(
        key=lambda a: (
            not a["forecast"]["feasible"],
            -a["forecast"]["minimum_cents"],
            a["additional_minutes"],
        )
    )
    feasible = [a for a in alternatives if a["forecast"]["feasible"]]
    shortest = min(
        feasible,
        key=lambda a: (a["additional_minutes"], -a["forecast"]["minimum_cents"]),
        default=None,
    )
    shown = alternatives[:3]
    if shortest is not None and shortest not in shown:
        shown.append(shortest)
    return {
        "rules_version": "usd-cash-v1",
        "baseline": baseline,
        "alternatives": shown,
        "status": (
            "feasible_under_inputs" if feasible else "no_feasible_recorded_combination"
        ),
        "search": "exhaustive_recorded_candidates",
        "evaluated_combinations": 2 ** len(candidates),
        "rejected_schedule_combinations": rejected_count,
        "excluded": excluded,
        "baseline_conflicts": conflicts(workspace, (), evaluation),
        "assumptions": [
            "USD cash accounts only",
            "Opening balances are before all entries on the opening date",
            "Outflows occur before inflows on the same date",
            "Travel minutes apply each way",
            "Limits apply to rolling seven-day work plus travel",
            "No unrecorded opportunities, payroll taxes or expenses inferred",
        ],
    }
