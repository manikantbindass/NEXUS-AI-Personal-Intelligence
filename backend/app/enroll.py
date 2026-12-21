"""Enroll a personal account from an operator terminal without opening signup."""

import sys
from getpass import getpass
from uuid import uuid4

from pydantic import ValidationError
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.auth import hasher
from app.database import audit, engine, set_owner
from app.models import User, UserProfile
from app.schemas import Register


def main() -> None:
    if not sys.stdin.isatty():
        raise SystemExit("Use a private interactive terminal.")
    name = input("Display name > ")
    email = input("Email > ")
    password = getpass("Password > ")
    if password != getpass("Repeat password > "):
        raise SystemExit("Passwords differ.")
    try:
        data = Register.model_validate(
            dict(display_name=name, email=email, password=password)
        )
    except ValidationError:
        raise SystemExit("Check name, email and password length.") from None
    try:
        with Session(engine) as db, db.begin():
            owner = uuid4()
            db.add(
                User(
                    id=owner,
                    email=data.email.lower(),
                    password_hash=hasher.hash(password),
                )
            )
            db.flush()
            set_owner(db, owner)
            db.add(UserProfile(owner_id=owner, display_name=data.display_name))
            audit(db, owner, "account.enrolled")
    except IntegrityError:
        raise SystemExit("Unable to enroll that account.") from None
    print("Enrolled. Sign in through the browser.")


if __name__ == "__main__":
    main()
