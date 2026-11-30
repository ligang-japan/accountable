from fastapi import APIRouter, Response

from ..db import organizations
from ..schemas import OrganizationCreate, OrganizationUpdate
from ..services import organizations as svc
from ..services import timelines
from ..services.common import get_row
from . import tx

router = APIRouter(prefix="/organizations", tags=["organizations"])


@router.get("")
def list_organizations():
    with tx() as conn:
        return svc.list_organizations(conn)


@router.post("", status_code=201)
def create_organization(body: OrganizationCreate):
    with tx() as conn:
        return svc.create_organization(conn, body.model_dump())


@router.get("/{org_id}")
def get_organization(org_id: int):
    with tx() as conn:
        return svc.get_organization(conn, org_id)


@router.patch("/{org_id}")
def update_organization(org_id: int, body: OrganizationUpdate):
    with tx() as conn:
        return svc.update_organization(conn, org_id, body.model_dump(exclude_unset=True))


@router.get("/{org_id}/delete-impact")
def delete_impact(org_id: int):
    with tx() as conn:
        return svc.delete_impact(conn, org_id)


@router.delete("/{org_id}", status_code=204)
def delete_organization(org_id: int):
    with tx() as conn:
        svc.delete_organization(conn, org_id)
    return Response(status_code=204)


@router.get("/{org_id}/timeline")
def timeline(org_id: int):
    with tx() as conn:
        get_row(conn, organizations, org_id, "Organization")
        return timelines.organization_timeline(conn, org_id)
