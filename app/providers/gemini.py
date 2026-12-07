from typing import Any

import httpx
import httpx2
from google import genai
from google.genai import errors, types

from app.config import ProviderId
from app.prompt import OUTPUT_SCHEMA, system_prompt, user_prompt
from app.providers.base import ProviderError, decode_json, error_detail, is_retryable_status
from app.schemas import QuizRequest


class GeminiProvider:
    id: ProviderId = "gemini"

    def __init__(self, api_key: str, model: str, timeout: float) -> None:
        self.model = model
        self.client = genai.Client(
            api_key=api_key,
            http_options=types.HttpOptions(timeout=int(timeout * 1000)),  # milliseconds
        )

    async def generate(self, req: QuizRequest) -> Any:
        parts = [types.Part.from_text(text=user_prompt(req))]
        if req.image:
            parts.append(
                types.Part.from_bytes(data=req.image.decoded(), mime_type=req.image.mime_type)
            )
        try:
            response = await self.client.aio.models.generate_content(
                model=self.model,
                contents=[types.Content(role="user", parts=parts)],
                config=types.GenerateContentConfig(
                    system_instruction=system_prompt(req),
                    response_mime_type="application/json",
                    response_json_schema=OUTPUT_SCHEMA,
                ),
            )
        except errors.APIError as exc:
            raise ProviderError(
                f"gemini HTTP {exc.code}: {error_detail(exc.message)}",
                retryable=is_retryable_status(exc.code),
            ) from exc
        except (httpx.TransportError, httpx2.TransportError, OSError) as exc:
            raise ProviderError(
                f"gemini connection error: {error_detail(exc)}", retryable=True
            ) from exc
        return decode_json(response.text)

    async def aclose(self) -> None:
        await self.client.aio.aclose()
