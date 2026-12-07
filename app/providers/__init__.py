from app.config import ProviderId, Settings
from app.providers.base import QuizProvider
from app.providers.claude import ClaudeProvider
from app.providers.gemini import GeminiProvider
from app.providers.router import ProviderRouter


def build_router(settings: Settings) -> ProviderRouter:
    providers: dict[ProviderId, QuizProvider] = {}
    timeout = settings.upstream_timeout_seconds
    for name in settings.enabled_providers:
        if name == "gemini":
            providers[name] = GeminiProvider(settings.api_key(name), settings.gemini_model, timeout)
        else:
            providers[name] = ClaudeProvider(settings.api_key(name), settings.claude_model, timeout)
    return ProviderRouter(providers, settings.enabled_providers, timeout)
