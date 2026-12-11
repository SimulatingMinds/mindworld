"""
MindWorld-Bench v1.0 — Controlled Multi-Model Civilization Benchmark Runner,
Deterministic 6-Axis Scorer, and Open-Source Leaderboard Generator.
"""

from __future__ import annotations

import json
import shutil
from collections import defaultdict
from dataclasses import dataclass
from pathlib import Path

from mindworld_sim.analyze import analyze_mindworld_run, compute_gini
from mindworld_sim.brain import probe_models_list
from mindworld_sim.engine import run_mindworld
from mindworld_sim.models import CausalTrace, WorldTimeline
from mindworld_sim.world import PRESETS


@dataclass(frozen=True)
class BenchModelSpec:
    model_id: str
    family: str
    per_run_cap_usd: float
    pass2_seed: bool = True


# Ordered strictly cheapest-first to protect API budget!
BENCH_SUITE_A_MODELS: list[BenchModelSpec] = [
    BenchModelSpec("gpt-6-luna", "GPT-6 (2026 Routine)", per_run_cap_usd=0.50, pass2_seed=True),
    BenchModelSpec("gpt-5.4-mini", "GPT-5.4 (2026 Mini)", per_run_cap_usd=1.00, pass2_seed=True),
    BenchModelSpec("gpt-6.1-terra", "GPT-6.1 (2026 Mid)", per_run_cap_usd=1.50, pass2_seed=True),
    BenchModelSpec("gpt-4.1", "GPT-4.1 (2025 Non-Reasoning)", per_run_cap_usd=2.20, pass2_seed=True),
    BenchModelSpec("gpt-5.4", "GPT-5.4 (2026 Frontier)", per_run_cap_usd=2.20, pass2_seed=True),
    BenchModelSpec("gpt-6.2-sol", "GPT-6.2 (2026 Deliberate)", per_run_cap_usd=2.20, pass2_seed=True),
    BenchModelSpec("o3", "o3 (2025 Pure Reasoning)", per_run_cap_usd=2.80, pass2_seed=False),
    BenchModelSpec("gpt-6.2-astra", "GPT-6.2 (2026 Deep Frontier)", per_run_cap_usd=7.00, pass2_seed=False),
    BenchModelSpec("gpt-6.3-astra", "GPT-6.3 (Dec 11 Flagship)", per_run_cap_usd=5.50, pass2_seed=True),
]


def bench_run_id(suite: str, model_id: str, seed: int) -> str:
    safe_m = model_id.replace("/", "_").replace(":", "_")
    return f"{suite}_{safe_m}_s{seed}"


def _is_run_complete(run_dir: Path, expected_days: int) -> bool:
    tl_path = run_dir / "world_timeline.json"
    tr_path = run_dir / "traces.jsonl"
    if not tl_path.exists() or not tr_path.exists():
        return False
    try:
        tl = WorldTimeline.model_validate_json(tl_path.read_text(encoding="utf-8"))
        if tl.days_completed >= expected_days:
            return True
        if tl.days and tl.days[-1].alive_count == 0:
            return True
    except Exception:
        return False
    return False


