"""Telegram Login OIDC. Request only a verified number and a stable subject."""

import os
import re
from hashlib import sha256
from hmac import compare_digest, digest

import httpx
import jwt

ISSUER = "https://oauth.telegram.org"
CALLBACK = "/v1/auth/identity/telegram/callback"


def client_id() -> str:
    value = os.getenv("TELEGRAM_LOGIN_CLIENT_ID", "")
    if (
        os.getenv("NEXUS_TELEGRAM_ENABLED", "0") == "1"
        and re.fullmatch(r"[1-9][0-9]{3,19}", value)
        and os.getenv("TELEGRAM_LOGIN_CLIENT_SECRET", "").strip()
    ):
        return value
    return ""


def exchange(code: str, verifier: str, nonce: str, redirect: str) -> str:
    identifier = client_id()
    if not identifier or not nonce:
        raise ValueError
    with httpx.Client(timeout=8, trust_env=False, follow_redirects=False) as client:
        response = client.post(
            ISSUER + "/token",
            auth=(identifier, os.environ["TELEGRAM_LOGIN_CLIENT_SECRET"]),
            data=dict(
                grant_type="authorization_code",
                code=code,
                client_id=identifier,
                redirect_uri=redirect,
                code_verifier=verifier,
            ),
        )
        response.raise_for_status()
        token = response.json()["id_token"]
        if not isinstance(token, str) or len(token) > 16384:
            raise ValueError
        header = jwt.get_unverified_header(token)
        kid = header.get("kid")
        if header.get("alg") != "RS256" or not isinstance(kid, str) or not kid:
            raise ValueError
        keys = client.get(ISSUER + "/.well-known/jwks.json")
        keys.raise_for_status()
        matches = [
            k
            for k in keys.json()["keys"]
            if isinstance(k, dict)
            and k.get("kid") == kid
            and k.get("kty") == "RSA"
            and k.get("alg") == "RS256"
            and k.get("use", "sig") == "sig"
        ]
        if len(matches) != 1:
            raise ValueError
        claims = jwt.decode(
            token,
            jwt.PyJWK(matches[0]),
            algorithms=["RS256"],
            audience=identifier,
            issuer=ISSUER,
            options={
                "require": ["iat", "exp", "aud", "iss", "sub", "nonce"],
                "strict_aud": True,
            },
        )
    number = claims.get("phone_number")
    subject = claims["sub"]
    if (
        not isinstance(claims["nonce"], str)
        or not compare_digest(claims["nonce"].encode(), nonce.encode())
        or claims.get("phone_number_verified") is not True
        or not isinstance(number, str)
        or not re.fullmatch(r"\+?[1-9][0-9]{6,14}", number)
        or not isinstance(subject, str)
        or not re.fullmatch(r"[0-9]{1,32}", subject)
    ):
        raise ValueError
    # A recycled number must not authorize a different Telegram account.
    # Persist neither the number nor the provider token.
    value = "\n".join((ISSUER, identifier, subject, number.lstrip("+"))).encode()
    return digest(os.environ["INTEGRATION_KEY"].encode(), value, sha256).hex()
