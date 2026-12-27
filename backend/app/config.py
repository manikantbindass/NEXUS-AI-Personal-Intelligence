"""Local development defaults. Hosted processes must supply isolated configuration."""

import os
import re
from pathlib import Path
from urllib.parse import urlsplit

import certifi
from cryptography.fernet import Fernet
from dotenv import load_dotenv
from sqlalchemy import URL


def check_environment(env: dict[str, str]) -> str:
    stage = env.get("NEXUS_ENV", "local")
    if stage == "local":
        return "http://127.0.0.1:3001"
    if stage not in ("staging", "production"):
        raise RuntimeError("Unknown NEXUS_ENV")
    host = env.get("NEXUS_DOMAIN", "")
    if not re.fullmatch(
        r"(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}", host
    ) or host.endswith((".localhost", ".local")):
        raise RuntimeError("Provide a hosted DNS name")
    if (
        env.get("COOKIE_SECURE") != "true"
        or env.get("NEXUS_WORKFLOW_WORKER", "1") != "1"
    ):
        raise RuntimeError(
            "Hosted profile requires secure cookies and the supervised scheduler"
        )
    if (
        env.get("POSTGRES_DB") != "nexus_" + stage
        or env.get("POSTGRES_HOST", "") in ("", "db", "localhost", "127.0.0.1", "::1")
        or env.get("POSTGRES_USER", "") in ("", "postgres", "nexus")
        or len(env.get("POSTGRES_PASSWORD", "")) < 24
        or not env.get("PGSSLROOTCERT")
        or not env.get("INTEGRATION_KEY")
    ):
        raise RuntimeError("Missing isolated database, CA or secrets")
    if (
        env.get("GOOGLE_REDIRECT_URI")
        and env["GOOGLE_REDIRECT_URI"] != "https://" + host + "/v1/google/callback"
    ):
        raise RuntimeError("Google redirect must use the hosted origin")
    for prefix in ("GOOGLE", "GITHUB"):
        if bool(env.get(prefix + "_CLIENT_ID")) != bool(
            env.get(prefix + "_CLIENT_SECRET")
        ):
            raise RuntimeError("Incomplete OAuth configuration")
    if env.get("GITHUB_CLIENT_ID") and len(env.get("GITHUB_WEBHOOK_SECRET", "")) < 32:
        raise RuntimeError("GitHub requires an independent webhook secret")
    if env.get("NEXUS_PROVIDER") == "compatible":
        endpoint = urlsplit(env.get("NEXUS_COMPATIBLE_URL", ""))
        if (
            not endpoint.hostname
            or endpoint.hostname != env.get("NEXUS_MODEL_HOST")
            or endpoint.scheme != "https"
            or endpoint.port not in (443, None)
        ):
            raise RuntimeError("Configure a trusted HTTPS model host")
    return "https://" + host


if os.getenv("NEXUS_ENV", "local") == "local":
    load_dotenv(Path(__file__).resolve().parents[2] / ".env", interpolate=False)
ORIGIN = check_environment(dict(os.environ))
HOSTED = os.getenv("NEXUS_ENV", "local") != "local"
SERVERLESS = os.getenv("NEXUS_SERVERLESS") == "1"
GATEWAY_KEY = os.getenv("NEXUS_GATEWAY_KEY", "")
if SERVERLESS and (
    not HOSTED or len(GATEWAY_KEY) < 32 or not os.getenv("NEXUS_API_HOST")
):
    raise RuntimeError("Vercel requires a hosted API and private gateway key")
PUBLIC_API = ORIGIN if HOSTED else "http://127.0.0.1:8015"
TRUSTED = ["api", "127.0.0.1"] + (
    [os.environ["NEXUS_DOMAIN"]] if HOSTED else ["localhost"]
)
COOKIE = "nexus_session"
if SERVERLESS:
    TRUSTED.append(os.environ["NEXUS_API_HOST"])
SECURE_COOKIE = os.getenv("COOKIE_SECURE", "true").lower() != "false"
CIPHER = Fernet(os.environ["INTEGRATION_KEY"])


def budget(key: str, default: int, maximum: int) -> int:
    value = int(os.getenv(key, str(default)))
    if not 1 <= value <= maximum:
        raise RuntimeError("Invalid limit for " + key)
    return value


LIBRARY_MB = budget("NEXUS_LIBRARY_MB", 512, 102400)
MODEL_REQUESTS = budget("NEXUS_MODEL_REQUESTS", 30, 10000)
POOL_SIZE = budget("NEXUS_POOL_SIZE", 6, 32)
RATE_LIMIT = budget("NEXUS_RATE_LIMIT", 180, 3000)
DATABASE = URL.create(
    "postgresql+psycopg",
    username=os.environ.get("POSTGRES_USER", "nexus"),
    password=os.environ["POSTGRES_PASSWORD"],
    host=os.environ.get("POSTGRES_HOST", "127.0.0.1"),
    port=int(os.environ.get("POSTGRES_PORT", "5432")),
    database=os.environ.get("POSTGRES_DB", "nexus"),
    query={
        "sslmode": "verify-full",
        "sslrootcert": certifi.where() if SERVERLESS else os.environ["PGSSLROOTCERT"],
    }
    if HOSTED
    else {},
)
