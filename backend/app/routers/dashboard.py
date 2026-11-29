from datetime import date

from fastapi import APIRouter, Depends

from ..dates import get_today
from ..services.dashboard import dashboard as compute
from . import tx

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("")
def dashboard(today: date = Depends(get_today)):
    with tx() as conn:
        return compute(conn, today)
