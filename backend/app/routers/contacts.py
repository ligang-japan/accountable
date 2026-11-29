from fastapi import APIRouter, Response

from ..db import contacts
from ..schemas import ContactCreate, ContactUpdate
from ..services import contacts as svc
from ..services import timelines
from ..services.common import get_row
from . import tx

router = APIRouter(prefix="/contacts", tags=["contacts"])


@router.get("")
def list_contacts(status: str | None = None, organization_id: int | None = None):
    with tx() as conn:
        return svc.list_contacts(conn, status=status, organization_id=organization_id)


@router.post("", status_code=201)
def create_contact(body: ContactCreate):
    with tx() as conn:
        return svc.create_contact(conn, body.model_dump())


@router.get("/{contact_id}")
def get_contact(contact_id: int):
    with tx() as conn:
        return svc.get_contact(conn, contact_id)


@router.patch("/{contact_id}")
def update_contact(contact_id: int, body: ContactUpdate):
    with tx() as conn:
        return svc.update_contact(conn, contact_id, body.model_dump(exclude_unset=True))


@router.get("/{contact_id}/delete-impact")
def delete_impact(contact_id: int):
    with tx() as conn:
        return svc.delete_impact(conn, contact_id)


@router.delete("/{contact_id}", status_code=204)
def delete_contact(contact_id: int):
    with tx() as conn:
        svc.delete_contact(conn, contact_id)
    return Response(status_code=204)


@router.get("/{contact_id}/timeline")
def timeline(contact_id: int):
    with tx() as conn:
        get_row(conn, contacts, contact_id, "Contact")
        return timelines.contact_timeline(conn, contact_id)
