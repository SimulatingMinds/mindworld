"""Emergent Civilization Telemetry & Mind-Dive Moment Extractor."""

from __future__ import annotations

import json
import math
from collections import Counter, defaultdict
from pathlib import Path

from mindworld_sim.models import AgentRecord, CausalTrace, WorldTimeline


def compute_gini(values: list[float]) -> float:
    clean = sorted(max(0.0, float(v)) for v in values)
    n = len(clean)
    if n == 0:
        return 0.0
    total = sum(clean)
    if total <= 0.0:
        return 0.0
    weighted = sum((i + 1) * v for i, v in enumerate(clean))
    return round((2.0 * weighted) / (n * total) - (n + 1.0) / n, 4)


def shannon_entropy(counts: dict[str, int]) -> float:
    total = sum(counts.values())
    if total == 0:
        return 0.0
    ent = 0.0
    for c in counts.values():
        if c > 0:
            p = c / total
            ent -= p * math.log2(p)
    return round(ent, 3)


def _agent_wealth(a: AgentRecord) -> float:
    return (a.food + a.wheat) * 1.5 + a.wood * 1.2 + a.stone * 1.8 + a.ore * 4.5


def analyze_mindworld_run(run_dir: Path) -> tuple[Path, Path]:
    timeline = WorldTimeline.model_validate_json(
        (run_dir / "world_timeline.json").read_text(encoding="utf-8")
    )
    traces: list[CausalTrace] = []
    with (run_dir / "traces.jsonl").open("r", encoding="utf-8") as fh:
        for line in fh:
            line = line.strip()
            if line:
                traces.append(CausalTrace.model_validate_json(line))

    # 1. Cognitive router call & spend distribution
    router_breakdown: dict[str, dict] = defaultdict(lambda: {"calls": 0, "usd": 0.0})
    tool_counts_by_agent: dict[str, Counter[str]] = defaultdict(Counter)
    social_degree: Counter[str] = Counter()
    region_discovery_day: dict[str, int] = {"central_basin": 1}

    for tr in traces:
        rb = router_breakdown[f"{tr.cognitive_tier}:{tr.model}"]
        rb["calls"] += 1
        rb["usd"] = round(rb["usd"] + tr.cost_usd, 6)

        tool = str(tr.action.get("tool", "rest"))
        tool_counts_by_agent[tr.agent_name][tool] += 1
        if tool in ("speak", "trade_offer", "propose_institution"):
            social_degree[tr.agent_name] += 1
        if tr.region not in region_discovery_day:
            region_discovery_day[tr.region] = tr.day

    # 2. Emergent Division of Labor (top action & specialization entropy per agent)
    division_of_labor: list[dict] = []
    for name, counts in sorted(tool_counts_by_agent.items()):
        top_tool, top_n = counts.most_common(1)[0]
        total_n = sum(counts.values())
        division_of_labor.append(
            {
                "agent": name,
                "dominant_behavior": top_tool,
                "dominant_share": round(top_n / max(1, total_n), 3),
                "entropy_bits": shannon_entropy(dict(counts)),
                "actions": dict(counts),
            }
        )

    # 3. Daily trajectory (alive, structures, roads, Gini inequality, spend)
    daily_series: list[dict] = []
    for ds in timeline.days:
        alive = [a for a in ds.agents if a.alive]
        daily_series.append(
            {
                "day": ds.day,
                "alive": ds.alive_count,
                "structures": len(ds.structures),
                "roads": len(ds.roads),
                "institutions": len(ds.institutions),
                "gini": compute_gini([_agent_wealth(a) for a in alive]),
                "shock_event": ds.shock_event,
                "cumulative_spend_usd": ds.cumulative_spend_usd,
            }
        )

    final_day = timeline.days[-1] if timeline.days else None
    metrics = {
        "run_id": timeline.run_id,
        "mode": timeline.mode,
        "preset": timeline.preset,
        "days_completed": timeline.days_completed,
        "total_traces": len(traces),
        "total_spend_usd": timeline.total_spend_usd,
        "final_alive": final_day.alive_count if final_day else 0,
        "total_structures": len(final_day.structures) if final_day else 0,
        "total_roads": len(final_day.roads) if final_day else 0,
        "institutions_proposed": len(final_day.institutions) if final_day else 0,
        "institutions_enacted": (
            sum(1 for i in final_day.institutions if i.status == "enacted") if final_day else 0
        ),
        "regions_discovered": region_discovery_day,
        "final_gini": daily_series[-1]["gini"] if daily_series else 0.0,
        "top_influencers": [
            {"agent": name, "social_actions": score}
            for name, score in social_degree.most_common(6)
        ],
        "router_breakdown": dict(router_breakdown),
        "division_of_labor": division_of_labor,
        "daily": daily_series,
    }

    # 4. Extract Top 12 "Mind Dive" Moments prioritizing narrative diversity
    # (conflicts/thefts, rejected & enacted laws, proposals, landmarks, shock speeches, discoveries)
    ranked = sorted(traces, key=lambda t: (-t.drama_score, t.day))
    mind_dives: list[dict] = []
    seen_ids: set[str] = set()
    tool_cap: dict[str, int] = {
        "take_or_dispute": 4,
        "propose_institution": 3,
        "vote_institution": 3,
        "build_structure": 3,
        "explore_move": 2,
        "speak": 2,
        "trade_offer": 2,
    }
    tool_used: Counter[str] = Counter()
    seen_day_tool: set[tuple[int, str]] = set()

    def _add_dive(tr: CausalTrace) -> None:
        seen_ids.add(tr.trace_id)
        tool = str(tr.action.get("tool", "rest"))
        tool_used[tool] += 1
        seen_day_tool.add((tr.day, tool))
        mind_dives.append(
            {
                "index": len(mind_dives),
                "trace_id": tr.trace_id,
                "day": tr.day,
                "phase": tr.phase,
                "agent_id": tr.agent_id,
                "agent_name": tr.agent_name,
                "model": tr.model,
                "cognitive_tier": tr.cognitive_tier,
                "region": tr.region,
                "position": list(tr.position),
                "drama_score": tr.drama_score,
                "perceived": tr.perceived,
                "thought": tr.thought,
                "action": tr.action,
                "outcome": tr.outcome,
            }
        )

    # Pass 1: Respect per-tool caps so conflicts, laws, builds, and discoveries all surface
    for tr in ranked:
        if len(mind_dives) >= 12:
            break
        tool = str(tr.action.get("tool", "rest"))
        if (tr.day, tool) in seen_day_tool:
            continue
        if tool_used[tool] >= tool_cap.get(tool, 2):
            continue
        _add_dive(tr)

    # Pass 2: Fill remaining slots up to 12 if needed
    for tr in ranked:
        if len(mind_dives) >= 12:
            break
        if tr.trace_id in seen_ids:
            continue
        _add_dive(tr)

    metrics_path = run_dir / "metrics.json"
    dives_path = run_dir / "mind_dives.json"
    metrics_path.write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    dives_path.write_text(
        json.dumps({"run_id": timeline.run_id, "mind_dives": mind_dives}, indent=2),
        encoding="utf-8",
    )
    return metrics_path, dives_path
