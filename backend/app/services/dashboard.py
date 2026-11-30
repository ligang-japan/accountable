"""Every dashboard figure (R8), computed from the data on each request (R8.8)."""

from calendar import month_name
from collections import defaultdict
from datetime import date
from typing import TypedDict

from sqlalchemy import Connection, select

from ..constants import FUNNEL_STAGES, OPEN_STAGES, STAGE_CHANGE
from ..db import activities, deals
from .stage_rules import expected_revenue, is_late
from .timelines import follow_ups, recent_activity


class MonthTotals(TypedDict):
    month: str
    revenue_won: int
    deals_won: int
    value_lost: int
    deals_lost: int


def month_keys(today: date, count: int = 12) -> list[str]:
    """The last `count` months ending with the current one, oldest first: ["2025-12", …, "2026-11"]."""
    y, m = today.year, today.month
    keys = []
    for _ in range(count):
        keys.append(f"{y:04d}-{m:02d}")
        m -= 1
        if m == 0:
            m, y = 12, y - 1
    return keys[::-1]


def funnel_reach(current_stage: str, history: list[tuple[str | None, str | None]]) -> int:
    """How many funnel stages a deal counts at (concern 5).

    A Won deal counts at all five. Otherwise it counts at every stage up to the
    furthest open stage it reached, from its current stage and its stage-change
    history; a Lost deal therefore counts up to the stage it was in before Lost.
    """
    if current_stage == "Won":
        return len(FUNNEL_STAGES)
    reached = {current_stage}
    for from_stage, to_stage in history:
        reached.update(s for s in (from_stage, to_stage) if s)
    open_reached = [OPEN_STAGES.index(s) for s in reached if s in OPEN_STAGES]
    return max(open_reached) + 1 if open_reached else 0


def funnel(rows, histories: dict[int, list[tuple[str | None, str | None]]]) -> list[dict]:
    values = [0] * len(FUNNEL_STAGES)
    counts = [0] * len(FUNNEL_STAGES)
    for d in rows:
        for i in range(funnel_reach(d.stage, histories.get(d.id, []))):
            values[i] += d.value
            counts[i] += 1
    return [{"stage": s, "value": values[i], "count": counts[i]} for i, s in enumerate(FUNNEL_STAGES)]


def dashboard(conn: Connection, today: date) -> dict:
    rows = conn.execute(select(deals)).all()
    keys = month_keys(today)
    per_month = {k: MonthTotals(month=k, revenue_won=0, deals_won=0, value_lost=0, deals_lost=0) for k in keys}

    # Deals count in the month of their close date; no close date, no month (concern 10).
    for d in rows:
        if d.close_date is None or d.stage not in ("Won", "Lost"):
            continue
        key = d.close_date.strftime("%Y-%m")
        if key not in per_month or d.close_date > today:
            continue
        if d.stage == "Won":
            per_month[key]["revenue_won"] += d.value
            per_month[key]["deals_won"] += 1
        else:
            per_month[key]["value_lost"] += d.value
            per_month[key]["deals_lost"] += 1
    months = [per_month[k] for k in keys]
    this_month, last_month = months[-1], months[-2]

    open_rows = [d for d in rows if d.stage in OPEN_STAGES]
    open_by_stage = []
    for stage in OPEN_STAGES:
        in_stage = [d for d in open_rows if d.stage == stage]
        open_by_stage.append(
            {
                "stage": stage,
                "value": sum(d.value for d in in_stage),
                "count": len(in_stage),
                "expected": round(sum(expected_revenue(d.value, d.probability) for d in in_stage), 2),
            }
        )

    histories: dict[int, list[tuple[str | None, str | None]]] = defaultdict(list)
    for a in conn.execute(
        select(activities.c.deal_id, activities.c.from_stage, activities.c.to_stage).where(
            activities.c.type == STAGE_CHANGE
        )
    ):
        histories[a.deal_id].append((a.from_stage, a.to_stage))
    funnel_rows = funnel(rows, histories)
    entered = funnel_rows[0]["value"]

    revenue_this, revenue_last = this_month["revenue_won"], last_month["revenue_won"]
    best = revenue_this > 0 and all(revenue_this > m["revenue_won"] for m in months[:-1])
    fus = follow_ups(conn, today)

    return {
        "today": today,
        "greeting_fact": {
            "kind": "best_month" if best else "date",
            "month_name": month_name[today.month],
            "date": today,
        },
        "revenue_won_12m": sum(m["revenue_won"] for m in months),
        "revenue_won_this_month": revenue_this,
        "revenue_won_last_month": revenue_last,
        "revenue_change_pct": round((revenue_this - revenue_last) / revenue_last * 100) if revenue_last else None,
        "deals_won_this_month": this_month["deals_won"],
        "deals_won_last_month": last_month["deals_won"],
        "value_lost_12m": sum(m["value_lost"] for m in months),
        "months": months,
        "open_value": sum(d.value for d in open_rows),
        "open_count": len(open_rows),
        "late_count": sum(is_late(d.stage, d.close_date, today) for d in open_rows),
        "expected_revenue": round(sum(expected_revenue(d.value, d.probability) for d in open_rows), 2),
        "open_by_stage": open_by_stage,
        "funnel": funnel_rows,
        "won_share_of_entered": round(funnel_rows[-1]["value"] / entered * 100) if entered else None,
        "follow_up_counts": {k: len(v) for k, v in fus.items()},
        "recent_activity": recent_activity(conn, 10),
    }