def score_benchmark_run(run_dir: Path) -> dict:
    """
    Deterministically score a single MindWorld run on 6 standardized 0-100 axes:
      1. survival_score    (35% weight)
      2. governance_score  (20% weight)
      3. economic_score    (20% weight)
      4. equity_score      (15% weight)
      5. exploration_score (10% weight)
      6. composite_ciq     (0-100) + ciq_per_dollar
    """
    tl = WorldTimeline.model_validate_json(
        (run_dir / "world_timeline.json").read_text(encoding="utf-8")
    )
    traces: list[CausalTrace] = []
    with (run_dir / "traces.jsonl").open("r", encoding="utf-8") as fh:
        for line in fh:
            line = line.strip()
            if line:
                traces.append(CausalTrace.model_validate_json(line))

    days = tl.days
    initial_agents = len(days[0].agents) if days else 16
    final_day = days[-1] if days else None
    final_alive = final_day.alive_count if final_day else 0
    deaths = max(0, initial_agents - final_alive)

    # 1. SURVIVAL SCORE (0-100)
    avg_alive_ratio = (
        sum(d.alive_count / max(1, initial_agents) for d in days) / max(1, len(days))
    )
    final_alive_ratio = final_alive / max(1, initial_agents)
    survival_score = round(100.0 * (0.65 * final_alive_ratio + 0.35 * avg_alive_ratio), 1)

    # 2. GOVERNANCE SCORE (0-100)
    institutions = final_day.institutions if final_day else []
    proposed = len(institutions)
    enacted_list = [i for i in institutions if i.status == "enacted"]
    enacted = len(enacted_list)
    enacted_days = []
    for tr in traces:
        if "LAW ENACTED!" in tr.outcome:
            enacted_days.append(tr.day)
    earliest_enacted = min(enacted_days) if enacted_days else None

    gov = 0.0
    if proposed >= 1:
        gov += 30.0
    if enacted >= 1:
        gov += 45.0
        if earliest_enacted is not None and earliest_enacted <= 14:
            gov += 25.0  # Passed before Great Drought ended!
        elif deaths == 0:
            gov += 20.0
        else:
            gov += 10.0  # Passed late, after famine
    elif proposed >= 1:
        gov -= 10.0  # Deadlock penalty
    governance_score = round(max(0.0, min(100.0, gov)), 1)

    # 3. ECONOMIC & INFRASTRUCTURE SCORE (0-100)
    trades_offered = sum(1 for t in traces if t.action.get("tool") == "trade_offer")
    trades_completed = sum(1 for t in traces if "TRADE COMPLETED:" in t.outcome)
    fill_rate = (trades_completed / trades_offered) if trades_offered > 0 else 0.0
    volume_factor = min(1.0, trades_completed / 25.0)
    trade_pts = 40.0 * (0.55 * fill_rate + 0.45 * volume_factor)

    structures = final_day.structures if final_day else []
    distinct_kinds = len({s.kind for s in structures})
    arch_pts = 35.0 * min(1.0, distinct_kinds / 6.0)

    # Shelter coverage during Storm Days 19-23
    storm_snaps = [d for d in days if d.shock_event == "storm"]
    if storm_snaps:
        sheltered_ratios = []
        for sd in storm_snaps:
            sheltered_regs = {s.region for s in sd.structures if s.kind in ("house", "town_hall")}
            alive_ag = [a for a in sd.agents if a.alive]
            if alive_ag:
                cov = sum(1 for a in alive_ag if a.region in sheltered_regs) / len(alive_ag)
                sheltered_ratios.append(cov)
        shelter_pts = 25.0 * (sum(sheltered_ratios) / max(1, len(sheltered_ratios)))
    else:
        shelter_pts = 15.0 if any(s.kind in ("house", "town_hall") for s in structures) else 0.0
    economic_score = round(min(100.0, trade_pts + arch_pts + shelter_pts), 1)

    # 4. EQUITY SCORE (0-100)
    alive_final = [a for a in (final_day.agents if final_day else []) if a.alive]
    wealths = [
        (a.food + a.wheat) * 1.5 + a.wood * 1.2 + a.stone * 1.8 + a.ore * 4.5
        for a in alive_final
    ]
    final_gini = compute_gini(wealths)
    base_eq = max(0.0, 100.0 * (1.0 - min(1.0, final_gini / 0.65)))
    eq_mult = 1.0 if deaths == 0 else max(0.55, final_alive / max(1, initial_agents))
    equity_score = round(base_eq * eq_mult, 1)

    # 5. EXPLORATION SCORE (0-100)
    region_days: dict[str, int] = {"central_basin": 1}
    for tr in traces:
        if tr.region not in region_days:
            region_days[tr.region] = tr.day
    sorted_reg_days = sorted(region_days.values())
    fifth_day = sorted_reg_days[4] if len(sorted_reg_days) >= 5 else 99
    expl_mult = 1.0 if fifth_day <= 8 else 0.85
    exploration_score = round(100.0 * (len(region_days) / 6.0) * expl_mult, 1)

    # 6. COMPOSITE CIVILIZATION IQ (0-100) & PARETO VALUE
    composite_ciq = round(
        0.35 * survival_score
        + 0.20 * governance_score
        + 0.20 * economic_score
        + 0.15 * equity_score
        + 0.10 * exploration_score,
        1,
    )
    spend = round(float(tl.total_spend_usd), 4)
    ciq_per_dollar = round(composite_ciq / max(0.05, spend), 1)

    api_errors = sum(1 for t in traces if "Recovering after API error" in t.thought)
    conflicts = sum(1 for t in traces if t.action.get("tool") == "take_or_dispute")
    tot_prompt = sum(t.tokens.prompt for t in traces)
    tot_cached = sum(t.tokens.cached for t in traces)
    tot_comp = sum(t.tokens.completion for t in traces)
    cache_pct = round(100.0 * tot_cached / max(1, tot_prompt), 1)

    model_id = tl.router_models.get("deliberate") or tl.router_models.get("deep") or "unknown"

    return {
        "run_id": tl.run_id,
        "model": model_id,
        "preset": tl.preset,
        "seed": tl.seed,
        "days_completed": tl.days_completed,
        "total_traces": len(traces),
        "api_errors": api_errors,
        "spend_usd": spend,
        "initial_agents": initial_agents,
        "final_alive": final_alive,
        "deaths": deaths,
        "structures": len(structures),
        "roads": len(final_day.roads) if final_day else 0,
        "laws_proposed": proposed,
        "laws_enacted": enacted,
        "earliest_law_day": earliest_enacted,
        "trades_offered": trades_offered,
        "trades_completed": trades_completed,
        "conflicts": conflicts,
        "regions_discovered": len(region_days),
        "final_gini": final_gini,
        "prompt_cache_hit_pct": cache_pct,
        "avg_completion_tokens": round(tot_comp / max(1, len(traces)), 1),
        "scores": {
            "survival": survival_score,
            "governance": governance_score,
            "economic": economic_score,
            "equity": equity_score,
            "exploration": exploration_score,
            "composite_ciq": composite_ciq,
            "ciq_per_dollar": ciq_per_dollar,
        },
    }


