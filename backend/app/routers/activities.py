from fastapi import APIRouter, Response

from ..schemas import ActivityCreate, ActivityUpdate
from ..services import activities as svc
from . import tx

router = APIRouter(prefix="/activities", tags=["activities"])


@router.post("", status_code=201)
def create_activity(body: ActivityCreate):
    with tx() as conn:
        return svc.create_activity(conn, body.model_dump())


@router.patch("/{activity_id}")
def update_activity(activity_id: int, body: ActivityUpdate):
    with tx() as conn:
        return svc.update_activity(conn, activity_id, body.model_dump(exclude_unset=True))


@router.delete("/{activity_id}", status_code=204)
def delete_activity(activity_id: int):
    with tx() as conn:
        svc.delete_activity(conn, activity_id)
    return Response(status_code=204)
