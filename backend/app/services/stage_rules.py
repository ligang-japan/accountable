"""Deal stage rules (R3), used by every route that creates or changes a deal (R3.9).

The caller runs these inside one transaction with the deal's own write.
"""

from collections.abc import Mapping
from datetime import date, datetime

from sqlalchemy import Connection, insert

from ..constants import CLOSED_STAGES, OPEN_STAGES, STAGE_CHANGE, USUAL_PROBABILITY
from ..dates import now
from ..db import activities


def is_late(stage: str, close_date: date | None, today: date) -> bool:
    """R3.7: open, and the close date is before today. Never late with no close date."""
    return stage in OPEN_STAGES and close_date is not None and close_date < today


def expected_revenue(value: int, probability: int) -> float:
    """R3.8: value × probability."""
    return round(value * probability / 100, 2)


def plan_create(data: dict, today: date) -> dict:
    """R3.2: a new deal takes its stage's usual probability unless one is given.

    A deal added straight into Won or Lost with no close date closes today.
    """
    values = dict(data)
    stage = values["stage"]
    if values.get("probability") is None:
        values["probability"] = USUAL_PROBABILITY[stage]
    if stage in CLOSED_STAGES and values.get("close_date") is None:
        values["close_date"] = today
    return values


def plan_update(before: Mapping, changes: dict, today: date) -> tuple[dict, tuple[str, str] | None]:
    """Work out the values to write for an edit or a move.

    Returns the values and, when the stage changed, (old stage, new stage).

    - R3.3: a stage change sets the new stage's usual probability. A probability
      sent in the same edit was typed by hand, so it is kept (the form only sends
      one with a stage change when the person typed it).
    - R3.5 / concern 9: moving to Won or Lost sets the close date to today unless
      the same edit set a close date by hand.
    - R3.6: moving back to an open stage keeps the close date.
    - With no stage change, clearing the probability restores the usual one.
    """
    values = dict(changes)
    old_stage = before["stage"]
    new_stage = values.get("stage", old_stage)

    if new_stage == old_stage:
        values.pop("stage", None)
        if "probability" in values and values["probability"] is None:
            values["probability"] = USUAL_PROBABILITY[old_stage]
        return values, None

    if values.get("probability") is None:
        values["probability"] = USUAL_PROBABILITY[new_stage]

    if new_stage in CLOSED_STAGES:
        hand_set = "close_date" in values and values["close_date"] != before["close_date"]
        if not hand_set or values["close_date"] is None:
            values["close_date"] = today
    return values, (old_stage, new_stage)


def record_stage_change(conn: Connection, deal_id: int, old: str, new: str, at: datetime | None = None) -> None:
    """R3.4: write "Moved from {old} to {new}" on the deal, at the current time."""
    at = at or now()
    conn.execute(
        insert(activities).values(
            type=STAGE_CHANGE,
            deal_id=deal_id,
            description=f"Moved from {old} to {new}",
            occurred_at=at,
            from_stage=old,
            to_stage=new,
            done=False,
        )
    )
