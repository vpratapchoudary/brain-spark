import pytest

from app.providers.base import ContentRefused, ProviderError
from app.providers.router import AllProvidersFailed, ProviderRouter
from tests.conftest import FakeProvider, no_sleep, quiz, quiz_request

RETRY = ProviderError("503", retryable=True)
FATAL = ProviderError("401", retryable=False)


def router(*providers: FakeProvider) -> ProviderRouter:
    return ProviderRouter(
        {p.id: p for p in providers},  # type: ignore[misc]
        [p.id for p in providers],  # type: ignore[misc]
        timeout=5,
        sleep=no_sleep,
    )


@pytest.mark.parametrize(
    ("first_results", "first_calls", "winner"),
    [
        ((quiz(),), 1, "gemini"),
        ((RETRY, quiz()), 2, "gemini"),
        ((RETRY,), 2, "claude"),
        ((FATAL,), 1, "claude"),
        (({"questions": []},), 2, "claude"),
        ((RuntimeError("boom"),), 1, "claude"),
    ],
)
async def test_retry_and_failover(
    first_results: tuple[object, ...], first_calls: int, winner: str
) -> None:
    gemini = FakeProvider("gemini", *first_results)
    claude = FakeProvider("claude", quiz())
    _, source = await router(gemini, claude).generate(quiz_request())
    assert (gemini.calls, source) == (first_calls, winner)


async def test_all_fail() -> None:
    with pytest.raises(AllProvidersFailed):
        await router(FakeProvider("gemini", FATAL), FakeProvider("claude", FATAL)).generate(
            quiz_request()
        )


async def test_requested_provider_goes_first() -> None:
    gemini, claude = FakeProvider("gemini", quiz()), FakeProvider("claude", quiz())
    _, source = await router(gemini, claude).generate(quiz_request(provider="claude"))
    assert source == "claude"
    assert gemini.calls == 0


async def test_refusal_is_not_retried_or_failed_over() -> None:
    gemini = FakeProvider("gemini", ContentRefused("blocked"))
    claude = FakeProvider("claude", quiz())
    with pytest.raises(ContentRefused):
        await router(gemini, claude).generate(quiz_request())
    assert (gemini.calls, claude.calls) == (1, 0)
