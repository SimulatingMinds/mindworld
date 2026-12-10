"""Unit and integration tests for MindWorld Free-Will GPT-6.2 Cognitive Engine."""

from __future__ import annotations

import asyncio
import json
import random
from pathlib import Path

import pytest

from mindworld_sim.analyze import analyze_mindworld_run, compute_gini
from mindworld_sim.budget import BudgetExceededError, BudgetGuard
from mindworld_sim.engine import run_mindworld
from mindworld_sim.geography import find_build_plot, river_center_x, valley_height
from mindworld_sim.router import CognitiveRouter, RouterModels
from mindworld_sim.world import PRESETS, MindWorldState


def test_geography_matches_continent_invariants() -> None:
    # River channel at central ford (z = 10) must be submerged water (< 0)
    cx = river_center_x(10.0)
    assert valley_height(cx, 10.0) < -0.5

    # Northern alpine peaks must tower high above sea level
    assert valley_height(-6.0, -95.0) > 8.0

    # Land build plots must snap to dry land; bridge must snap to river center
    rng = random.Random(7)
    bx, bz, _, span = find_build_plot("central_basin", "bridge", [], rng)
    assert abs(bx - river_center_x(bz)) < 0.1
    assert span is not None and span > 12.0

    hx, hz, _, hspan = find_build_plot("golden_plains", "house", [(bx, bz)], rng)
    assert hspan is None
    assert valley_height(hx, hz) >= 0.75


def test_budget_guard_gpt62_pricing_and_hard_cap() -> None:
    guard = BudgetGuard(max_usd=0.05)
    # 10k prompt (5k cached), 1k output on gpt-6.2-sol:
    # uncached 5k * $2/1M = $0.01, cached 5k * $0.10/1M = $0.0005, out 1k * $10/1M = $0.01 => $0.0205
    cost = guard.record_usage("gpt-6.2-sol", prompt_tokens=10_000, cached_tokens=5_000, completion_tokens=1_000)
    assert cost == pytest.approx(0.0205, abs=1e-6)
    assert guard.spent_usd == pytest.approx(0.0205, abs=1e-6)

    # Projected next batch pushing over $0.05 must raise BEFORE dispatch
    with pytest.raises(BudgetExceededError):
        guard.check_before_batch(projected_batch_usd=0.035)


def test_cognitive_router_tier_selection() -> None:
    router = CognitiveRouter(
        RouterModels(routine="gpt-6-luna", deliberate="gpt-6.2-sol", deep="gpt-6.2-astra")
    )
    # Calm solo gathering -> routine (luna)
    tier, model = router.select(
        {"day": 2, "phase": "afternoon", "shock_event": "none", "pending_institutions": [], "nearby_agents": [], "recent_messages": [], "self": {"food": 5, "wood": 1, "stone": 0}}
    )
    assert (tier, model) == ("routine", "gpt-6-luna")

    # Social interaction -> deliberate (sol)
    tier, model = router.select(
        {"day": 3, "phase": "afternoon", "shock_event": "none", "pending_institutions": [], "nearby_agents": [{"id": "a"}, {"id": "b"}], "recent_messages": [], "self": {"food": 5, "wood": 1, "stone": 0}}
    )
    assert (tier, model) == ("deliberate", "gpt-6.2-sol")

    # Pending institution vote or drought shock -> deep (astra)
    tier, model = router.select(
        {"day": 6, "phase": "afternoon", "shock_event": "drought", "pending_institutions": [], "nearby_agents": [], "recent_messages": [], "self": {"food": 5, "wood": 1, "stone": 0}}
    )
    assert (tier, model) == ("deep", "gpt-6.2-astra")


