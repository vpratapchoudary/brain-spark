import base64
import json
import time
from typing import Any
from urllib.parse import parse_qs, urlsplit

import httpx
import pytest
from fastapi.testclient import TestClient

from app import auth
from app.config import Settings
from app.main import create_app
from tests.conftest import request_body

SECRET = "s" * 40
CONFIG: dict[str, Any] = {
    "google_client_id": "client-id",
    "google_client_secret": "client-secret",
    "allowed_emails": " Parent@Example.com , other@example.com",
    "session_secret": SECRET,
}
BASE = "http://localhost:8080"
GENERATE = "/api/quiz/generate"


class FakeGoogle:
    """Answers the token request with an ID token for whatever claims a test wants."""

    def __init__(self, **claims: Any) -> None:
        self.claims = claims
        self.nonce = ""
        self.sent: dict[str, list[str]] = {}

    def __call__(self, request: httpx.Request) -> httpx.Response:
        self.sent = parse_qs(request.content.decode())
        claims = {
            "iss": "https://accounts.google.com",
            "aud": "client-id",
            "exp": time.time() + 60,
            "nonce": self.nonce,
            "email": "parent@example.com",
            "email_verified": True,
            **self.claims,
        }
        payload = base64.urlsafe_b64encode(json.dumps(claims).encode()).decode().rstrip("=")
        return httpx.Response(200, json={"id_token": f"header.{payload}.signature"})


def client(google: Any = None, **settings: Any) -> TestClient:
    app = create_app(Settings(**{**CONFIG, **settings}))
    if google:
        app.state.http = httpx.AsyncClient(transport=httpx.MockTransport(google))
    return TestClient(app, base_url=BASE, follow_redirects=False)


def sign_in(api: TestClient, google: FakeGoogle) -> httpx.Response:
    start = api.get("/api/auth/login")
    query = parse_qs(urlsplit(start.headers["location"]).query)
    google.nonce = query["nonce"][0]
    return api.get("/api/auth/callback", params={"code": "abc", "state": query["state"][0]})


def test_quiz_needs_sign_in() -> None:
    api = client()
    assert api.get("/api/auth/me").json() == {"auth_required": True, "email": None}
    assert api.post(GENERATE, json=request_body()).status_code == 401


def test_allowed_address_signs_in_and_out() -> None:
    google = FakeGoogle(email="PARENT@example.com")
    api = client(google)
    done = sign_in(api, google)
    assert done.headers["location"] == "/"
    cookie = next(c for c in done.headers.get_list("set-cookie") if c.startswith("bs_session="))
    assert "HttpOnly" in cookie and "SameSite=lax" in cookie
    assert google.sent["code_verifier"][0]

    assert api.get("/api/auth/me").json()["email"] == "parent@example.com"
    assert api.post(GENERATE, json=request_body()).status_code == 200
    assert api.post("/api/auth/logout").status_code == 204
    assert api.post(GENERATE, json=request_body()).status_code == 401


def test_other_address_is_refused() -> None:
    google = FakeGoogle(email="stranger@example.com")
    api = client(google)
    assert sign_in(api, google).headers["location"] == "/?signin=denied"
    assert api.post(GENERATE, json=request_body()).status_code == 401


@pytest.mark.parametrize(
    "claims",
    [
        {"email_verified": False},
        {"aud": "someone-else"},
        {"iss": "https://evil.example"},
        {"exp": 0},
        {"nonce": "replayed"},
    ],
)
def test_bad_id_token_is_refused(claims: dict[str, Any]) -> None:
    google = FakeGoogle(**claims)
    api = client(google)
    assert sign_in(api, google).headers["location"] == "/?signin=failed"
    assert api.get("/api/auth/me").json()["email"] is None


def test_callback_without_matching_state_is_refused() -> None:
    google = FakeGoogle()
    api = client(google)
    api.get("/api/auth/login")
    response = api.get("/api/auth/callback", params={"code": "abc", "state": "forged"})
    assert response.headers["location"] == "/?signin=failed"
    assert not google.sent  # nothing was sent to Google


def test_google_error_is_handled() -> None:
    google = FakeGoogle()
    api = client(lambda _: httpx.Response(400, json={"error": "invalid_grant"}))
    assert sign_in(api, google).headers["location"] == "/?signin=failed"


def test_removed_address_loses_access() -> None:
    token = auth.sign({"email": "parent@example.com"}, "session", 60, SECRET)
    api = client(allowed_emails="other@example.com")
    api.cookies.set(auth.SESSION_COOKIE, token)
    assert api.post(GENERATE, json=request_body()).status_code == 401


@pytest.mark.parametrize(
    "token",
    [
        "garbage",
        "é.é",
        auth.sign({"email": "parent@example.com"}, "session", 60, "x" * 40),  # wrong key
        auth.sign({"email": "parent@example.com"}, "session", -1, SECRET),  # expired
        auth.sign({"email": "parent@example.com"}, "login", 60, SECRET),  # wrong purpose
    ],
)
def test_bad_session_cookie_is_refused(token: str) -> None:
    api = client()
    headers = {"cookie": f"{auth.SESSION_COOKIE}={token}".encode("latin-1")}
    assert api.post(GENERATE, json=request_body(), headers=headers).status_code == 401  # type: ignore[arg-type]


def test_login_moves_to_the_public_host_first() -> None:
    api = client(public_url="https://spark.example")
    response = api.get("/api/auth/login")
    assert response.headers["location"] == "https://spark.example/api/auth/login"


def test_https_deployment_uses_secure_cookies(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("RENDER_EXTERNAL_URL", "https://spark.onrender.com")
    app = create_app(Settings(**CONFIG))
    response = TestClient(app, base_url="https://spark.onrender.com").get(
        "/api/auth/login", follow_redirects=False
    )
    assert "Secure" in response.headers["set-cookie"]
    assert "spark.onrender.com%2Fapi%2Fauth%2Fcallback" in response.headers["location"]


@pytest.mark.parametrize(
    "bad",
    [
        {"require_auth": True},
        {**CONFIG, "allowed_emails": " , "},
        {**CONFIG, "session_secret": "short"},
        {**CONFIG, "public_url": "http://spark.example"},
        {"allowed_emails": "parent@example.com"},
    ],
)
def test_incomplete_sign_in_config_fails_at_boot(bad: dict[str, Any]) -> None:
    with pytest.raises(ValueError):
        Settings(**bad)


def test_config_errors_do_not_print_secrets() -> None:
    with pytest.raises(ValueError) as caught:
        Settings(**{**CONFIG, "allowed_emails": ""})
    assert "client-secret" not in str(caught.value)
    assert SECRET not in str(caught.value)
