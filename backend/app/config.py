"""Server configuration. Local secrets live outside both Docker build contexts."""

import os
from pathlib import Path

from cryptography.fernet import Fernet
from dotenv import load_dotenv
from sqlalchemy import URL

load_dotenv(Path(__file__).resolve().parents[2] / ".env", interpolate=False)

DATABASE = URL.create(
    "postgresql+psycopg",
    username=os.environ.get("POSTGRES_USER", "nexus"),
    password=os.environ["POSTGRES_PASSWORD"],
    host=os.environ.get("POSTGRES_HOST", "127.0.0.1"),
    port=int(os.environ.get("POSTGRES_PORT", "5432")),
    database=os.environ.get("POSTGRES_DB", "nexus"),
)
CIPHER = Fernet(os.environ["INTEGRATION_KEY"])
ORIGIN = "http://127.0.0.1:3001"
SECURE_COOKIE = os.environ.get("COOKIE_SECURE", "true").lower() != "false"
COOKIE = "nexus_session"
