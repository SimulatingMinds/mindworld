"""Pydantic v2 schemas for free-will decisions, THOUGHT->ACTION->OUTCOME traces, and 3D world timelines."""

from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field


CognitiveTier = Literal["routine", "deliberate", "deep"]
RegionId = Literal[
    "central_basin",
    "golden_plains",
    "ore_highlands",
    "western_timberlands",
    "harbor_delta",
    "alpine_peaks",
]
BuildingKind = Literal[
    "bridge",
    "house",
    "town_hall",
    "market",
    "farmstead",
    "workshop",
    "dock",
    "watchtower",
    "signpost",
]
ResourceName = Literal["food", "wood", "stone", "ore", "wheat"]
ToolName = Literal[
    "explore_move",
    "gather",
    "build_structure",
    "speak",
    "propose_institution",
    "vote_institution",
    "trade_offer",
    "take_or_dispute",
    "rest",
]


class FreeWillDecision(BaseModel):
    """Strict structured output from a free-will agent (zero forced roles)."""

    thought: str = Field(
        default="",
        description="Private 1-2 sentence internal reasoning explaining WHY you chose this action (max 220 chars).",
    )
    tool: ToolName = Field(default="gather")
    target_region: RegionId = Field(default="central_basin")
    resource: ResourceName | None = Field(default=None)
    building_kind: BuildingKind | None = Field(default=None)
    building_name: str = Field(default="")
    sign_text: str = Field(default="")
    target_agent_id: str | None = Field(default=None)
    audience: Literal["nearby", "plaza", "private"] = Field(default="nearby")
    message: str = Field(default="")
    institution_title: str = Field(default="")
    institution_rules: str = Field(default="")
    give_resource: ResourceName | None = Field(default=None)
    give_amount: int = Field(default=1, ge=1, le=10)
    want_resource: ResourceName | None = Field(default=None)
    want_amount: int = Field(default=1, ge=1, le=10)
    vote: Literal["yes", "no"] | None = Field(default=None)


class TokenUsage(BaseModel):
    prompt: int = 0
    cached: int = 0
    completion: int = 0


class CausalTrace(BaseModel):
    """Single auditable THOUGHT -> ACTION -> OUTCOME record written to traces.jsonl."""

    trace_id: str
    day: int
    phase: Literal["morning", "afternoon", "evening"]
    agent_id: str
    agent_name: str
    model: str
    cognitive_tier: CognitiveTier
    region: RegionId
    position: tuple[float, float]
    perceived: str
    thought: str
    action: dict[str, Any]
    outcome: str
    drama_score: float = 1.0
    tokens: TokenUsage = Field(default_factory=TokenUsage)
    cost_usd: float = 0.0


class InstitutionRecord(BaseModel):
    id: str
    title: str
    rules: str
    proposer_id: str
    proposer_name: str
    region: RegionId
    proposed_day: int
    status: Literal["voting", "enacted", "rejected"] = "voting"
    votes_yes: list[str] = Field(default_factory=list)
    votes_no: list[str] = Field(default_factory=list)


class StructureRecord(BaseModel):
    id: str
    kind: BuildingKind
    x: float
    z: float
    rotation: float
    region: RegionId
    name: str
    builtBy: str
    builtDay: int
    spanLength: float | None = None
    signText: str | None = None
    roofColor: str | None = None


class RoadRecord(BaseModel):
    id: str
    from_pos: tuple[float, float]
    to_pos: tuple[float, float]
    surface: Literal["dirt", "cobble"] = "dirt"
    waypoints: list[tuple[float, float]]


class AgentRecord(BaseModel):
    id: str
    name: str
    personality: str
    outfitColor: str
    accentColor: str
    hairColor: str
    alive: bool = True
    region: RegionId = "central_basin"
    x: float = 0.0
    z: float = 0.0
    food: int = 6
    wood: int = 2
    stone: int = 0
    ore: int = 0
    wheat: int = 0
    starve_streak: int = 0
    reputation: float = 0.0
    discovered_regions: list[RegionId] = Field(default_factory=lambda: ["central_basin"])
    last_tool: str = "rest"
    last_thought: str = ""
    last_message: str = ""


class DaySnapshot(BaseModel):
    day: int
    shock_event: Literal["none", "drought", "storm"] = "none"
    alive_count: int
    cumulative_spend_usd: float
    day_spend_usd: float
    structures: list[StructureRecord]
    roads: list[RoadRecord]
    institutions: list[InstitutionRecord]
    agents: list[AgentRecord]
    top_trace_ids: list[str] = Field(default_factory=list)


class WorldTimeline(BaseModel):
    run_id: str
    mode: Literal["mock", "openai"]
    preset: str
    seed: int
    total_days_planned: int
    days_completed: int
    total_spend_usd: float
    max_budget_usd: float
    stopped_by_budget: bool = False
    router_models: dict[str, str]
    days: list[DaySnapshot]
