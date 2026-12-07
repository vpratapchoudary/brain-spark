import json
import re
from typing import Any, Protocol

from app.config import ProviderId
from app.schemas import QuizRequest


class ProviderError(Exception):
    """A failed generation. `retryable` says whether the same provider is worth retrying."""

    def __init__(self, message: str, *, retryable: bool) -> None:
        super().__init__(message)
        self.retryable = retryable


class ContentRefused(ProviderError):
    """The provider declined on safety grounds. Final: never retried or sent elsewhere."""

    def __init__(self, message: str) -> None:
        super().__init__(message, retryable=False)


MAX_ERROR_DETAIL = 300
_KEY_LIKE = re.compile(r"(sk-ant-|sk-|AIza|AQ\.)[A-Za-z0-9_\-]{8,}")


def error_detail(message: object) -> str:
    """Make an upstream error message safe to log: one line, no key-like text, bounded."""
    text = " ".join(str(message or "no details").split())
    text = _KEY_LIKE.sub("[redacted]", text)
    return text if len(text) <= MAX_ERROR_DETAIL else text[:MAX_ERROR_DETAIL] + "..."


class QuizProvider(Protocol):
    id: ProviderId

    async def generate(self, req: QuizRequest) -> Any:
        """Return the model's decoded JSON, unvalidated."""
        ...

    async def aclose(self) -> None: ...


def is_retryable_status(status: int) -> bool:
    return status in (408, 429) or status >= 500


def decode_json(text: str | None) -> Any:
    if not text:
        raise ProviderError("empty response", retryable=True)
    try:
        return json.loads(text)
    except json.JSONDecodeError as exc:
        raise ProviderError("response was not valid JSON", retryable=True) from exc
