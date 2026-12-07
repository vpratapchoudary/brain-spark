"""In-memory rate limit and daily budget. Per process: run a single worker."""

import time
from collections.abc import Callable
from datetime import UTC, date, datetime

MAX_TRACKED_CLIENTS = 10_000


class RateLimiter:
    """Token bucket per client."""

    def __init__(self, per_minute: int, clock: Callable[[], float] = time.monotonic) -> None:
        self.capacity = float(per_minute)
        self.rate = per_minute / 60.0
        self.clock = clock
        self.buckets: dict[str, tuple[float, float]] = {}

    def allow(self, key: str) -> bool:
        now = self.clock()
        if key not in self.buckets and len(self.buckets) >= MAX_TRACKED_CLIENTS:
            self.buckets.pop(next(iter(self.buckets)))
        tokens, last = self.buckets.get(key, (self.capacity, now))
        tokens = min(self.capacity, tokens + (now - last) * self.rate)
        if tokens < 1:
            self.buckets[key] = (tokens, now)
            return False
        self.buckets[key] = (tokens - 1, now)
        return True


class DailyBudget:
    """Global cap on generation requests per UTC day."""

    def __init__(self, limit: int, today: Callable[[], date] = lambda: datetime.now(UTC).date()):
        self.limit = limit
        self.today = today
        self.day = today()
        self.used = 0

    def take(self) -> bool:
        if self.today() != self.day:
            self.day, self.used = self.today(), 0
        if self.used >= self.limit:
            return False
        self.used += 1
        return True
