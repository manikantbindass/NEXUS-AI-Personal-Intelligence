from datetime import date, datetime
from typing import Annotated, Literal
from uuid import UUID
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    SecretStr,
    StringConstraints,
    field_validator,
)


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid")

    @field_validator("*", mode="before")
    @classmethod
    def reject_null_bytes(cls, value: object) -> object:
        if isinstance(value, str) and "\x00" in value:
            raise ValueError("Unsupported character.")
        return value


class Output(BaseModel):
    model_config = ConfigDict(from_attributes=True)


Name = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)
]
Title = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=180)
]
Password = Annotated[SecretStr, Field(min_length=12, max_length=128)]


class Login(Input):
    email: EmailStr
    password: SecretStr = Field(min_length=1, max_length=128)
    remember: bool = Field(default=False, strict=True)


class Register(Login):
    display_name: Name
    password: Password


class PasswordChange(Input):
    current_password: SecretStr = Field(min_length=1, max_length=128)
    new_password: Password


class Contact(Input):
    phone: str = Field(pattern=r"^(?:[+][1-9][0-9]{6,14})?$", max_length=16)


class ProfileUpdate(Input):
    display_name: Name
    timezone: str = Field(min_length=1, max_length=64)

    @field_validator("timezone")
    @classmethod
    def valid_zone(cls, value: str) -> str:
        try:
            ZoneInfo(value)
        except (ZoneInfoNotFoundError, ValueError) as exc:
            raise ValueError("Unknown timezone") from exc
        return value


class Profile(Output):
    id: UUID
    role: Literal["owner", "viewer"]
    access_expires_at: datetime | None
    email: str
    display_name: str
    timezone: str
    expires_at: datetime
    absolute_expiry: datetime


Category = Literal["Personal", "GATE", "RBI", "Career", "Development", "Research"]


class TaskCreate(Input):
    title: Title
    category: Category = "Personal"
    due_date: date | None = None


class TaskUpdate(Input):
    category: Category | None = None
    due_date: date | None = None
    title: Title | None = None
    completed: bool | None = Field(default=None, strict=True)


class TaskView(Output):
    id: UUID
    title: str
    completed: bool
    category: str
    due_date: date | None
    created_at: datetime
    updated_at: datetime


class AgentView(Output):
    key: str
    description: str
    enabled: bool


class ApprovalRequest(Input):
    action: Literal["tasks.clear_completed"]


class Decision(Input):
    decision: Literal["approve", "reject"]


class ApprovalView(Output):
    id: UUID
    action: str
    status: str
    snapshot: list[dict[str, str]]
    expires_at: datetime
    created_at: datetime
    decided_at: datetime | None
