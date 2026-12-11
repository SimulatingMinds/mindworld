"""Hard USD budget circuit breaker and late-2026 GPT-6.2 per-model token cost accounting."""

from __future__ import annotations

import threading
from dataclasses import dataclass, field


class BudgetExceededError(RuntimeError):
    """Raised BEFORE any API batch dispatch if actual or projected spend would exceed max_usd."""


# Per 1,000,000 tokens in USD (Dec 2026 OpenAI standard rates)
MODEL_PRICING_PER_1M: dict[str, dict[str, float]] = {
    "gpt-6-luna": {"input": 0.10, "cached_input": 0.01, "output": 0.50},
    "gpt-6.1-terra": {"input": 1.00, "cached_input": 0.05, "output": 5.00},
    "gpt-6.2-sol": {"input": 2.00, "cached_input": 0.10, "output": 10.00},
    "gpt-6.2-astra": {"input": 8.00, "cached_input": 0.40, "output": 40.00},
    "gpt-6.3-astra": {"input": 8.00, "cached_input": 0.40, "output": 40.00},
    # Multi-generation benchmark suite models
    "gpt-5.5": {"input": 2.50, "cached_input": 0.25, "output": 10.00},
    "gpt-5.4": {"input": 2.50, "cached_input": 0.25, "output": 10.00},
    "gpt-5.4-mini": {"input": 0.30, "cached_input": 0.03, "output": 2.40},
    "gpt-5.4-nano": {"input": 0.06, "cached_input": 0.006, "output": 0.48},
    "o3": {"input": 2.00, "cached_input": 0.50, "output": 8.00},
    "gpt-5-nano": {"input": 0.05, "cached_input": 0.005, "output": 0.40},
    "gpt-5-mini": {"input": 0.25, "cached_input": 0.025, "output": 2.00},
    "gpt-4.1": {"input": 2.00, "cached_input": 0.50, "output": 8.00},
    "gpt-4.1-mini": {"input": 0.40, "cached_input": 0.10, "output": 1.60},
    "gpt-4o-mini": {"input": 0.15, "cached_input": 0.075, "output": 0.60},
}


@dataclass
class ModelCostStats:
    calls: int = 0
    prompt_tokens: int = 0
    cached_tokens: int = 0
    completion_tokens: int = 0
    usd: float = 0.0


@dataclass
class BudgetGuard:
    max_usd: float
    flex_discount: bool = False
    spent_usd: float = 0.0
    by_model: dict[str, ModelCostStats] = field(default_factory=dict)
    _lock: threading.Lock = field(default_factory=threading.Lock, repr=False)

    def estimate_call_usd(
        self,
        model: str,
        prompt_tokens: int,
        cached_tokens: int,
        completion_tokens: int,
        is_flex: bool | None = None,
    ) -> float:
        rates = MODEL_PRICING_PER_1M.get(
            model,
            {"input": 2.00, "cached_input": 0.10, "output": 10.00},
        )
        uncached = max(0, prompt_tokens - cached_tokens)
        cost = (
            uncached * rates["input"]
            + cached_tokens * rates["cached_input"]
            + completion_tokens * rates["output"]
        ) / 1_000_000.0
        apply_flex = self.flex_discount if is_flex is None else is_flex
        if apply_flex:
            cost *= 0.5
        return cost

    def check_before_batch(self, projected_batch_usd: float = 0.0) -> None:
        with self._lock:
            if self.max_usd <= 0.0:
                return
            if self.spent_usd >= self.max_usd or (
                projected_batch_usd > 0.0
                and self.spent_usd + projected_batch_usd > self.max_usd
            ):
                raise BudgetExceededError(
                    f"Hard USD cap triggered: spent=${self.spent_usd:.4f}, "
                    f"projected_batch=${projected_batch_usd:.4f}, cap=${self.max_usd:.4f}"
                )

    def record_usage(
        self,
        model: str,
        prompt_tokens: int,
        cached_tokens: int,
        completion_tokens: int,
        is_flex: bool | None = None,
    ) -> float:
        cost = self.estimate_call_usd(
            model=model,
            prompt_tokens=prompt_tokens,
            cached_tokens=cached_tokens,
            completion_tokens=completion_tokens,
            is_flex=is_flex,
        )
        with self._lock:
            self.spent_usd += cost
            s = self.by_model.setdefault(model, ModelCostStats())
            s.calls += 1
            s.prompt_tokens += prompt_tokens
            s.cached_tokens += cached_tokens
            s.completion_tokens += completion_tokens
            s.usd += cost
        return cost

    def to_dict(self) -> dict:
        with self._lock:
            return {
                "max_usd": round(self.max_usd, 6),
                "flex_discount": self.flex_discount,
                "spent_usd": round(self.spent_usd, 6),
                "by_model": {
                    m: {
                        "calls": s.calls,
                        "prompt_tokens": s.prompt_tokens,
                        "cached_tokens": s.cached_tokens,
                        "completion_tokens": s.completion_tokens,
                        "usd": round(s.usd, 6),
                    }
                    for m, s in self.by_model.items()
                },
            }

    @classmethod
    def from_dict(cls, data: dict, override_max_usd: float | None = None) -> "BudgetGuard":
        cap = override_max_usd if override_max_usd is not None else float(data.get("max_usd", 0.0))
        guard = cls(
            max_usd=cap,
            flex_discount=bool(data.get("flex_discount", False)),
            spent_usd=float(data.get("spent_usd", 0.0)),
        )
        for m, s in data.get("by_model", {}).items():
            guard.by_model[m] = ModelCostStats(
                calls=int(s.get("calls", 0)),
                prompt_tokens=int(s.get("prompt_tokens", 0)),
                cached_tokens=int(s.get("cached_tokens", 0)),
                completion_tokens=int(s.get("completion_tokens", 0)),
                usd=float(s.get("usd", 0.0)),
            )
        return guard
