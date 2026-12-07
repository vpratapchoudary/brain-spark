"""Google sign-in limited to an allowlist of email addresses.

Sessions are signed cookies, so there is no database. The allowlist is checked on every
request: removing an address ends that person's access at the next restart.
"""

import base64
import hashlib
import hmac
import json
import secrets
import time
from typing import Any
from urllib.parse import urlencode

import httpx
from fastapi import HTTPException, Request

from app.config import Settings

AUTHORIZE_URL = "https://accounts.google.com/o/oauth2/v2/auth"
TOKEN_URL = "https://oauth2.googleapis.com/token"  # noqa: S105
ISSUERS = ("https://accounts.google.com", "accounts.google.com")

SESSION_COOKIE = "bs_session"
LOGIN_COOKIE = "bs_login"
SESSION_SECONDS = 30 * 24 * 3600
LOGIN_SECONDS = 600


class SignInError(Exception):
    pass


def _b64(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()


def _unb64(text: str) -> bytes:
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))


def _mac(body: str, secret: str) -> str:
    return _b64(hmac.new(secret.encode(), body.encode(), hashlib.sha256).digest())


def sign(data: dict[str, Any], purpose: str, ttl: int, secret: str) -> str:
    payload = {**data, "purpose": purpose, "exp": int(time.time()) + ttl}
    body = _b64(json.dumps(payload).encode())
    return f"{body}.{_mac(body, secret)}"


def unsign(token: str, purpose: str, secret: str) -> dict[str, Any] | None:
    """The signed data, or None if forged, expired or meant for something else."""
    body, _, mac = token.partition(".")
    if not hmac.compare_digest(mac.encode(), _mac(body, secret).encode()):
        return None
    data: dict[str, Any] = json.loads(_unb64(body))
    if data["purpose"] != purpose or data["exp"] < time.time():
        return None
    return data


def current_email(request: Request) -> str | None:
    settings: Settings = request.app.state.settings
    token = request.cookies.get(SESSION_COOKIE)
    if not settings.auth_enabled or not token:
        return None
    data = unsign(token, "session", settings.session_secret.get_secret_value())
    if not data or data["email"] not in settings.allowed_email_set:
        return None
    return str(data["email"])


def require_user(request: Request) -> None:
    """Route dependency. Does nothing when sign-in is not configured (local use)."""
    if request.app.state.settings.auth_enabled and current_email(request) is None:
        raise HTTPException(401, "sign_in_required")


def start_login(settings: Settings) -> tuple[str, str]:
    """The Google URL to send the browser to, and the cookie that ties the reply to it."""
    state, nonce, verifier = (secrets.token_urlsafe(32) for _ in range(3))
    query = urlencode(
        {
            "client_id": settings.google_client_id,
            "redirect_uri": settings.redirect_uri,
            "response_type": "code",
            "scope": "openid email",
            "state": state,
            "nonce": nonce,
            "code_challenge": _b64(hashlib.sha256(verifier.encode()).digest()),
            "code_challenge_method": "S256",
            "prompt": "select_account",
        }
    )
    cookie = sign(
        {"state": state, "nonce": nonce, "verifier": verifier},
        "login",
        LOGIN_SECONDS,
        settings.session_secret.get_secret_value(),
    )
    return f"{AUTHORIZE_URL}?{query}", cookie


async def finish_login(
    settings: Settings, http: httpx.AsyncClient, code: str, state: str, cookie: str
) -> str:
    """Exchange Google's code and return the verified email (not yet allowlist-checked)."""
    login = unsign(cookie, "login", settings.session_secret.get_secret_value())
    if not login or not code or not hmac.compare_digest(login["state"].encode(), state.encode()):
        raise SignInError("state mismatch or expired")
    try:
        response = await http.post(
            TOKEN_URL,
            data={
                "code": code,
                "client_id": settings.google_client_id,
                "client_secret": settings.google_client_secret.get_secret_value(),
                "redirect_uri": settings.redirect_uri,
                "grant_type": "authorization_code",
                "code_verifier": login["verifier"],
            },
        )
        response.raise_for_status()
        # The ID token came straight from Google over TLS in exchange for our client
        # secret, so OpenID Connect does not require checking its signature. Its claims
        # are still checked. Never accept an ID token sent by the browser this way.
        claims = json.loads(_unb64(response.json()["id_token"].split(".")[1]))
        valid = (
            claims["iss"] in ISSUERS
            and claims["aud"] == settings.google_client_id
            and claims["exp"] > time.time()
            and claims["nonce"] == login["nonce"]
            and claims["email_verified"] is True
        )
        email = str(claims["email"]).lower()
    except (httpx.HTTPError, KeyError, IndexError, ValueError, TypeError) as exc:
        raise SignInError(f"token exchange failed: {type(exc).__name__}") from exc
    if not valid:
        raise SignInError("ID token claims rejected")
    return email
