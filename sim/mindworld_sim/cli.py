"""CLI entrypoint for MindWorld: probe OpenAI GPT-6.2 models, run simulations, and analyze traces."""

from __future__ import annotations

import argparse
import asyncio
from pathlib import Path

from dotenv import load_dotenv

from mindworld_sim.analyze import analyze_mindworld_run
from mindworld_sim.brain import probe_available_models
from mindworld_sim.engine import run_mindworld


def main() -> None:
    sim_dir = Path(__file__).resolve().parent.parent
    repo_root = sim_dir.parent
    for env_path in (sim_dir / ".env", repo_root / ".env", repo_root.parent / ".env"):
        if env_path.exists():
            load_dotenv(env_path, override=False)

    parser = argparse.ArgumentParser(
        prog="mindworld_sim",
        description="MindWorld Free-Will GPT-6.2 Simulation Engine & Causal Trace Logger",
    )
    sub = parser.add_subparsers(dest="command", required=True)

    sub.add_parser("probe", help="Test which GPT-6.2 / GPT-5 models are active on your OPENAI_API_KEY")

    run_p = sub.add_parser("run", help="Run a new or resumed free-will civilization simulation")
    run_p.add_argument("--run-id", required=True, help="Run directory name under sim/runs/")
    run_p.add_argument("--mode", choices=["mock", "openai"], default="mock")
    run_p.add_argument("--preset", choices=["mock", "dry", "full", "scarcity"], default="mock")
    run_p.add_argument("--max-usd", type=float, default=None, help="Hard USD budget cap")
    run_p.add_argument("--seed", type=int, default=42)
    run_p.add_argument("--resume", action="store_true")
    run_p.add_argument("--concurrency", type=int, default=10)
    run_p.add_argument("--flex-discount", action="store_true", help="Track 50% Batch/Flex pricing")

    ana_p = sub.add_parser("analyze", help="Compute emergent metrics.json and mind_dives.json")
    ana_p.add_argument("--run-id", required=True)

    args = parser.parse_args()
    runs_dir = Path(__file__).resolve().parent.parent / "runs"

    if args.command == "probe":
        results = asyncio.run(probe_available_models())
        print("[probe] Model availability on current OPENAI_API_KEY:")
        for model_id, status in results.items():
            print(f"  - {model_id:16s}: {status}")
    elif args.command == "run":
        out_dir = asyncio.run(
            run_mindworld(
                run_id=args.run_id,
                mode=args.mode,
                preset_name=args.preset,
                max_usd=args.max_usd,
                seed=args.seed,
                runs_dir=runs_dir,
                resume=args.resume,
                concurrency=args.concurrency,
                flex_discount=args.flex_discount,
            )
        )
        print(f"[done] Run saved under {out_dir}")
    elif args.command == "analyze":
        m_path, d_path = analyze_mindworld_run(runs_dir / args.run_id)
        print(f"[done] Wrote {m_path} and {d_path}")


if __name__ == "__main__":
    main()
