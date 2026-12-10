"""Async runner with atomic per-day checkpoints, traces.jsonl append log, and world_timeline.json."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Literal

from mindworld_sim.brain import CognitiveBrain, MockCognitiveBrain, OpenAICognitiveBrain
from mindworld_sim.budget import BudgetExceededError, BudgetGuard
from mindworld_sim.models import DaySnapshot, WorldTimeline
from mindworld_sim.router import CognitiveRouter, RouterModels, resolve_router_models
from mindworld_sim.world import PRESETS, MindWorldState


def _atomic_write_json(path: Path, payload: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    tmp.replace(path)


async def run_mindworld(
    run_id: str,
    mode: Literal["mock", "openai"] = "mock",
    preset_name: str = "mock",
    max_usd: float | None = None,
    seed: int = 42,
    runs_dir: Path | None = None,
    resume: bool = False,
    concurrency: int = 10,
    flex_discount: bool = False,
    model_override: str | None = None,
    service_tier: str | None = None,
) -> Path:
    if preset_name not in PRESETS:
        raise ValueError(f"Unknown preset '{preset_name}'. Choose from: {list(PRESETS)}")

    preset = PRESETS[preset_name]
    budget_cap = preset.default_max_usd if max_usd is None else max_usd
    router_models = (
        RouterModels(routine=model_override, deliberate=model_override, deep=model_override)
        if model_override
        else resolve_router_models()
    )
    router = CognitiveRouter(router_models)

    base_runs = runs_dir or (Path(__file__).resolve().parent.parent / "runs")
    run_dir = base_runs / run_id
    run_dir.mkdir(parents=True, exist_ok=True)

    timeline_path = run_dir / "world_timeline.json"
    traces_path = run_dir / "traces.jsonl"
    checkpoint_path = run_dir / "checkpoint.json"

    world = MindWorldState(preset=preset, seed=seed)
    budget = BudgetGuard(max_usd=budget_cap, flex_discount=flex_discount)
    days_recorded: list[DaySnapshot] = []
    start_day = 1

    if resume and checkpoint_path.exists() and timeline_path.exists():
        ckpt = json.loads(checkpoint_path.read_text(encoding="utf-8"))
        existing = WorldTimeline.model_validate_json(timeline_path.read_text(encoding="utf-8"))
        world.load_checkpoint(ckpt["world"])
        budget = BudgetGuard.from_dict(ckpt["budget"], override_max_usd=budget_cap)
        days_recorded = list(existing.days)
        start_day = world.day + 1
        print(f"[resume] Loaded '{run_id}' at Day {world.day} (spent ${budget.spent_usd:.4f})")
    elif traces_path.exists():
        traces_path.unlink()

    brain: CognitiveBrain = (
        MockCognitiveBrain(seed=seed, router=router)
        if mode == "mock"
        else OpenAICognitiveBrain(
            budget=budget,
            router=router,
            concurrency=concurrency,
            service_tier=service_tier,
        )
    )

    stopped_by_budget = False

    for day in range(start_day, preset.num_days + 1):
        alive = world.alive_agents()
        if not alive:
            print(f"[sim] All agents perished by Day {day - 1}. Stopping.")
            break

        phase = "evening" if day % 5 == 0 else "afternoon"
        requests: list[tuple[str, str, dict]] = []
        perceived_map: dict[str, str] = {}
        for ag in alive:
            ctx, perceived = world.build_agent_context(ag, day=day, phase=phase)
            requests.append((ag.id, ag.personality, ctx))
            perceived_map[ag.id] = perceived

        try:
            decisions, day_spend = await brain.decide_batch(requests)
        except BudgetExceededError as exc:
            print(f"[budget] {exc}")
            stopped_by_budget = True
            break

        snap, day_traces = world.resolve_day(
            day=day,
            phase=phase,
            routed_decisions=decisions,
            perceived_by_agent=perceived_map,
            day_spend_usd=day_spend,
            cumulative_spend_usd=budget.spent_usd,
        )
        days_recorded.append(snap)

        # Append THOUGHT -> ACTION -> OUTCOME traces to traces.jsonl
        with traces_path.open("a", encoding="utf-8") as fh:
            for tr in day_traces:
                fh.write(tr.model_dump_json() + "\n")

        timeline = WorldTimeline(
            run_id=run_id,
            mode=mode,
            preset=preset_name,
            seed=seed,
            total_days_planned=preset.num_days,
            days_completed=len(days_recorded),
            total_spend_usd=round(budget.spent_usd, 6),
            max_budget_usd=round(budget.max_usd, 6),
            stopped_by_budget=stopped_by_budget,
            router_models=router_models.as_dict(),
            days=days_recorded,
        )
        _atomic_write_json(timeline_path, timeline.model_dump())
        _atomic_write_json(
            checkpoint_path,
            {"world": world.to_checkpoint(), "budget": budget.to_dict()},
        )

        print(
            f"Day {day:2d}/{preset.num_days} | Alive: {snap.alive_count:2d}/{preset.num_agents} "
            f"| Structs: {len(snap.structures):2d} | Roads: {len(snap.roads):2d} "
            f"| Laws: {len(snap.institutions):2d} | Shock: {snap.shock_event:7s} "
            f"| Spend: ${budget.spent_usd:.4f}"
        )

    if stopped_by_budget and days_recorded:
        timeline = WorldTimeline(
            run_id=run_id,
            mode=mode,
            preset=preset_name,
            seed=seed,
            total_days_planned=preset.num_days,
            days_completed=len(days_recorded),
            total_spend_usd=round(budget.spent_usd, 6),
            max_budget_usd=round(budget.max_usd, 6),
            stopped_by_budget=True,
            router_models=router_models.as_dict(),
            days=days_recorded,
        )
        _atomic_write_json(timeline_path, timeline.model_dump())

    return run_dir
