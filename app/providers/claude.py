from typing import Any

import anthropic
from anthropic.types.beta import BetaContentBlockParam

from app.config import ProviderId
from app.prompt import OUTPUT_SCHEMA, system_prompt, user_prompt
from app.providers.base import (
    ContentRefused,
    ProviderError,
    decode_json,
    error_detail,
    is_retryable_status,
)
from app.schemas import QuizRequest


class ClaudeProvider:
    id: ProviderId = "claude"

    def __init__(self, api_key: str, model: str, timeout: float) -> None:
        self.model = model
        # Retries are handled by the router so both providers behave the same.
        self.client = anthropic.AsyncAnthropic(api_key=api_key, timeout=timeout, max_retries=0)

    async def generate(self, req: QuizRequest) -> Any:
        content: list[BetaContentBlockParam] = []
        if req.image:
            content.append(
                {
                    "type": "image",
                    "source": {
                        "type": "base64",
                        "media_type": req.image.mime_type,
                        "data": req.image.base64,
                    },
                }
            )
        content.append({"type": "text", "text": user_prompt(req)})

        try:
            response = await self.client.beta.messages.create(
                model=self.model,
                max_tokens=16000,
                system=system_prompt(req),
                messages=[{"role": "user", "content": content}],
                output_config={
                    "effort": "low",
                    "format": {"type": "json_schema", "schema": OUTPUT_SCHEMA},
                },
            )
        except anthropic.APIStatusError as exc:
            body = exc.body if isinstance(exc.body, dict) else {}
            error = body.get("error")
            message = error.get("message") if isinstance(error, dict) else exc.message
            raise ProviderError(
                f"claude HTTP {exc.status_code}: {error_detail(message)}",
                retryable=is_retryable_status(exc.status_code),
            ) from exc
        except anthropic.APIConnectionError as exc:  # includes timeouts
            raise ProviderError(
                f"claude connection error: {error_detail(exc.__cause__ or exc)}", retryable=True
            ) from exc

        if response.stop_reason == "refusal":
            raise ContentRefused("claude refused the request")
        if response.stop_reason == "max_tokens":
            raise ProviderError("claude response was truncated", retryable=False)
        return decode_json(next((b.text for b in response.content if b.type == "text"), None))

    async def aclose(self) -> None:
        await self.client.close()
