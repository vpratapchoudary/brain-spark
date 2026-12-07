"""Settings, validated at boot so a misconfigured deploy fails fast."""

import os
from functools import lru_cache
from pathlib import Path
from typing import Literal
from urllib.parse import urlsplit

from pydantic import SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

ProviderId = Literal["gemini", "claude"]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        # Without hide_input_in_errors, a config error would print secrets into the log.
        env_file=".env",
        extra="ignore",
        hide_input_in_errors=True,
    )

    ai_provider: ProviderId = "gemini"
    ai_providers_enabled: str = "gemini,claude"
    gemini_api_key: SecretStr = SecretStr("")
    gemini_model: str = "gemini-3.8-flash"
    anthropic_api_key: SecretStr = SecretStr("")
    claude_model: str = "claude-sonnet-5-5"
    rate_limit_per_minute: int = 10
    daily_request_budget: int = 500
    max_image_bytes: int = 2_000_000
    upstream_timeout_seconds: float = 45.0
    trust_proxy_headers: bool = False
    static_dir: Path = Path(__file__).resolve().parent.parent / "web" / "dist"

    # Sign-in. Leave all empty to run without it (local use only).
    google_client_id: str = ""
    google_client_secret: SecretStr = SecretStr("")
    allowed_emails: str = ""
    session_secret: SecretStr = SecretStr("")
    public_url: str = ""
    require_auth: bool = False  # the Docker image turns this on

    @property
    def allowed_email_set(self) -> frozenset[str]:
        return frozenset(e.strip().lower() for e in self.allowed_emails.split(",") if e.strip())

    @property
    def auth_enabled(self) -> bool:
        return bool(self.google_client_id)

    @property
    def base_url(self) -> str:
        # Render sets RENDER_EXTERNAL_URL itself.
        url = self.public_url or os.environ.get("RENDER_EXTERNAL_URL") or "http://localhost:8080"
        return url.rstrip("/")

    @property
    def redirect_uri(self) -> str:
        return f"{self.base_url}/api/auth/callback"

    @model_validator(mode="after")
    def check_auth(self) -> "Settings":
        required = {
            "GOOGLE_CLIENT_ID": self.google_client_id,
            "GOOGLE_CLIENT_SECRET": self.google_client_secret.get_secret_value(),
            "ALLOWED_EMAILS": ",".join(self.allowed_email_set),
            "SESSION_SECRET": self.session_secret.get_secret_value(),
        }
        if not self.require_auth and not any(required.values()):
            return self
        missing = [name for name, value in required.items() if not value]
        if missing:
            raise ValueError(f"Sign-in is not fully configured; set: {', '.join(missing)}")
        if len(required["SESSION_SECRET"]) < 32:
            raise ValueError("SESSION_SECRET must be at least 32 characters")
        url = urlsplit(self.base_url)
        if url.scheme != "https" and url.hostname not in ("localhost", "127.0.0.1"):
            raise ValueError("PUBLIC_URL must use https")
        return self

    def api_key(self, provider: ProviderId) -> str:
        key = self.gemini_api_key if provider == "gemini" else self.anthropic_api_key
        return key.get_secret_value().strip()

    @property
    def enabled_providers(self) -> list[ProviderId]:
        """Allowlisted providers that actually have a key, default provider first."""
        names = [n.strip() for n in self.ai_providers_enabled.split(",") if n.strip()]
        ordered: list[ProviderId] = []
        candidates: list[ProviderId] = [self.ai_provider, "gemini", "claude"]
        for name in candidates:
            if name in names and name not in ordered and self.api_key(name):
                ordered.append(name)
        return ordered

    @model_validator(mode="after")
    def check_providers(self) -> "Settings":
        names = [n.strip() for n in self.ai_providers_enabled.split(",") if n.strip()]
        unknown = set(names) - {"gemini", "claude"}
        if unknown:
            raise ValueError(f"Unknown provider(s) in AI_PROVIDERS_ENABLED: {sorted(unknown)}")
        if self.ai_provider not in names:
            raise ValueError("AI_PROVIDER must be listed in AI_PROVIDERS_ENABLED")
        # No keys at all is allowed (offline question bank). Keys without the
        # default provider's key is almost certainly a mistake.
        any_key = any(self.api_key(p) for p in ("gemini", "claude"))
        if any_key and not self.api_key(self.ai_provider):
            raise ValueError(f"The default provider '{self.ai_provider}' has no API key")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