def test_end_to_end_free_will_mock_run_and_causal_traces(tmp_path: Path) -> None:
    run_dir = asyncio.run(
        run_mindworld(
            run_id="test_freewill",
            mode="mock",
            preset_name="mock",
            max_usd=0.0,
            seed=42,
            runs_dir=tmp_path,
        )
    )
    traces_path = run_dir / "traces.jsonl"
    timeline_path = run_dir / "world_timeline.json"
    assert traces_path.exists()
    assert timeline_path.exists()

    # Validate THOUGHT -> ACTION -> OUTCOME structure on every trace line
    lines = [json.loads(l) for l in traces_path.read_text(encoding="utf-8").splitlines() if l.strip()]
    assert len(lines) >= 200
    for tr in lines[:25]:
        assert tr["perceived"]
        assert tr["thought"]
        assert "tool" in tr["action"]
        assert tr["outcome"]
        assert tr["cognitive_tier"] in ("routine", "deliberate", "deep")

    metrics_path, dives_path = analyze_mindworld_run(run_dir)
    metrics = json.loads(metrics_path.read_text(encoding="utf-8"))
    dives = json.loads(dives_path.read_text(encoding="utf-8"))

    assert metrics["days_completed"] == 25
    assert metrics["total_structures"] >= 5
    assert len(metrics["regions_discovered"]) >= 4
    assert len(metrics["division_of_labor"]) == 20
    assert len(dives["mind_dives"]) >= 8
    assert compute_gini([10.0, 10.0, 10.0]) == 0.0


def test_scarcity_preset_farm_cap_and_storm_shock() -> None:
    from mindworld_sim.models import FreeWillDecision, TokenUsage

    world = MindWorldState(preset=PRESETS["scarcity"], seed=7)
    assert world.active_shock(15) == "drought"
    assert world.active_shock(31) == "storm"
    assert world.active_shock(5) == "none"

    # Give 6 agents enough resources to try building 6 farmsteads in central_basin
    agents = list(world.agents.values())[:6]
    routed = {}
    perceived = {}
    for ag in agents:
        ag.wood = 10
        ag.food = 10
        dec = FreeWillDecision(
            thought="Claiming fertile land!",
            tool="build_structure",
            target_region="central_basin",
            building_kind="farmstead",
            building_name=f"{ag.name} Farm",
        )
        routed[ag.id] = (dec, "deliberate", "gpt-6.2-sol", TokenUsage(), 0.0)
        perceived[ag.id] = "test"

    snap, _ = world.resolve_day(1, "afternoon", routed, perceived, 0.0, 0.0)
    farms = [s for s in snap.structures if s.kind == "farmstead"]
    assert len(farms) == 4  # Strictly capped at max_farmsteads == 4!

    # Verify unsheltered storm doubles nightly food cost to 2
    lone = agents[0]
    lone.food = 5
    lone.wheat = 0
    lone.region = "ore_highlands"  # No house or town_hall here
    routed_storm = {
        lone.id: (
            FreeWillDecision(thought="Waiting out storm", tool="rest", target_region="ore_highlands"),
            "routine",
            "gpt-6-luna",
            TokenUsage(),
            0.0,
        )
    }
    world.resolve_day(31, "afternoon", routed_storm, {lone.id: "storm"}, 0.0, 0.0)
    assert lone.food == 3  # 5 - 2 = 3 unsheltered storm consumption!


def test_bench_a_preset_and_six_axis_scorer(tmp_path: Path) -> None:
    from mindworld_sim.bench import score_benchmark_run

    run_dir = asyncio.run(
        run_mindworld(
            run_id="bench_a_mock_s42",
            mode="mock",
            preset_name="bench_a",
            max_usd=0.0,
            seed=42,
            runs_dir=tmp_path,
            model_override="gpt-6-luna",
        )
    )
    sc = score_benchmark_run(run_dir)
    assert sc["model"] == "gpt-6-luna"
    assert sc["initial_agents"] == 16
    assert 0.0 <= sc["scores"]["composite_ciq"] <= 100.0
    assert 0.0 <= sc["scores"]["survival"] <= 100.0
    assert 0.0 <= sc["scores"]["governance"] <= 100.0
    assert 0.0 <= sc["scores"]["economic"] <= 100.0
    assert 0.0 <= sc["scores"]["equity"] <= 100.0
    assert 0.0 <= sc["scores"]["exploration"] <= 100.0
