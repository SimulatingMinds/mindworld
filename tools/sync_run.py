#!/usr/bin/env python3
"""Sync a MindWorld simulation run (world_timeline.json, metrics.json, mind_dives.json) into studio/src/data/."""

from __future__ import annotations

import json
import shutil
import sys
from pathlib import Path


def main() -> None:
    if len(sys.argv) < 2:
        print("Usage: python3 tools/sync_run.py <run_id>", file=sys.stderr)
        sys.exit(1)

    run_id = sys.argv[1]
    root = Path(__file__).resolve().parent.parent
    src_dir = root / "sim" / "runs" / run_id
    dst_dir = root / "studio" / "src" / "data"

    required = ["world_timeline.json", "metrics.json", "mind_dives.json"]
    for name in required:
        if not (src_dir / name).exists():
            print(
                f"Missing {src_dir / name}. Run simulation & analyze first:\n"
                f"  cd sim && uv run python -m mindworld_sim.cli analyze --run-id {run_id}",
                file=sys.stderr,
            )
            sys.exit(1)

    dst_dir.mkdir(parents=True, exist_ok=True)
    for name in required:
        shutil.copy2(src_dir / name, dst_dir / name)

    metrics = json.loads((src_dir / "metrics.json").read_text(encoding="utf-8"))
    dives = json.loads((src_dir / "mind_dives.json").read_text(encoding="utf-8"))["mind_dives"]
    total_kb = sum((dst_dir / n).stat().st_size for n in required) / 1024.0

    print(f"[sync] Synced '{run_id}' -> studio/src/data/ ({total_kb:.1f} KB total)")
    print(
        f"       Days: {metrics['days_completed']} | Traces: {metrics['total_traces']} "
        f"| Alive: {metrics['final_alive']} | Structures: {metrics['total_structures']} "
        f"| Laws Enacted: {metrics['institutions_enacted']}/{metrics['institutions_proposed']} "
        f"| Gini: {metrics['final_gini']:.3f} | Spend: ${metrics['total_spend_usd']:.4f}"
    )
    print(f"       Top Mind-Dive Moments ({len(dives)}):")
    for d in dives[:5]:
        print(
            f"         [{d['index']}] Day {d['day']:2d} | {d['agent_name']} ({d['model']}) "
            f"[{d['action']['tool']}] -> {d['outcome'][:85]}"
        )


if __name__ == "__main__":
    main()
