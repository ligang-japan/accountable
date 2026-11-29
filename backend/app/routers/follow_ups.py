from datetime import date

from fastapi import APIRouter, Depends

from ..dates import get_today
from ..services import timelines
from . import tx

router = APIRouter(prefix="/follow-ups", tags=["follow-ups"])


@router.get("")
def follow_ups(today: date = Depends(get_today)):
    with tx() as conn:
        return timelines.follow_ups(conn, today)
