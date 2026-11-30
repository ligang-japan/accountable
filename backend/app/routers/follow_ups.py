from fastapi import APIRouter

from ..dates import Today
from ..services import timelines
from . import tx

router = APIRouter(prefix="/follow-ups", tags=["follow-ups"])


@router.get("")
def follow_ups(today: Today):
    with tx() as conn:
        return timelines.follow_ups(conn, today)
