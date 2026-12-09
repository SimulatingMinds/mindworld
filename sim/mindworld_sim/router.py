"""3-Tier GPT-6.2 Cognitive Router (gpt-6-luna / gpt-6.2-sol / gpt-6.2-astra)."""

from __future__ import annotations

import os
from dataclasses import dataclass

from mindworld_sim.models import CognitiveTier


@dataclass(frozen=True)
class RouterModels:
    routine: str
    deliberate: str
    deep: str

    def as_dict(self) -> dict[str, str]:
        return {
            "routine": self.routine,
            "deliberate": self.deliberate,
            "deep": self.deep,
        }


def resolve_router_models() -> RouterModels:
    return RouterModels(
        routine=os.getenv("MW_MODEL_ROUTINE", "gpt-6-luna"),
        deliberate=os.getenv("MW_MODEL_DELIBERATE", "gpt-6.2-sol"),
        deep=os.getenv("MW_MODEL_DEEP", "gpt-6.2-astra"),
    )


class CognitiveRouter:
    """
    Dynamically allocates compute across GPT-6.2 tiers so $35-$50 funds a rich
    20-agent multi-week civilization without wasting flagship Astra tokens on chores.
    """

    def __init__(self, models: RouterModels | None = None) -> None:
        self.models = models or resolve_router_models()

    def select(self, context: dict) -> tuple[CognitiveTier, str]:
        """Select (cognitive_tier, model_id) based on situation stakes."""
        shock = context.get("shock_event", "none")
        pending_votes = context.get("pending_institutions", [])
        self_state = context.get("self", {})
        nearby_agents = context.get("nearby_agents", [])
        heard_messages = context.get("recent_messages", [])
        day = int(context.get("day", 1))
        phase = context.get("phase", "morning")

        wood = int(self_state.get("wood", 0))
        stone = int(self_state.get("stone", 0))
        food = int(self_state.get("food", 0))

        # Tier 3 (Deep — gpt-6.2-astra): laws/institutions, peak crisis decisions, milestone reflections,
        # or founding major landmarks (bridge / town hall / dock)
        if pending_votes:
            return "deep", self.models.deep
        if shock != "none" and (food <= 5 or day % 2 == 0 or phase == "evening"):
            return "deep", self.models.deep
        if phase == "evening" and day % 10 == 0:
            return "deep", self.models.deep
        if wood >= 6 and stone >= 4 and day % 2 == 0:
            return "deep", self.models.deep

        # Tier 2 (Deliberate — gpt-6.2-sol): social days, building readiness, drought tension, or low food
        if shock != "none" or food <= 3 or wood >= 4:
            return "deliberate", self.models.deliberate
        if len(nearby_agents) >= 2 and (day == 1 or day % 3 == 0):
            return "deliberate", self.models.deliberate

        # Tier 1 (Routine — gpt-6-luna): calm gathering, exploration & routine navigation
        return "routine", self.models.routine
