import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.requests import Request

from app.config import Settings, get_settings
from app.limits import DailyBudget, RateLimiter
from app.middleware import BodyLimitMiddleware, SecurityHeadersMiddleware
from app.providers import build_router
from app.routes import auth, generate, health

logger = logging.getLogger("brain_spark")


async def validation_error(_: Request, exc: Exception) -> JSONResponse:
    """Report which fields failed without echoing the input (images, topics) back."""
    assert isinstance(exc, RequestValidationError)  # noqa: S101
    detail = [{"loc": list(e["loc"]), "msg": e["msg"]} for e in exc.errors()]
    return JSONResponse({"detail": detail}, status_code=422)


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or get_settings()
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
    # httpx logs full request URLs at INFO.
    for noisy in ("httpx", "httpx2"):
        logging.getLogger(noisy).setLevel(logging.WARNING)

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        yield
        await app.state.providers.aclose()
        await app.state.http.aclose()

    app = FastAPI(
        title="Brain Spark", docs_url=None, redoc_url=None, openapi_url=None, lifespan=lifespan
    )
    app.state.settings = settings
    app.state.http = httpx.AsyncClient(timeout=10)  # for Google sign-in
    app.state.providers = build_router(settings)
    app.state.limiter = RateLimiter(settings.rate_limit_per_minute)
    app.state.budget = DailyBudget(settings.daily_request_budget)

    # base64 inflates by 4/3; leave room for the rest of the JSON.
    app.add_middleware(BodyLimitMiddleware, max_bytes=settings.max_image_bytes * 4 // 3 + 16_384)
    app.add_middleware(SecurityHeadersMiddleware)
    app.add_exception_handler(RequestValidationError, validation_error)
    app.include_router(auth.router)
    app.include_router(health.router)
    app.include_router(generate.router)
    if settings.static_dir.is_dir():
        app.mount("/", StaticFiles(directory=settings.static_dir, html=True), name="static")
    else:
        logger.warning("no frontend at %s; run `npm run build` in web/", settings.static_dir)
    if not settings.auth_enabled:
        logger.warning("sign-in is off: anyone who can reach this server can use it")
    return app
