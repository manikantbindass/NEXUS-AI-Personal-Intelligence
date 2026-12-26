"""Exercise identity routing, session binding and consent with offline providers."""

import json
from base64 import urlsafe_b64encode
from hashlib import sha256
from secrets import token_hex
from time import monotonic, time
from urllib.parse import parse_qs, urlsplit

import httpx
import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa

from app import guards, identity, telegram_login
from app.config import PUBLIC_API
from tests.conftest import browser, register


@pytest.mark.parametrize(
    "method", ["google", "github", "facebook", "linkedin", "telegram"]
)
def test_link_and_sign_in(method: str, monkeypatch: pytest.MonkeyPatch) -> None:
    owner, visitor, other = browser(), browser(), browser()
    credentials = register(owner)
    other_credentials = register(other)
    root = "/v1/auth/identity"
    is_phone = method == "telegram"
    identifier = "123456789"
    domain = "fixture.eu.auth0.com"
    monkeypatch.delenv("AUTH0_DOMAIN", raising=False)
    monkeypatch.delenv("TELEGRAM_LOGIN_CLIENT_SECRET", raising=False)
    monkeypatch.setenv("TELEGRAM_LOGIN_CLIENT_ID", identifier)
    assert visitor.get(root).json()["enabled"] == []
    assert visitor.post(root + "/start", json={"provider": method}).status_code == 503
    if is_phone:
        monkeypatch.setenv("NEXUS_TELEGRAM_ENABLED", "1")
        monkeypatch.setenv("TELEGRAM_LOGIN_CLIENT_SECRET", token_hex(32))
    else:
        monkeypatch.setenv("AUTH0_DOMAIN", domain)
        monkeypatch.setenv("AUTH0_CLIENT_ID", identifier)
        monkeypatch.setenv("AUTH0_CLIENT_SECRET", token_hex(32))
        monkeypatch.setenv("AUTH0_CONNECTIONS", method)
    assert visitor.get(root).json()["enabled"] == [method]
    base = telegram_login.ISSUER if is_phone else "https://" + domain
    callback = telegram_login.CALLBACK if is_phone else identity.CALLBACK
    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    jwk = json.loads(jwt.algorithms.RSAAlgorithm.to_jwk(key.public_key()))
    jwk.update(kid="fixture", alg="RS256")
    factory = httpx.Client
    subject = token_hex(12)
    code = token_hex(12)
    challenge = nonce = token = ""
    calls: list[str] = []

    def handle(req: httpx.Request) -> httpx.Response:
        assert str(req.url).startswith(base + "/")
        path = req.url.path
        calls.append(path)
        if path == ("/token" if is_phone else "/oauth/token"):
            data = parse_qs(req.content.decode())
            assert data["client_id"] == [identifier] and data["code"] == [code]
            assert data["redirect_uri"] == [PUBLIC_API + callback]
            verifier = data["code_verifier"][0]
            assert (
                urlsafe_b64encode(sha256(verifier.encode()).digest())
                .decode()
                .rstrip("=")
                == challenge
            )
            if is_phone:
                assert req.headers["authorization"].startswith("Basic ")
                return httpx.Response(200, json={"id_token": token})
            return httpx.Response(200, json={"access_token": token})
        if is_phone:
            assert path == "/.well-known/jwks.json"
            return httpx.Response(200, json={"keys": [jwk]})
        assert path == "/userinfo" and req.headers["authorization"] == "Bearer " + token
        return httpx.Response(200, json={"sub": subject})

    monkeypatch.setattr(
        httpx,
        "Client",
        lambda **kw: factory(transport=httpx.MockTransport(handle), **kw),
    )

    def finish(action: str = "start", /, **changes: object) -> str:
        nonlocal token, subject, challenge, nonce
        c = owner if action == "link" else other if action == "duplicate" else visitor
        payload = {"provider": method}
        endpoint = "/start"
        if action in {"link", "duplicate"}:
            endpoint = "/link"
            payload["password"] = (
                credentials if action == "link" else other_credentials
            )["password"]
        url = urlsplit(c.post(root + endpoint, json=payload).json()["url"])
        assert url.scheme + "://" + url.netloc == base
        query = parse_qs(url.query)
        assert query["code_challenge_method"] == ["S256"]
        challenge = query["code_challenge"][0]
        assert "client_secret" not in query and "code_verifier" not in query
        if is_phone:
            assert query["scope"] == ["openid phone"]
            nonce = query["nonce"][0]
            now = int(time())
            claims: dict[str, object] = dict(
                iss=base,
                sub="123456789",
                aud=identifier,
                nonce=nonce,
                iat=now,
                exp=now + 180,
                phone_number="15550100001",
                phone_number_verified=True,
            )
            claims.update(changes)
            token = jwt.encode(
                claims, key, algorithm="RS256", headers={"kid": "fixture"}
            )
        else:
            connection = identity.CONNECTIONS[method]
            assert query["scope"] == ["openid"] and query["connection"] == [connection]
            subject = str(changes.get("sub", connection + "|synthetic"))
            token = token_hex(16)
        params = dict(state=query["state"][0], code=code)
        if action == "denied":
            params["error"] = "access_denied"
        response = c.get(callback, params=params, follow_redirects=False)
        assert response.status_code == 303
        return str(response.headers["location"]).split("identity=")[-1]

    assert finish("denied") == "failed" and not calls
    assert finish() == "failed"
    assert finish("link") == "linked"
    assert finish("duplicate") == "failed"
    assert other.get(root + "/links").json()["linked"] == []
    if is_phone:
        invalid: list[dict[str, object]] = [
            dict(phone_number_verified=False),
            dict(phone_number=None),
            dict(nonce="wrong"),
            dict(sub="999"),
            dict(phone_number="15550100002"),
            dict(iss="https://example.com"),
            dict(aud="other"),
            dict(exp=1),
        ]
        # Separate batches of negative cases into independent rate limit windows.
        clock = monotonic()
        monkeypatch.setattr(guards, "monotonic", lambda: clock)
        for bad in invalid:
            clock += 61
            assert finish(**bad) == "failed"
    else:
        assert finish(sub="other|synthetic") == "failed"
    assert visitor.get("/v1/profile").status_code == 401
    assert finish() == "ok"
    assert visitor.get("/v1/profile").json()["email"] == credentials["email"]
    assert (
        owner.post(
            root + "/unlink",
            json={"provider": method, "password": credentials["password"]},
        ).status_code
        == 204
    )
    assert visitor.get("/v1/profile").status_code == 401
    assert finish() == "failed"
