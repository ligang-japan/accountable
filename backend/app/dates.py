"""Local dates and times throughout (spec concern 11).

Every rule that depends on "today" takes it as an argument. Routes accept an
optional `today` query parameter so tests get fixed results.
"""

from datetime import date, datetime
from typing import Annotated

from fastapi import Depends, Query


def now() -> datetime:
    return datetime.now().replace(microsecond=0)


def local_today() -> date:
    return date.today()


def get_today(today: Annotated[date | None, Query()] = None) -> date:
    return today or local_today()


# A route parameter for "today": the `today` query parameter, or the local date.
Today = Annotated[date, Depends(get_today)]
