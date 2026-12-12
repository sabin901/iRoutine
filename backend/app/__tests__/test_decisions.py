from datetime import date
from uuid import uuid4
import pytest
from pydantic import ValidationError
from app.services.calculations.decisions import (
    Account,
    CashEvent,
    Commitment,
    Opportunity,
    Workspace,
    Evaluation,
    forecast,
    compare,
)


def account(cents=300000, opening="2026-12-07"):
    return Account(id=uuid4(), name="Cash", opening_date=opening, opening_cents=cents)


def payment(a, cents, on, kind="income", state="expected", **extra):
    return CashEvent(
        id=uuid4(),
        name="Payment",
        account_id=a.id,
        amount_cents=cents,
        on=on,
        kind=kind,
        state=state,
        **extra,
    )


def opportunity(a, **extra):
    data = dict(
        id=uuid4(),
        name="Confirmed shift",
        account_id=a.id,
        start="2026-12-15T08:00:00-06:00",
        end="2026-12-15T16:00:00-06:00",
        available=True,
        net_cents=20000,
        cost_cents=1000,
        cost_on="2026-12-15",
        paid_on="2026-12-20",
        travel_minutes=30,
    )
    return Opportunity(**{**data, **extra})


def test_sai_conditional_arithmetic_and_late_deposit():
    a = account()
    events = [
        payment(a, 363441, "2027-01-01"),
        payment(a, 167500, "2027-01-05"),
        payment(a, 55000, "2026-12-10", "expense"),
        payment(a, 707250, "2027-01-10", "expense"),
    ]
    w = Workspace(accounts=[a], events=events)
    query = Evaluation(start="2026-12-07", deadline="2027-01-10")
    assert forecast(w, query)["final_cents"] == 68691
    events[1].on = date(2027, 1, 11)
    result = forecast(w, query)
    assert result["final_cents"] == -98809
    assert not result["feasible"]


def test_transfer_conserves_cash_and_reconciliation_counts_once():
    a, b = account(10000), account(0)
    event = payment(a, 3000, "2026-12-07", "transfer", "actual", to_account_id=b.id)
    w = Workspace(accounts=[a, b], events=[event])
    result = forecast(w, Evaluation(start="2026-12-07", deadline="2026-12-08"))
    assert result["final_cents"] == 10000
    assert result["days"][0]["accounts"] == {str(a.id): 7000, str(b.id): 3000}


def test_same_day_income_cannot_hide_earlier_shortfall():
    a = account(0)
    w = Workspace(
        accounts=[a],
        events=[
            payment(a, 10000, "2026-12-08"),
            payment(a, 10000, "2026-12-08", "expense"),
        ],
    )
    result = forecast(w, Evaluation(start="2026-12-07", deadline="2026-12-08"))
    assert result["final_cents"] == 0
    assert result["minimum_cents"] == -10000
    assert not result["feasible"]


def test_actual_history_sets_opening_forecast_position():
    a = account(0)
    w = Workspace(
        accounts=[a],
        events=[payment(a, 10000, "2026-12-07", state="actual")],
        minimum_buffer_cents=5000,
    )
    result = forecast(w, Evaluation(start="2026-12-08", deadline="2026-12-09"))
    assert result["minimum_cents"] == 10000
    assert result["feasible"]


def test_ownership_references_and_exact_cents_validation():
    a = account()
    with pytest.raises(ValidationError):
        Workspace(accounts=[a], events=[payment(account(), 10, "2026-12-07")])
    with pytest.raises(ValidationError):
        account(1.5)
    with pytest.raises(ValidationError):
        Evaluation(start="2026-12-01", deadline="2027-03-01")
    with pytest.raises(ValidationError):
        Workspace(accounts=[a], events=[payment(a, 10, "2026-12-06")])


def test_opportunity_comparison_uses_only_confirmed_and_rejects_travel_conflicts():
    a = account(1000)
    w = Workspace(
        accounts=[a],
        events=[payment(a, 10000, "2026-12-21", "expense")],
        opportunities=[
            opportunity(a),
            opportunity(a, id=uuid4(), name="Unknown", available=False),
        ],
    )
    query = Evaluation(start="2026-12-07", deadline="2026-12-22")
    result = compare(w, query)
    assert result["evaluated_combinations"] == 2
    assert result["status"] == "feasible_under_inputs"
    assert len(result["excluded"]) == 1
    assert result["alternatives"][0]["forecast"]["final_cents"] == 10000
    w.commitments = [
        Commitment(
            id=uuid4(),
            name="Class",
            start="2026-12-15T07:00:00-06:00",
            end="2026-12-15T07:45:00-06:00",
        )
    ]
    result = compare(w, query)
    assert result["status"] == "no_feasible_recorded_combination"
    assert result["rejected_schedule_combinations"] == 1


