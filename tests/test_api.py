from pathlib import Path
from typing import Any

import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.fallback import offline_questions
from app.main import create_app
from app.providers.base import ContentRefused, ProviderError
from app.providers.router import ProviderRouter
from tests.conftest import FakeProvider, no_sleep, quiz, request_body

URL = "/api/quiz/generate"


def client(*results: Any, **settings: Any) -> TestClient:
    app = create_app(Settings(**settings))
    if results:
        app.state.providers = ProviderRouter(
            {"gemini": FakeProvider("gemini", *results)}, ["gemini"], 5, sleep=no_sleep
        )
    return TestClient(app)


def test_generate() -> None:
    response = client(quiz()).post(URL, json=request_body())
    assert response.status_code == 200
    assert response.json()["source"] == "gemini"
    assert len(response.json()["questions"]) == 5


@pytest.mark.parametrize("count", [5, 8, 12])
def test_offline_without_keys(count: int) -> None:
    body = client().post(URL, json=request_body(count=count)).json()
    assert body["source"] == "offline"
    assert len(body["questions"]) == count


def test_offline_when_provider_fails() -> None:
    response = client(ProviderError("401", retryable=False)).post(URL, json=request_body())
    assert response.json()["source"] == "offline"


def test_refusal_is_reported_instead_of_served_offline() -> None:
    response = client(ContentRefused("blocked")).post(URL, json=request_body())
    assert (response.status_code, response.json()) == (422, {"detail": "content_refused"})


def test_offline_answers_are_shuffled() -> None:
    indexes = {q.correctIndex for _ in range(5) for q in offline_questions(12)}
    assert len(indexes) > 1


def test_rate_limit() -> None:
    api = client(rate_limit_per_minute=1)
    assert api.post(URL, json=request_body()).status_code == 200
    blocked = api.post(URL, json=request_body())
    assert (blocked.status_code, blocked.json()["detail"]) == (429, "rate_limited")


def test_spoofed_forwarded_for_does_not_bypass_limit() -> None:
    api = client(rate_limit_per_minute=1)
    api.post(URL, json=request_body(), headers={"x-forwarded-for": "1.1.1.1"})
    second = api.post(URL, json=request_body(), headers={"x-forwarded-for": "2.2.2.2"})
    assert second.status_code == 429


def test_budget() -> None:
    api = client(quiz(), daily_request_budget=1)
    assert api.post(URL, json=request_body()).status_code == 200
    blocked = api.post(URL, json=request_body())
    assert (blocked.status_code, blocked.json()["detail"]) == (429, "budget_exhausted")


def test_unavailable_provider() -> None:
    assert client(quiz()).post(URL, json=request_body(provider="claude")).status_code == 400


def test_validation_error_does_not_echo_input() -> None:
    response = client().post(URL, json=request_body(topic="secret" * 40))
    assert response.status_code == 422
    assert "secret" not in response.text


def test_body_cap() -> None:
    response = client(max_image_bytes=100).post(URL, content=b"x" * 20_000)
    assert response.status_code == 413


def test_image_cap() -> None:
    import base64

    data = base64.b64encode(b"\xff\xd8\xff" + b"0" * 200).decode()
    body = request_body(image={"mime_type": "image/jpeg", "base64": data})
    assert client(max_image_bytes=100).post(URL, json=body).status_code == 413


def test_static_files_health_and_headers(tmp_path: Path) -> None:
    (tmp_path / "assets").mkdir()
    (tmp_path / "index.html").write_text("<title>Brain Spark</title>")
    (tmp_path / "assets" / "index-abc123.js").write_text("")
    api = client(gemini_api_key="k", static_dir=tmp_path)

    page = api.get("/")
    assert "Brain Spark" in page.text
    assert page.headers["cache-control"] == "no-cache"
    policy = page.headers["content-security-policy"]
    assert "script-src 'self'; style-src 'self';" in policy
    assert "unsafe" not in policy

    assert "immutable" in api.get("/assets/index-abc123.js").headers["cache-control"]
    assert api.get("/assets/missing.js").headers["cache-control"] == "no-cache"
    health = api.get("/api/health")
    assert health.json() == {"status": "ok", "providers": ["gemini"]}
    assert health.headers["cache-control"] == "no-store"


def test_api_runs_without_a_built_frontend(tmp_path: Path) -> None:
    api = client(static_dir=tmp_path / "missing")
    assert api.get("/").status_code == 404
    assert api.get("/api/health").status_code == 200


@pytest.mark.parametrize(
    "bad",
    [
        {"ai_providers_enabled": "gemini,openai"},
        {"ai_provider": "claude", "ai_providers_enabled": "gemini"},
        {"anthropic_api_key": "k"},  # default provider (gemini) has no key
    ],
)
def test_misconfiguration_fails_at_boot(bad: dict[str, str]) -> None:
    with pytest.raises(ValueError):
        Settings(**bad)  # type: ignore[arg-type]
