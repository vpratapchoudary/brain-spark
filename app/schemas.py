"""Request, model-output and response models."""

import base64
import binascii
import re
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.config import ProviderId

Difficulty = Literal["Explorer (Easy)", "Challenger (Medium)", "Mastermind (Hard)"]
Locale = Literal["en", "fr", "es", "hi", "kn", "te"]
AgeBracket = Literal["5-7", "8-10", "11-13", "14-17", "18+"]
ImageMime = Literal["image/jpeg", "image/png", "image/webp"]

_CONTROL_CHARS = re.compile(r"[\x00-\x1f\x7f]+")
_MAGIC: dict[str, tuple[bytes, ...]] = {
    "image/jpeg": (b"\xff\xd8\xff",),
    "image/png": (b"\x89PNG\r\n\x1a\n",),
    "image/webp": (b"RIFF",),
}


class ImagePayload(BaseModel):
    model_config = ConfigDict(extra="forbid")

    mime_type: ImageMime
    base64: str = Field(min_length=1)

    @model_validator(mode="after")
    def check_content(self) -> "ImagePayload":
        data = self.decoded()
        if not data.startswith(_MAGIC[self.mime_type]):
            raise ValueError("image content does not match mime_type")
        if self.mime_type == "image/webp" and data[8:12] != b"WEBP":
            raise ValueError("image content does not match mime_type")
        return self

    def decoded(self) -> bytes:
        try:
            return base64.b64decode(self.base64, validate=True)
        except (binascii.Error, ValueError) as exc:
            raise ValueError("image is not valid base64") from exc


class QuizRequest(BaseModel):
    # extra="forbid" rejects e.g. a birth date a client might send by mistake.
    model_config = ConfigDict(extra="forbid")

    topic: str = Field(max_length=160)
    difficulty: Difficulty
    count: Literal[5, 8, 12]
    age_bracket: AgeBracket
    locale: Locale
    provider: ProviderId | None = None
    image: ImagePayload | None = None

    @field_validator("topic")
    @classmethod
    def clean_topic(cls, value: str) -> str:
        cleaned = _CONTROL_CHARS.sub(" ", value).strip()
        if not cleaned:
            raise ValueError("topic must not be empty")
        return cleaned


class Question(BaseModel):
    """Strict check on what a model returned. Nothing is padded or substituted."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    question: str = Field(min_length=1, max_length=500)
    options: list[str] = Field(min_length=4, max_length=4)
    correctIndex: int = Field(ge=0, le=3, strict=True)
    hint: str = Field(min_length=1, max_length=500)
    explanation: str = Field(min_length=1, max_length=1000)

    @field_validator("options")
    @classmethod
    def distinct_options(cls, options: list[str]) -> list[str]:
        if any(not o or len(o) > 200 for o in options):
            raise ValueError("each option must be 1-200 characters")
        if len({o.casefold() for o in options}) != 4:
            raise ValueError("options must be distinct")
        return options


class AuthStatus(BaseModel):
    auth_required: bool
    email: str | None


class QuizResponse(BaseModel):
    questions: list[Question]
    source: Literal["gemini", "claude", "offline"]