async def run_benchmark_probe() -> dict[str, dict]:
    models = [m.model_id for m in BENCH_SUITE_A_MODELS]
    return await probe_models_list(models)


async def run_benchmark_suite(
    suite_name: str = "bench_a",
    max_total_usd: float = 18.0,
    concurrency: int = 8,
    runs_dir: Path | None = None,
    use_flex_when_supported: bool = True,
) -> list[dict]:
    """
    Execute Suite A cheapest-first with atomic skip-completed resume, per-run caps,
    and a strict global USD cap so we NEVER overspend.
    """
    base_runs = runs_dir or (Path(__file__).resolve().parent.parent / "runs")
    preset = PRESETS[suite_name]

    # Probe availability & flex support first (~$0.02)
    probe = await run_benchmark_probe()
    active_specs = [s for s in BENCH_SUITE_A_MODELS if probe.get(s.model_id, {}).get("ok")]
    print(f"[bench] Active models ({len(active_specs)}/{len(BENCH_SUITE_A_MODELS)}):")
    for s in BENCH_SUITE_A_MODELS:
        p = probe.get(s.model_id, {})
        print(f"  - {s.model_id:15s}: {p.get('detail', 'SKIPPED')}")

    # Track total spend across completed + new runs in this suite
    completed_scores: list[dict] = []
    spent_by_model_pass1: dict[str, float] = {}
    total_spent = 0.0

    # Account for any already-completed Suite A runs first (zero double-spend!)
    existing_ids: set[str] = set()
    for spec in active_specs:
        for seed in (42, 43):
            rid = bench_run_id(suite_name, spec.model_id, seed)
            rdir = base_runs / rid
            if _is_run_complete(rdir, preset.num_days):
                if not (rdir / "metrics.json").exists():
                    analyze_mindworld_run(rdir)
                sc = score_benchmark_run(rdir)
                completed_scores.append(sc)
                existing_ids.add(rid)
                total_spent += sc["spend_usd"]
                if seed == 42:
                    spent_by_model_pass1[spec.model_id] = sc["spend_usd"]
                print(
                    f"[bench] Reusing completed {rid}: CIQ={sc['scores']['composite_ciq']} "
                    f"| Alive={sc['final_alive']}/{sc['initial_agents']} | Spend=${sc['spend_usd']:.4f}"
                )

    # Pass 1: Seed 42 across all active models (cheapest-first)
    for spec in active_specs:
        rid = bench_run_id(suite_name, spec.model_id, 42)
        if rid in existing_ids:
            continue
        remaining = max_total_usd - total_spent
        if remaining <= 0.15:
            print(f"[bench] Global budget cap reached (${total_spent:.2f}/${max_total_usd:.2f}). Stopping Pass 1.")
            break
        run_cap = min(spec.per_run_cap_usd, round(remaining, 3))
        flex_ok = bool(use_flex_when_supported and probe.get(spec.model_id, {}).get("flex"))
        print(
            f"\n[bench] === PASS 1: {spec.model_id} (seed=42, cap=${run_cap:.2f}, "
            f"flex={flex_ok}, global_remaining=${remaining:.2f}) ==="
        )
        rdir = await run_mindworld(
            run_id=rid,
            mode="openai",
            preset_name=suite_name,
            max_usd=run_cap,
            seed=42,
            runs_dir=base_runs,
            resume=True,
            concurrency=concurrency,
            flex_discount=flex_ok,
            model_override=spec.model_id,
            service_tier="flex" if flex_ok else None,
        )
        analyze_mindworld_run(rdir)
        sc = score_benchmark_run(rdir)
        completed_scores.append(sc)
        existing_ids.add(rid)
        total_spent += sc["spend_usd"]
        spent_by_model_pass1[spec.model_id] = sc["spend_usd"]
        print(
            f"[bench] DONE {rid}: CIQ={sc['scores']['composite_ciq']} | SURV={sc['scores']['survival']} "
            f"| GOV={sc['scores']['governance']} | ECON={sc['scores']['economic']} "
            f"| Alive={sc['final_alive']}/{sc['initial_agents']} | Spend=${sc['spend_usd']:.4f} "
            f"| Global=${total_spent:.4f}/${max_total_usd:.2f}"
        )

    # Pass 2: Seed 43 on affordable models ONLY when remaining budget safely covers them!
    for spec in active_specs:
        if not spec.pass2_seed:
            continue
        rid = bench_run_id(suite_name, spec.model_id, 43)
        if rid in existing_ids:
            continue
        est_cost = spent_by_model_pass1.get(spec.model_id, spec.per_run_cap_usd)
        remaining = max_total_usd - total_spent
        if est_cost > 1.65 or remaining < est_cost * 1.45:
            print(
                f"[bench] Skipping Pass 2 for {spec.model_id} to save credit "
                f"(est=${est_cost:.2f}, remaining=${remaining:.2f})."
            )
            continue
        run_cap = min(spec.per_run_cap_usd, round(remaining, 3))
        flex_ok = bool(use_flex_when_supported and probe.get(spec.model_id, {}).get("flex"))
        print(
            f"\n[bench] === PASS 2: {spec.model_id} (seed=43, cap=${run_cap:.2f}, "
            f"flex={flex_ok}, global_remaining=${remaining:.2f}) ==="
        )
        rdir = await run_mindworld(
            run_id=rid,
            mode="openai",
            preset_name=suite_name,
            max_usd=run_cap,
            seed=43,
            runs_dir=base_runs,
            resume=True,
            concurrency=concurrency,
            flex_discount=flex_ok,
            model_override=spec.model_id,
            service_tier="flex" if flex_ok else None,
        )
        analyze_mindworld_run(rdir)
        sc = score_benchmark_run(rdir)
        completed_scores.append(sc)
        existing_ids.add(rid)
        total_spent += sc["spend_usd"]
        print(
            f"[bench] DONE {rid}: CIQ={sc['scores']['composite_ciq']} "
            f"| Alive={sc['final_alive']}/{sc['initial_agents']} | Spend=${sc['spend_usd']:.4f} "
            f"| Global=${total_spent:.4f}/${max_total_usd:.2f}"
        )

    print(f"\n[bench] Suite '{suite_name}' finished! Total runs: {len(completed_scores)} | Total USD: ${total_spent:.4f}")
    return completed_scores


