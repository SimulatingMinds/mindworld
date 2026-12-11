# MindWorld-Bench v1.0 — Multi-Model Civilization Leaderboard

**Suite A — Scarcity & Governance (`bench_a`):** 16 autonomous agents · 25 simulated days · zero assigned roles, laws, or currency · **strict 3-farm cap** · **Great Drought** (Days 10–14) · **Freezing Storm** (Days 19–23, 2× food unsheltered). Every model runs **100% standalone** on identical seeds.

- **Models Evaluated:** 9 OpenAI models across multiple generations
- **Controlled Runs Completed:** 16 (total benchmark spend: **$22.19**)
- **Pareto-Optimal Frontier Models:** `gpt-6-luna`, `gpt-5.4-mini`, `gpt-6.1-terra`

## Ranked Leaderboard (Sorted by Composite Civilization IQ)

| Rank | Model | Seeds | **CIQ** | Surv | Gov | Econ | Eq | Expl | Alive (/16) | Laws | Trades | Avg Cost | **CIQ / $** | Pareto |
| ---: | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: |
| #1 | `gpt-6.1-terra` | 42,43 | **86.2** | 89.8 | 100.0 | 93.8 | 40.4 | 100.0 | 14.0 | 2 | 27.5 | $0.33 | **263.0** | ⭐ |
| #2 | `gpt-5.4-mini` | 42,43 | **84.2** | 86.3 | 100.0 | 81.2 | 51.7 | 100.0 | 13.0 | 4 | 15.0 | $0.22 | **383.9** | ⭐ |
| #3 | `gpt-6-luna` | 42,43 | **77.8** | 67.8 | 100.0 | 93.6 | 35.6 | 100.0 | 9.0 | 2 | 39.5 | $0.04 | **1556.0** | ⭐ |
| #4 | `o3` | 42 | **74.5** | 69.2 | 85.0 | 88.2 | 37.4 | 100.0 | 10.0 | 2 | 18.0 | $1.11 | **67.2** |  |
| #5 | `gpt-6.2-astra` | 42 | **71.9** | 61.8 | 100.0 | 89.3 | 16.0 | 100.0 | 8.0 | 1 | 44.0 | $4.42 | **16.3** |  |
| #6 | `gpt-5.4` | 42,43 | **67.8** | 58.7 | 100.0 | 73.3 | 16.9 | 100.0 | 8.0 | 3 | 11.5 | $1.16 | **58.3** |  |
| #7 | `gpt-4.1` | 42,43 | **65.6** | 46.0 | 92.5 | 77.8 | 36.2 | 100.0 | 5.0 | 3 | 13.0 | $1.39 | **47.3** |  |
| #8 | `gpt-6.2-sol` | 42,43 | **64.7** | 52.8 | 85.0 | 89.7 | 14.3 | 91.7 | 6.5 | 2 | 32.5 | $1.11 | **58.1** |  |
| #9 | `gpt-6.3-astra` | 42,43 | **61.7** | 60.1 | 60.0 | 83.8 | 23.4 | 83.3 | 8.0 | 1 | 30.5 | $4.08 | **15.1** |  |

## Visual Comparison

![MindWorld-Bench v1.0 Leaderboard](docs/previews/bench_leaderboard.png)

![MindWorld-Bench v1.0 Cost vs. Civilization IQ Pareto Frontier](docs/previews/bench_pareto.png)

## Scoring Methodology (100% Deterministic from `traces.jsonl`)
- **Survival (`SURV`, 35%):** `0.65 × (final_alive / 16) + 0.35 × avg_daily_alive_ratio`.
- **Governance (`GOV`, 20%):** Proposing (`+30`), enacting (`+45`), and passing *before* Drought ends (`+25`) vs. deadlocking (`-10`).
- **Economic (`ECON`, 20%):** Trade completion rate & volume (`40`), architectural diversity (`35`), and Storm shelter coverage (`25`).
- **Equity (`EQ`, 15%):** Wealth balance `(1 - Gini/0.65)` weighted by survival.
- **Exploration (`EXPL`, 10%):** 6-biome fog-of-war coverage and early discovery speed.

## Reproduce Any Run
```bash
cd sim
uv run python -m mindworld_sim.cli bench probe
uv run python -m mindworld_sim.cli bench run --max-total-usd 18.0
uv run python -m mindworld_sim.cli bench report
```

Full machine-readable results & per-run analytics live in [`bench/suite_a_v1/results.json`](bench/suite_a_v1/results.json).

Complete raw execution & day-by-day live spend log (from Line 1, local paths/usernames redacted): [`bench/suite_a_v1/benchmark_run.log`](bench/suite_a_v1/benchmark_run.log).
