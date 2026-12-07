"""Adapter contract tests: real SDK request/response handling over a fake network."""

import base64
import json
from collections.abc import Callable
from typing import Any

import anthropic
import httpx
import httpx2
import pytest
from google import genai
from google.genai import types

from app.providers.base import ContentRefused, ProviderError, error_detail
from app.providers.claude import ClaudeProvider
from app.providers.gemini import GeminiProvider
from app.providers.router import validate_questions
from tests.conftest import quiz, quiz_request

PNG = base64.b64encode(b"\x89PNG\r\n\x1a\n" + b"0" * 20).decode()
IMAGE_REQUEST = {"image": {"mime_type": "image/png", "base64": PNG}}


def claude_with(handler: Callable[[httpx2.Request], httpx2.Response]) -> ClaudeProvider:
    provider = ClaudeProvider("test-key", "claude-sonnet-5-5", 5)
    provider.client = anthropic.AsyncAnthropic(
        api_key="test-key",
        max_retries=0,
        http_client=anthropic.DefaultAsyncHttpxClient(transport=httpx2.MockTransport(handler)),
    )
    return provider


def claude_message(text: str, stop_reason: str = "end_turn") -> dict[str, Any]:
    return {
        "id": "msg_1",
        "type": "message",
        "role": "assistant",
        "model": "claude-sonnet-5-5",
        "content": [{"type": "text", "text": text}],
        "stop_reason": stop_reason,
        "stop_sequence": None,
        "usage": {"input_tokens": 1, "output_tokens": 1},
    }


async def test_claude_success_and_request_shape() -> None:
    seen: dict[str, Any] = {}

    def handler(request: httpx2.Request) -> httpx2.Response:
        seen.update(json.loads(request.content))
        return httpx2.Response(200, json=claude_message(json.dumps(quiz())))

    raw = await claude_with(handler).generate(quiz_request(**IMAGE_REQUEST))
    assert len(validate_questions(raw, 5)) == 5
    assert seen["model"] == "claude-sonnet-5-5"
    assert seen["output_config"]["format"]["type"] == "json_schema"
    assert "fallbacks" not in seen  # a refusal must not be answered by another model
    assert [b["type"] for b in seen["messages"][0]["content"]] == ["image", "text"]
    # Rejected with a 400 by this model.
    assert not {"tool_choice", "temperature", "thinking"} & set(seen)


@pytest.mark.parametrize(
    ("status", "retryable"), [(401, False), (400, False), (429, True), (529, True)]
)
async def test_claude_http_errors(status: int, retryable: bool) -> None:
    error = {"type": "error", "error": {"type": "api_error", "message": "credit too low"}}
    provider = claude_with(lambda _: httpx2.Response(status, json=error))
    with pytest.raises(ProviderError) as caught:
        await provider.generate(quiz_request())
    assert caught.value.retryable is retryable
    assert str(caught.value) == f"claude HTTP {status}: credit too low"


async def test_claude_refusal_is_final() -> None:
    provider = claude_with(lambda _: httpx2.Response(200, json=claude_message("", "refusal")))
    with pytest.raises(ContentRefused):
        await provider.generate(quiz_request())


def gemini_with(handler: Callable[[httpx.Request], httpx.Response]) -> GeminiProvider:
    provider = GeminiProvider("test-key", "gemini-3.8-flash", 5)
    provider.client = genai.Client(
        api_key="test-key",
        http_options=types.HttpOptions(
            httpx_async_client=httpx.AsyncClient(transport=httpx.MockTransport(handler))
        ),
    )
    return provider


async def test_gemini_success_and_request_shape() -> None:
    seen: dict[str, Any] = {}

    def handler(request: httpx.Request) -> httpx.Response:
        seen["url"] = str(request.url)
        seen["body"] = json.loads(request.content)
        part = {"text": json.dumps(quiz())}
        return httpx.Response(200, json={"candidates": [{"content": {"parts": [part]}}]})

    raw = await gemini_with(handler).generate(quiz_request(**IMAGE_REQUEST))
    assert len(validate_questions(raw, 5)) == 5
    assert "gemini-3.8-flash:generateContent" in seen["url"]
    assert "test-key" not in seen["url"]  # the key travels in a header
    assert seen["body"]["generationConfig"]["responseMimeType"] == "application/json"
    assert len(seen["body"]["contents"][0]["parts"]) == 2
    safety = seen["body"]["safetySettings"]
    assert len(safety) == 4
    assert {s["threshold"] for s in safety} == {"BLOCK_LOW_AND_ABOVE"}


@pytest.mark.parametrize(
    "reply",
    [
        {"promptFeedback": {"blockReason": "SAFETY"}},
        {"promptFeedback": {"blockReason": "PROHIBITED_CONTENT"}},
        {"candidates": [{"finishReason": "SAFETY"}]},
        {"candidates": [{"finishReason": "PROHIBITED_CONTENT"}]},
    ],
)
async def test_gemini_safety_block_is_final(reply: dict[str, Any]) -> None:
    provider = gemini_with(lambda _: httpx.Response(200, json=reply))
    with pytest.raises(ContentRefused):
        await provider.generate(quiz_request())


async def test_gemini_empty_reply_without_a_block_is_retryable() -> None:
    provider = gemini_with(lambda _: httpx.Response(200, json={"candidates": []}))
    with pytest.raises(ProviderError) as caught:
        await provider.generate(quiz_request())
    assert caught.value.retryable


@pytest.mark.parametrize(
    ("status", "retryable"), [(403, False), (400, False), (429, True), (503, True)]
)
async def test_gemini_http_errors(status: int, retryable: bool) -> None:
    error = {"error": {"code": status, "message": "quota exceeded", "status": "ERR"}}
    provider = gemini_with(lambda _: httpx.Response(status, json=error))
    with pytest.raises(ProviderError) as caught:
        await provider.generate(quiz_request())
    assert caught.value.retryable is retryable
    assert str(caught.value) == f"gemini HTTP {status}: quota exceeded"


def test_error_detail_is_safe_to_log() -> None:
    detail = error_detail("bad key sk-ant-api03-abcdefghijkl\nAIzaSyA1234567890 " + "x" * 500)
    assert "abcdefgh" not in detail
    assert "SyA12345" not in detail
    assert "\n" not in detail
    assert len(detail) <= 303