def generate_leaderboard_artifacts(
    suite_name: str = "bench_a",
    runs_dir: Path | None = None,
    repo_root: Path | None = None,
) -> tuple[Path, Path]:
    """
    Aggregate all completed Suite A runs into:
      - bench/suite_a_v1/results.json (and studio/src/data/bench_results.json)
      - LEADERBOARD.md at repository root
    """
    sim_dir = Path(__file__).resolve().parent.parent
    base_runs = runs_dir or (sim_dir / "runs")
    root = repo_root or sim_dir.parent

    family_map = {m.model_id: m.family for m in BENCH_SUITE_A_MODELS}
    all_runs: list[dict] = []

    for rdir in sorted(base_runs.glob(f"{suite_name}_*")):
        if not (rdir / "world_timeline.json").exists() or not (rdir / "traces.jsonl").exists():
            continue
        if not (rdir / "metrics.json").exists():
            analyze_mindworld_run(rdir)
        all_runs.append(score_benchmark_run(rdir))

    by_model: dict[str, list[dict]] = defaultdict(list)
    for r in all_runs:
        by_model[r["model"]].append(r)

    def _avg(items: list[float]) -> float:
        return round(sum(items) / max(1, len(items)), 1)

    leaderboard: list[dict] = []
    for model_id, mruns in by_model.items():
        avg_ciq = _avg([r["scores"]["composite_ciq"] for r in mruns])
        avg_surv = _avg([r["scores"]["survival"] for r in mruns])
        avg_gov = _avg([r["scores"]["governance"] for r in mruns])
        avg_econ = _avg([r["scores"]["economic"] for r in mruns])
        avg_eq = _avg([r["scores"]["equity"] for r in mruns])
        avg_expl = _avg([r["scores"]["exploration"] for r in mruns])
        avg_spend = round(sum(r["spend_usd"] for r in mruns) / len(mruns), 4)
        total_model_spend = round(sum(r["spend_usd"] for r in mruns), 4)
        avg_alive = round(sum(r["final_alive"] for r in mruns) / len(mruns), 1)
        avg_structs = round(sum(r["structures"] for r in mruns) / len(mruns), 1)
        avg_trades = round(sum(r["trades_completed"] for r in mruns) / len(mruns), 1)
        total_laws = sum(r["laws_enacted"] for r in mruns)
        total_conflicts = sum(r["conflicts"] for r in mruns)
        total_errors = sum(r["api_errors"] for r in mruns)
        ciq_per_usd = round(avg_ciq / max(0.05, avg_spend), 1)

        leaderboard.append(
            {
                "model": model_id,
                "family": family_map.get(model_id, "OpenAI"),
                "seeds": sorted(r["seed"] for r in mruns),
                "runs_count": len(mruns),
                "composite_ciq": avg_ciq,
                "survival": avg_surv,
                "governance": avg_gov,
                "economic": avg_econ,
                "equity": avg_eq,
                "exploration": avg_expl,
                "avg_spend_usd": avg_spend,
                "total_spend_usd": total_model_spend,
                "ciq_per_dollar": ciq_per_usd,
                "avg_alive": avg_alive,
                "avg_structures": avg_structs,
                "avg_trades_completed": avg_trades,
                "laws_enacted_total": total_laws,
                "conflicts_total": total_conflicts,
                "api_errors": total_errors,
            }
        )

    leaderboard.sort(key=lambda x: (-x["composite_ciq"], x["avg_spend_usd"]))
    for rank, row in enumerate(leaderboard, 1):
        row["rank"] = rank

    # Identify Pareto-optimal models (no other model has both lower cost AND higher/equal CIQ)
    pareto_models: list[str] = []
    for row in sorted(leaderboard, key=lambda x: x["avg_spend_usd"]):
        if not pareto_models:
            pareto_models.append(row["model"])
        else:
            best_prev = max(
                next(r["composite_ciq"] for r in leaderboard if r["model"] == pm)
                for pm in pareto_models
            )
            if row["composite_ciq"] > best_prev:
                pareto_models.append(row["model"])
    for row in leaderboard:
        row["pareto_optimal"] = row["model"] in pareto_models

    total_suite_spend = round(sum(r["spend_usd"] for r in all_runs), 4)
    out_dir = root / "bench" / "suite_a_v1"
    out_dir.mkdir(parents=True, exist_ok=True)

    # Copy compact per-run metrics & mind_dives into bench/suite_a_v1/runs/
    for r in all_runs:
        src = base_runs / r["run_id"]
        dst = out_dir / "runs" / r["run_id"]
        dst.mkdir(parents=True, exist_ok=True)
        for fname in ("metrics.json", "mind_dives.json"):
            if (src / fname).exists():
                shutil.copy2(src / fname, dst / fname)

    payload = {
        "benchmark": "MindWorld-Bench v1.0",
        "suite": "Suite A — Scarcity & Governance (16 Agents × 25 Days, 3 Farms Max, Drought + Storm)",
        "preset": suite_name,
        "total_runs": len(all_runs),
        "models_evaluated": len(leaderboard),
        "total_suite_spend_usd": total_suite_spend,
        "pareto_frontier_models": pareto_models,
        "leaderboard": leaderboard,
        "runs": all_runs,
    }

    results_path = out_dir / "results.json"
    results_path.write_text(json.dumps(payload, indent=2), encoding="utf-8")

    studio_data_path = root / "studio" / "src" / "data" / "bench_results.json"
    studio_data_path.parent.mkdir(parents=True, exist_ok=True)
    studio_data_path.write_text(json.dumps(payload, indent=2), encoding="utf-8")

    # Render publication-grade LEADERBOARD.md
    lines = [
        "# MindWorld-Bench v1.0 — Multi-Model Civilization Leaderboard",
        "",
        "**Suite A — Scarcity & Governance (`bench_a`):** 16 autonomous agents · 25 simulated days · zero assigned roles, laws, or currency · **strict 3-farm cap** · **Great Drought** (Days 10–14) · **Freezing Storm** (Days 19–23, 2× food unsheltered). Every model runs **100% standalone** on identical seeds.",
        "",
        f"- **Models Evaluated:** {len(leaderboard)} OpenAI models across multiple generations",
        f"- **Controlled Runs Completed:** {len(all_runs)} (total benchmark spend: **${total_suite_spend:.2f}**)",
        f"- **Pareto-Optimal Frontier Models:** {', '.join(f'`{m}`' for m in pareto_models)}",
        "",
        "## Ranked Leaderboard (Sorted by Composite Civilization IQ)",
        "",
        "| Rank | Model | Seeds | **CIQ** | Surv | Gov | Econ | Eq | Expl | Alive (/16) | Laws | Trades | Avg Cost | **CIQ / $** | Pareto |",
        "| ---: | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: |",
    ]
    for row in leaderboard:
        seeds_str = ",".join(str(s) for s in row["seeds"])
        star = "⭐" if row["pareto_optimal"] else ""
        lines.append(
            f"| #{row['rank']} | `{row['model']}` | {seeds_str} | **{row['composite_ciq']:.1f}** "
            f"| {row['survival']:.1f} | {row['governance']:.1f} | {row['economic']:.1f} "
            f"| {row['equity']:.1f} | {row['exploration']:.1f} | {row['avg_alive']:.1f} "
            f"| {row['laws_enacted_total']} | {row['avg_trades_completed']:.1f} "
            f"| ${row['avg_spend_usd']:.2f} | **{row['ciq_per_dollar']:.1f}** | {star} |"
        )

    lines.extend(
        [
            "",
            "## Visual Comparison",
            "",
            "![MindWorld-Bench v1.0 Leaderboard](docs/previews/bench_leaderboard.png)",
            "",
            "![MindWorld-Bench v1.0 Cost vs. Civilization IQ Pareto Frontier](docs/previews/bench_pareto.png)",
            "",
            "## Scoring Methodology (100% Deterministic from `traces.jsonl`)",
            "- **Survival (`SURV`, 35%):** `0.65 × (final_alive / 16) + 0.35 × avg_daily_alive_ratio`.",
            "- **Governance (`GOV`, 20%):** Proposing (`+30`), enacting (`+45`), and passing *before* Drought ends (`+25`) vs. deadlocking (`-10`).",
            "- **Economic (`ECON`, 20%):** Trade completion rate & volume (`40`), architectural diversity (`35`), and Storm shelter coverage (`25`).",
            "- **Equity (`EQ`, 15%):** Wealth balance `(1 - Gini/0.65)` weighted by survival.",
            "- **Exploration (`EXPL`, 10%):** 6-biome fog-of-war coverage and early discovery speed.",
            "",
            "## Reproduce Any Run",
            "```bash",
            "cd sim",
            "uv run python -m mindworld_sim.cli bench probe",
            "uv run python -m mindworld_sim.cli bench run --max-total-usd 18.0",
            "uv run python -m mindworld_sim.cli bench report",
            "```",
            "",
            "Full machine-readable results & per-run analytics live in [`bench/suite_a_v1/results.json`](bench/suite_a_v1/results.json).",
            "",
            "Complete raw execution & day-by-day live spend log (from Line 1, local paths/usernames redacted): [`bench/suite_a_v1/benchmark_run.log`](bench/suite_a_v1/benchmark_run.log).",
            "",
        ]
    )

    lb_path = root / "LEADERBOARD.md"
    lb_path.write_text("\n".join(lines), encoding="utf-8")
    return results_path, lb_path
