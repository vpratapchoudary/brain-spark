from typing import Any

import pytest

from app.config import Settings
from app.schemas import QuizRequest


@pytest.fixture(autouse=True)
def isolated_env(monkeypatch: pytest.MonkeyPatch, tmp_path: Any) -> None:
    """Tests must never pick up real keys from the shell or a local .env."""
    for name in Settings.model_fields:
        monkeypatch.delenv(name.upper(), raising=False)
    monkeypatch.chdir(tmp_path)


def request_body(**overrides: Any) -> dict[str, Any]:
    return {
        "topic": "Volcanoes",
        "difficulty": "Explorer (Easy)",
        "count": 5,
        "age_bracket": "8-10",
        "locale": "en",
        **overrides,
    }


def quiz_request(**overrides: Any) -> QuizRequest:
    return QuizRequest.model_validate(request_body(**overrides))


def question(**overrides: Any) -> dict[str, Any]:
    return {
        "question": "What is lava?",
        "options": ["Molten rock", "Ice", "Sand", "Steam"],
        "correctIndex": 0,
        "hint": "It is very hot.",
        "explanation": "Lava is molten rock at the surface.",
        **overrides,
    }


def quiz(n: int = 5) -> dict[str, Any]:
    return {"questions": [question() for _ in range(n)]}


class FakeProvider:
    """Returns (or raises) the scripted results in order, repeating the last one."""

    def __init__(self, provider_id: str, *results: Any) -> None:
        self.id = provider_id
        self.results = list(results)
        self.calls = 0

    async def generate(self, req: QuizRequest) -> Any:
        result = self.results[min(self.calls, len(self.results) - 1)]
        self.calls += 1
        if isinstance(result, Exception):
            raise result
        return result

    async def aclose(self) -> None:
        pass


async def no_sleep(_: float) -> None:
    pass
