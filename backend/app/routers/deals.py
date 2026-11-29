from datetime import date

from fastapi import APIRouter, Depends, Response

from ..dates import get_today
from ..db import deals
from ..schemas import DealCreate, DealMove, DealUpdate
from ..services import deals as svc
from ..services import timelines
from ..services.common import get_row
from . import tx

router = APIRouter(prefix="/deals", tags=["deals"])


@router.get("")
def list_deals(organization_id: int | None = None, contact_id: int | None = None, today: date = Depends(get_today)):
    with tx() as conn:
        return svc.list_deals(conn, today, organization_id=organization_id, contact_id=contact_id)


@router.post("", status_code=201)
def create_deal(body: DealCreate, today: date = Depends(get_today)):
    with tx() as conn:
        return svc.create_deal(conn, body.model_dump(), today)


@router.get("/{deal_id}")
def get_deal(deal_id: int, today: date = Depends(get_today)):
    with tx() as conn:
        return svc.get_deal(conn, deal_id, today)


@router.patch("/{deal_id}")
def update_deal(deal_id: int, body: DealUpdate, today: date = Depends(get_today)):
    with tx() as conn:
        return svc.update_deal(conn, deal_id, body.model_dump(exclude_unset=True), today)


@router.post("/{deal_id}/move")
def move_deal(deal_id: int, body: DealMove, today: date = Depends(get_today)):
    with tx() as conn:
        return svc.move_deal(conn, deal_id, body.stage, body.before_id, body.after_id, today)


@router.get("/{deal_id}/delete-impact")
def delete_impact(deal_id: int):
    with tx() as conn:
        return svc.delete_impact(conn, deal_id)


@router.delete("/{deal_id}", status_code=204)
def delete_deal(deal_id: int):
    with tx() as conn:
        svc.delete_deal(conn, deal_id)
    return Response(status_code=204)


@router.get("/{deal_id}/timeline")
def timeline(deal_id: int):
    with tx() as conn:
        get_row(conn, deals, deal_id, "Deal")
        return timelines.deal_timeline(conn, deal_id)