def test_missing_accounts_rejected_and_empty_opportunities_honest():
    with pytest.raises(ValueError):
        forecast(Workspace(), Evaluation(start="2026-12-07", deadline="2026-12-08"))
    a = account(0)
    result = compare(
        Workspace(accounts=[a]), Evaluation(start="2026-12-07", deadline="2026-12-08")
    )
    assert result["evaluated_combinations"] == 1
    assert result["alternatives"][0]["opportunity_ids"] == []


def test_rest_limit_and_overnight_work_constraints():
    a = account(100000)
    first = opportunity(
        a,
        start="2026-12-15T22:00:00-06:00",
        end="2026-12-16T06:00:00-06:00",
        travel_minutes=0,
    )
    second = opportunity(
        a,
        id=uuid4(),
        start="2026-12-16T10:00:00-06:00",
        end="2026-12-16T18:00:00-06:00",
        travel_minutes=0,
    )
    w = Workspace(accounts=[a], opportunities=[first, second], minimum_rest_hours=8)
    from app.services.calculations.decisions import conflicts

    assert any("rest" in reason for reason in conflicts(w, [first, second]))
    w.maximum_weekly_work_hours = 10
    assert any("seven-day" in reason for reason in conflicts(w, [first, second]))


def test_duplicate_import_and_changed_evidence_require_reconciliation():
    from app.routers.decisions import ImportRequest, parse_import

    a = account()
    request = ImportRequest(
        account_id=a.id,
        source="bank",
        csv_text="external_id,name,date,amount,kind,state\npay-1,Pay,2026-12-10,1675.00,income,expected\n",
    )
    first = parse_import(request, Workspace(accounts=[a]))
    assert first["added"] == 1
    state = Workspace.model_validate(first["state"])
    again = parse_import(request, state)
    assert again["added"] == 0 and again["skipped"] == 1
    request.csv_text = request.csv_text.replace("1675.00", "1700.00")
    with pytest.raises(ValueError, match="reconcile"):
        parse_import(request, state)


@pytest.mark.parametrize(
    "row", ["pay-1,Pay", "pay-1,Pay,2026-12-10,1,income,actual,extra"]
)
def test_import_rejects_mismatched_csv_columns(row):
    from app.routers.decisions import ImportRequest, parse_import

    a = account()
    request = ImportRequest(
        account_id=a.id,
        source="bank",
        csv_text="external_id,name,date,amount,kind,state\n" + row,
    )
    with pytest.raises(ValueError, match="column count"):
        parse_import(request, Workspace(accounts=[a]))


def test_reconciliation_updates_one_event_not_additional_money():
    a = account(0)
    e = payment(a, 167500, "2026-12-10")
    w = Workspace(accounts=[a], events=[e])
    before = forecast(w, Evaluation(start="2026-12-07", deadline="2026-12-12"))
    e.state = "actual"
    e.on = date(2026, 12, 9)
    after = forecast(w, Evaluation(start="2026-12-09", deadline="2026-12-12"))
    assert before["final_cents"] == after["final_cents"] == 167500
    assert len(w.events) == 1


def test_independent_small_candidate_reference_and_repeatability():
    """Independent arithmetic for all subsets of three non-overlapping actions."""
    import itertools

    a = account(10000)
    actions = [
        opportunity(
            a,
            id=uuid4(),
            name=f"Action {i}",
            start=f"2026-12-{10+i*2:02d}T08:00:00-06:00",
            end=f"2026-12-{10+i*2:02d}T10:00:00-06:00",
            cost_on=f"2026-12-{10+i*2:02d}",
            cost_cents=1000,
            net_cents=net,
        )
        for i, net in enumerate([5000, 9000, 12000])
    ]
    state = Workspace(
        accounts=[a],
        opportunities=actions,
        events=[payment(a, 30000, "2026-12-22", "expense")],
    )
    query = Evaluation(start="2026-12-07", deadline="2026-12-23")
    reference = []
    for flags in itertools.product([False, True], repeat=3):
        selected = [i for i, flag in enumerate(flags) if flag]
        cash_before_pay = 10000 - len(selected) * 1000
        closing = (
            cash_before_pay + sum([5000, 9000, 12000][i] for i in selected) - 30000
        )
        reference.append((min(10000, cash_before_pay, closing), closing))
    result = compare(state, query)
    assert result["evaluated_combinations"] == 8
    assert result["alternatives"][0]["forecast"]["minimum_cents"] == max(
        item[0] for item in reference
    )
    assert result == compare(state, query)


def test_old_calendar_conflict_does_not_block_current_window():
    a = account()
    old = Commitment(
        id=uuid4(),
        name="Old class",
        start="2026-01-01T08:00:00Z",
        end="2026-01-01T10:00:00Z",
    )
    other = old.model_copy(update={"id": uuid4(), "name": "Old meeting"})
    state = Workspace(accounts=[a], commitments=[old, other])
    assert (
        compare(state, Evaluation(start="2026-12-07", deadline="2026-12-08"))["status"]
        == "feasible_under_inputs"
    )
