from fastapi import APIRouter

from ..dates import Today
from ..services.dashboard import dashboard as compute
from . import tx

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("")
def dashboard(today: Today):
    with tx() as conn:
        return compute(conn, today)
