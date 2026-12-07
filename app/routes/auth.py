import logging
from urllib.parse import urlsplit

from fastapi import APIRouter, HTTPException, Request, Response
from fastapi.responses import RedirectResponse

from app import auth
from app.config import Settings
from app.schemas import AuthStatus

router = APIRouter(prefix="/api/auth")
logger = logging.getLogger("brain_spark.auth")


def _settings(request: Request) -> Settings:
    settings: Settings = request.app.state.settings
    if not settings.auth_enabled:
        raise HTTPException(404, "sign-in is not configured")
    return settings


def _set_cookie(response: Response, settings: Settings, name: str, value: str, age: int) -> None:
    # Lax, not Strict: the login cookie must come back on the redirect from Google.
    response.set_cookie(
        name,
        value,
        max_age=age,
        httponly=True,
        samesite="lax",
        secure=settings.base_url.startswith("https://"),
        path="/",
    )


@router.get("/me", response_model=AuthStatus)
async def me(request: Request) -> AuthStatus:
    return AuthStatus(
        auth_required=request.app.state.settings.auth_enabled,
        email=auth.current_email(request),
    )


@router.get("/login")
async def login(request: Request) -> RedirectResponse:
    settings = _settings(request)
    # Cookies belong to one host name, and Google returns to the one in PUBLIC_URL.
    # Someone on another name (127.0.0.1 for localhost, say) is moved there first.
    if request.headers.get("host") != urlsplit(settings.base_url).netloc:
        return RedirectResponse(f"{settings.base_url}/api/auth/login", status_code=302)
    url, cookie = auth.start_login(settings)
    response = RedirectResponse(url, status_code=302)
    _set_cookie(response, settings, auth.LOGIN_COOKIE, cookie, auth.LOGIN_SECONDS)
    return response


@router.get("/callback")
async def callback(request: Request, code: str = "", state: str = "") -> RedirectResponse:
    settings = _settings(request)
    target = "/"
    email = None
    try:
        email = await auth.finish_login(
            settings,
            request.app.state.http,
            code,
            state,
            request.cookies.get(auth.LOGIN_COOKIE, ""),
        )
    except auth.SignInError as exc:
        logger.warning("sign-in failed: %s", exc)
        target = "/?signin=failed"
    if email is not None and email not in settings.allowed_email_set:
        logger.warning("sign-in refused: address is not in ALLOWED_EMAILS")
        target, email = "/?signin=denied", None

    response = RedirectResponse(target, status_code=303)
    response.delete_cookie(auth.LOGIN_COOKIE, path="/")
    if email is not None:
        token = auth.sign(
            {"email": email},
            "session",
            auth.SESSION_SECONDS,
            settings.session_secret.get_secret_value(),
        )
        _set_cookie(response, settings, auth.SESSION_COOKIE, token, auth.SESSION_SECONDS)
    return response


@router.post("/logout", status_code=204)
async def logout() -> Response:
    response = Response(status_code=204)
    response.delete_cookie(auth.SESSION_COOKIE, path="/")
    return response
