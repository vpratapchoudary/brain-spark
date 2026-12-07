from fastapi import APIRouter, Depends, HTTPException, Request

from app.auth import require_user
from app.fallback import offline_questions
from app.providers.base import ContentRefused
from app.providers.router import AllProvidersFailed
from app.schemas import QuizRequest, QuizResponse

router = APIRouter()


def client_ip(request: Request) -> str:
    if request.app.state.settings.trust_proxy_headers:
        # The proxy appends the real peer last; earlier entries are client-controlled.
        forwarded = request.headers.get("x-forwarded-for", "")
        if forwarded:
            return forwarded.split(",")[-1].strip()
    return request.client.host if request.client else "unknown"


@router.post(
    "/api/quiz/generate", response_model=QuizResponse, dependencies=[Depends(require_user)]
)
async def generate(body: QuizRequest, request: Request) -> QuizResponse:
    state = request.app.state
    if body.image and len(body.image.decoded()) > state.settings.max_image_bytes:
        raise HTTPException(413, "image too large")
    if not state.limiter.allow(client_ip(request)):
        raise HTTPException(429, "rate_limited", headers={"Retry-After": "60"})

    if body.provider and body.provider not in state.providers.order:
        raise HTTPException(400, "provider not available")

    if state.providers.order:
        if not state.budget.take():
            raise HTTPException(429, "budget_exhausted", headers={"Retry-After": "3600"})
        try:
            questions, source = await state.providers.generate(body)
            return QuizResponse(questions=questions, source=source)
        except ContentRefused as exc:
            raise HTTPException(422, "content_refused") from exc
        except AllProvidersFailed:
            pass

    return QuizResponse(questions=offline_questions(body.count), source="offline")
