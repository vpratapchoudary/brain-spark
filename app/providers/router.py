"""Provider selection, retries, output validation and failover."""

import asyncio
import logging
import random
import time
from collections.abc import Awaitable, Callable, Mapping
from typing import Any

from pydantic import ValidationError

from app.config import ProviderId
from app.providers.base import ContentRefused, ProviderError, QuizProvider
from app.schemas import Question, QuizRequest

log = logging.getLogger("brain_spark.providers")

ATTEMPTS_PER_PROVIDER = 2


class AllProvidersFailed(Exception):
    pass


def validate_questions(raw: Any, count: int) -> list[Question]:
    items = raw.get("questions") if isinstance(raw, dict) else None
    if not isinstance(items, list) or len(items) < count:
        raise ProviderError("wrong number of questions", retryable=True)
    try:
        # Extra questions are harmless; missing or malformed ones are not.
        return [Question.model_validate(item) for item in items[:count]]
    except ValidationError as exc:
        raise ProviderError("questions failed validation", retryable=True) from exc


class ProviderRouter:
    def __init__(
        self,
        providers: Mapping[ProviderId, QuizProvider],
        order: list[ProviderId],
        timeout: float,
        sleep: Callable[[float], Awaitable[None]] = asyncio.sleep,
    ) -> None:
        self.providers = providers
        self.order = order
        self.timeout = timeout
        self.sleep = sleep

    async def generate(self, req: QuizRequest) -> tuple[list[Question], ProviderId]:
        order = list(self.order)
        if req.provider in order:
            order.remove(req.provider)
            order.insert(0, req.provider)

        # Overall deadline, so retries plus failover cannot outlast the client's patience.
        try:
            async with asyncio.timeout(self.timeout * 2):
                return await self._try_providers(req, order)
        except TimeoutError as exc:
            raise AllProvidersFailed() from exc

    async def _try_providers(
        self, req: QuizRequest, order: list[ProviderId]
    ) -> tuple[list[Question], ProviderId]:
        for name in order:
            for attempt in range(1, ATTEMPTS_PER_PROVIDER + 1):
                started = time.monotonic()
                try:
                    async with asyncio.timeout(self.timeout):
                        raw = await self.providers[name].generate(req)
                    questions = validate_questions(raw, req.count)
                except TimeoutError:
                    error = ProviderError("timed out", retryable=True)
                except ContentRefused as exc:
                    log.warning("provider=%s refused: %s", name, exc)
                    raise
                except ProviderError as exc:
                    error = exc
                except Exception as exc:  # SDK surprises must not take the request down
                    log.error("provider=%s unexpected error type=%s", name, type(exc).__name__)
                    error = ProviderError("unexpected error", retryable=False)
                else:
                    # Never log topic, prompt or image content.
                    log.info("provider=%s ok seconds=%.1f", name, time.monotonic() - started)
                    return questions, name

                log.warning("provider=%s attempt=%d failed: %s", name, attempt, error)
                if not error.retryable or attempt == ATTEMPTS_PER_PROVIDER:
                    break
                await self.sleep(0.5 * attempt + random.uniform(0, 0.5))

        raise AllProvidersFailed()

    async def aclose(self) -> None:
        for provider in self.providers.values():
            await provider.aclose()
