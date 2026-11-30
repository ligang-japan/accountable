"""Card order within a pipeline column.

`position` is a float. A card dropped between two others takes the midpoint;
at the top or bottom, one less or one more than the end card. When the gap
between neighbours is under 1e-6 the column is renumbered 1, 2, 3 … first, in
the same transaction. The client names neighbours by id, never by number.
"""

from sqlalchemy import Connection, func, select, update

from ..db import deals
from .common import field_error

MIN_GAP = 1e-6


def column(conn: Connection, stage: str, exclude_id: int | None = None) -> list[tuple[int, float]]:
    query = select(deals.c.id, deals.c.position).where(deals.c.stage == stage)
    if exclude_id is not None:
        query = query.where(deals.c.id != exclude_id)
    return [(r.id, r.position) for r in conn.execute(query.order_by(deals.c.position, deals.c.id))]


def top_position(conn: Connection, stage: str, exclude_id: int | None = None) -> float:
    query = select(func.min(deals.c.position)).where(deals.c.stage == stage)
    if exclude_id is not None:
        query = query.where(deals.c.id != exclude_id)
    lowest = conn.execute(query).scalar_one()
    return 1.0 if lowest is None else lowest - 1


def renumber(conn: Connection, stage: str, exclude_id: int | None = None) -> None:
    for i, (deal_id, _) in enumerate(column(conn, stage, exclude_id), start=1):
        conn.execute(update(deals).where(deals.c.id == deal_id).values(position=float(i)))


def _neighbours(col: list[tuple[int, float]], before_id: int | None, after_id: int | None):
    """Return the positions directly above and below the drop point (None at an end).

    `after_id` is the card the moved card goes after (above it); `before_id` the
    card it goes before (below it).
    """
    ids = [c[0] for c in col]
    for field, ref in (("before_id", before_id), ("after_id", after_id)):
        if ref is not None and ref not in ids:
            field_error(field, "That card is not in the column.")
    if after_id is not None:
        i = ids.index(after_id)
        above = col[i][1]
        if before_id is not None:
            below = col[ids.index(before_id)][1]
        else:
            below = col[i + 1][1] if i + 1 < len(col) else None
        return above, below
    if before_id is not None:
        i = ids.index(before_id)
        return (col[i - 1][1] if i > 0 else None), col[i][1]
    # No neighbours given: the top of the column.
    return None, (col[0][1] if col else None)


def place(
    conn: Connection,
    stage: str,
    deal_id: int,
    before_id: int | None = None,
    after_id: int | None = None,
) -> float:
    """Position for `deal_id` dropped into `stage` between the given neighbours."""
    if deal_id in (before_id, after_id):
        field_error("before_id", "A card can't be placed next to itself.")
    for attempt in range(2):
        col = column(conn, stage, exclude_id=deal_id)
        above, below = _neighbours(col, before_id, after_id)
        if above is None and below is None:
            return 1.0
        if above is None:
            return below - 1
        if below is None:
            return above + 1
        if abs(below - above) >= MIN_GAP or attempt == 1:
            return (above + below) / 2
        renumber(conn, stage, exclude_id=deal_id)
    raise AssertionError("unreachable")
