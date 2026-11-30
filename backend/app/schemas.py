"""Request models with trimming and a clear message per field (R2).

Create models require their required fields; update models accept any subset
(use `model_dump(exclude_unset=True)`) but still refuse a required field that is
blank after trimming.
"""

import re
from datetime import date, datetime
from typing import Any, LiteralString

from pydantic import BaseModel, ConfigDict, Field, field_validator
from pydantic_core import PydanticCustomError

from .constants import ACTIVITY_TYPES, CONTACT_STATUSES, STAGE_CHANGE, STAGES
from .dates import now

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _error(kind: LiteralString, message: LiteralString) -> PydanticCustomError:
    return PydanticCustomError(kind, message)


def clean_text(value: Any) -> str | None:
    """Trim text; blank becomes None."""
    if value is None:
        return None
    if not isinstance(value, str):
        raise _error("string_type", "Enter text.")
    value = value.strip()
    return value or None


def required_text(message: LiteralString):
    def check(value: Any) -> str:
        value = clean_text(value)
        if value is None:
            raise _error("missing", message)
        return value

    return check


def optional_date(value: Any) -> Any:
    if isinstance(value, str) and not value.strip():
        return None
    return value


def whole_number(
    message: LiteralString, low: int, high: int | None = None, required_message: LiteralString | None = None
):
    def check(value: Any) -> int | None:
        if value is None or (isinstance(value, str) and not value.strip()):
            if required_message:
                raise _error("missing", required_message)
            return None
        if isinstance(value, bool):
            raise _error("int_type", message)
        if isinstance(value, str):
            try:
                value = float(value.strip())
            except ValueError:
                raise _error("int_type", message) from None
        if isinstance(value, float):
            if not value.is_integer():
                raise _error("int_type", message)
            value = int(value)
        if not isinstance(value, int) or value < low or (high is not None and value > high):
            raise _error("range", message)
        return value

    return check


class Base(BaseModel):
    model_config = ConfigDict(extra="ignore")


# Organizations


class OrganizationUpdate(Base):
    name: str | None = None
    website: str | None = None
    industry: str | None = None
    notes: str | None = None

    _name = field_validator("name", mode="before")(required_text("Enter a name."))
    _text = field_validator("website", "industry", "notes", mode="before")(clean_text)


class OrganizationCreate(OrganizationUpdate):
    name: str | None = Field(None, validate_default=True)


# Contacts


def _email(value: Any) -> str | None:
    value = clean_text(value)
    if value is not None and not EMAIL_RE.match(value):
        raise _error("email", "Enter an email address like name@company.com.")
    return value


def _status(value: Any) -> str:
    value = clean_text(value)
    if value not in CONTACT_STATUSES:
        raise _error("status", "Choose Lead, Qualified or Customer.")
    return value


class ContactUpdate(Base):
    name: str | None = None
    email: str | None = None
    phone: str | None = None
    job_title: str | None = None
    organization_id: int | None = None
    status: str | None = None

    _name = field_validator("name", mode="before")(required_text("Enter a name."))
    _email = field_validator("email", mode="before")(_email)
    _text = field_validator("phone", "job_title", mode="before")(clean_text)
    _status = field_validator("status", mode="before")(_status)


class ContactCreate(ContactUpdate):
    name: str | None = Field(None, validate_default=True)
    status: str | None = Field("Lead", validate_default=True)


# Deals


def _stage(value: Any) -> str:
    value = clean_text(value)
    if value is None:
        raise _error("missing", "Choose a stage.")
    if value not in STAGES:
        raise _error("stage", "Choose New, Qualified, Proposal, Negotiation, Won or Lost.")
    return value


VALUE_MESSAGE = "Enter a whole number of dollars, 0 or more."
PROBABILITY_MESSAGE = "Enter a whole percent from 0 to 100."


class DealUpdate(Base):
    name: str | None = None
    organization_id: int | None = None
    contact_id: int | None = None
    stage: str | None = None
    value: int | None = None
    probability: int | None = None
    close_date: date | None = None

    _name = field_validator("name", mode="before")(required_text("Enter a name."))
    _stage = field_validator("stage", mode="before")(_stage)
    _value = field_validator("value", mode="before")(
        whole_number(VALUE_MESSAGE, 0, required_message="Enter a value in US dollars.")
    )
    _probability = field_validator("probability", mode="before")(whole_number(PROBABILITY_MESSAGE, 0, 100))
    _close = field_validator("close_date", mode="before")(optional_date)


class DealCreate(DealUpdate):
    name: str | None = Field(None, validate_default=True)
    organization_id: int | None = Field(None, validate_default=True)
    stage: str | None = Field(None, validate_default=True)
    value: int | None = Field(None, validate_default=True)

    @field_validator("organization_id", mode="before")
    @classmethod
    def _organization_required(cls, value: Any) -> Any:
        if value is None or value == "":
            raise _error("missing", "Choose an organization.")
        return value


class DealMove(Base):
    stage: str
    before_id: int | None = None
    after_id: int | None = None

    _stage = field_validator("stage", mode="before")(_stage)


# Activities


def _activity_type(value: Any) -> str:
    value = clean_text(value)
    if value == STAGE_CHANGE:
        raise _error(
            "stage_change",
            "Stage changes are added by the app and can't be logged by hand.",
        )
    if value not in ACTIVITY_TYPES:
        raise _error("type", "Choose Note, Call or Email.")
    return value


def _local_datetime(value: Any) -> Any:
    if value is None or (isinstance(value, str) and not value.strip()):
        raise _error("missing", "Enter when it happened.")
    if isinstance(value, datetime) and value.tzinfo is not None:
        return value.astimezone().replace(tzinfo=None)
    return value


class ActivityUpdate(Base):
    type: str | None = None
    contact_id: int | None = None
    deal_id: int | None = None
    description: str | None = None
    occurred_at: datetime | None = None
    follow_up_date: date | None = None
    done: bool | None = None

    _type = field_validator("type", mode="before")(_activity_type)
    _description = field_validator("description", mode="before")(required_text("Enter a description."))
    _occurred = field_validator("occurred_at", mode="before")(_local_datetime)
    _follow = field_validator("follow_up_date", mode="before")(optional_date)

    @field_validator("occurred_at", mode="after")
    @classmethod
    def _naive(cls, value: datetime | None) -> datetime | None:
        if value is not None and value.tzinfo is not None:
            return value.astimezone().replace(tzinfo=None)
        return value

    @field_validator("done", mode="before")
    @classmethod
    def _done(cls, value: Any) -> Any:
        if value is None:
            raise _error("missing", "Choose done or not done.")
        return value


class ActivityCreate(ActivityUpdate):
    type: str | None = Field(None, validate_default=True)
    description: str | None = Field(None, validate_default=True)
    occurred_at: datetime | None = Field(default_factory=now)
    done: bool | None = False
