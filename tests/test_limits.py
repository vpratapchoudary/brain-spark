from datetime import date

from app.limits import DailyBudget, RateLimiter


def test_rate_limit_refills() -> None:
    now = [0.0]
    limiter = RateLimiter(2, clock=lambda: now[0])
    assert [limiter.allow("a") for _ in range(3)] == [True, True, False]
    assert limiter.allow("b")
    now[0] = 30.0
    assert limiter.allow("a")
    assert not limiter.allow("a")


def test_budget_resets_daily() -> None:
    today = [date(2026, 1, 1)]
    budget = DailyBudget(1, today=lambda: today[0])
    assert budget.take()
    assert not budget.take()
    today[0] = date(2026, 1, 2)
    assert budget.take()
