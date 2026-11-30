"""Helpers shared by the services: errors in FastAPI's standard shapes, lookups."""

from typing import NoReturn

from fastapi import HTTPException
from sqlalchemy import Connection, Table, func, insert, select


def field_error(field: str, message: str, status: int = 422) -> NoReturn:
    """Raise an error in FastAPI's standard 422 body, for one field."""
    raise HTTPException(status, detail=[{"type": "value_error", "loc": ["body", field], "msg": message}])


def not_found(label: str) -> NoReturn:
    raise HTTPException(404, detail=f"{label} not found.")


def get_row(conn: Connection, table: Table, record_id: int, label: str):
    row = conn.execute(select(table).where(table.c.id == record_id)).first()
    if row is None:
        not_found(label)
    return row


def insert_row(conn: Connection, table: Table, values: dict) -> int:
    """Insert one row and return its id."""
    key = conn.execute(insert(table).values(**values)).inserted_primary_key
    if key is None:
        raise RuntimeError(f"No id came back from the insert into {table.name}.")
    return key[0]


def check_link(conn: Connection, table: Table, record_id: int | None, field: str, message: str) -> None:
    if record_id is None:
        return
    if conn.execute(select(table.c.id).where(table.c.id == record_id)).first() is None:
        field_error(field, message)


def count(conn: Connection, table: Table, *where) -> int:
    return conn.execute(select(func.count()).select_from(table).where(*where)).scalar_one()
