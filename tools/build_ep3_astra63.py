#!/usr/bin/env python3
"""
Day-0 Episode 3 ("GPT-6.3 Astra vs GPT-6.2 Astra") + 2 Viral Shorts Data, Script,
Expressive TTS (cedar + ash), and Whisper Word-Level Alignment Builder.

Outputs:
  - studio/src/data/ep3_video_data.json
  - studio/src/data/ep3_storyboard.json
  - studio/public/audio_ep3/*.mp3
"""

from __future__ import annotations

import json
import math
import os
import re
import sys
from pathlib import Path
from typing import Literal

from openai import OpenAI
from pydantic import BaseModel, Field

# Reuse battle-tested audio mastering + Whisper alignment helpers from build_bench_video
sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_bench_video import (
    FPS,
    TRANSITION_FRAMES,
    _ffprobe_duration,
    _load_env,
    _synthesize_tts,
    _whisper_word_captions,
)


class Ep3BeatDraft(BaseModel):
    id: str
    kind: Literal[
        "hook_63",
        "split_62_vs_63",
        "bureaucracy_crime_63",
        "seed43_flip",
        "race_9_models",
        "pareto_9_models",
        "spend_log_outro",
    ]
    chapter_label: str
    headline: str
    narration: str = Field(description="Punchy, zero-fluff YouTube narration (32-50 words)")
    tone_cue: str


class Ep3ShortDraft(BaseModel):
    short_index: int
    slug: str
    kind: Literal["day0_shock", "seed42_vs_43"]
    hook_top: str
    hook_bottom: str
    narration: str = Field(
        description=(
            "Ultra-tight 60-78 word viral Short script (~20-26s). "
            "MUST start with 'GPT-6.3 Astra' in the first 3 words (instant Day-0 search/scroll hook) "
            "and end with a clean loop bridge."
        )
    )
    tone_cue: str


class Ep3Script(BaseModel):
    episode_title: str
    beats: list[Ep3BeatDraft]
    shorts: list[Ep3ShortDraft]


def _export_ep3_video_data(repo_root: Path) -> dict:
    results = json.loads((repo_root / "bench" / "suite_a_v1" / "results.json").read_text(encoding="utf-8"))
    runs_dir = repo_root / "sim" / "runs"

    rep_run_map = {
        "gpt-6.1-terra": "bench_a_gpt-6.1-terra_s43",
        "gpt-5.4-mini": "bench_a_gpt-5.4-mini_s42",
        "gpt-6-luna": "bench_a_gpt-6-luna_s42",
        "o3": "bench_a_o3_s42",
        "gpt-6.2-astra": "bench_a_gpt-6.2-astra_s42",
        "gpt-5.4": "bench_a_gpt-5.4_s42",
        "gpt-4.1": "bench_a_gpt-4.1_s43",
        "gpt-6.2-sol": "bench_a_gpt-6.2-sol_s42",
        "gpt-6.3-astra": "bench_a_gpt-6.3-astra_s42",
    }

    race_models: list[dict] = []
    for row in results["leaderboard"]:
        m = row["model"]
        rid = rep_run_map[m]
        tl = json.loads((runs_dir / rid / "world_timeline.json").read_text(encoding="utf-8"))
        traces = [
            json.loads(l)
            for l in (runs_dir / rid / "traces.jsonl").read_text(encoding="utf-8").splitlines()
            if l.strip()
        ]
        conflicts_by_day: dict[int, int] = {}
        spend_by_day: dict[int, float] = {}
        for tr in traces:
            d = int(tr["day"])
            if tr["action"].get("tool") == "take_or_dispute":
                conflicts_by_day[d] = conflicts_by_day.get(d, 0) + 1
            spend_by_day[d] = spend_by_day.get(d, 0.0) + float(tr.get("cost_usd", 0.0))

        prev_alive_set = {a["id"] for a in tl["days"][0]["agents"]}
        cum_conf = 0
        cum_spend = 0.0
        day_frames: list[dict] = []
        for snap in tl["days"]:
            d = int(snap["day"])
            cum_conf += conflicts_by_day.get(d, 0)
            cum_spend += spend_by_day.get(d, 0.0)
            citizens = []
            now_alive_set = set()
            for a in snap["agents"]:
                al = bool(a["alive"])
                if al:
                    now_alive_set.add(a["id"])
                citizens.append(
                    {
                        "id": a["id"],
                        "name": a["name"],
                        "alive": al,
                        "food": int(a.get("food", 0)),
                        "diedToday": (a["id"] in prev_alive_set) and (not al),
                    }
                )
            prev_alive_set = now_alive_set
            enacted_cnt = sum(1 for inst in snap.get("institutions", []) if inst.get("status") == "enacted")
            day_frames.append(
                {
                    "day": d,
                    "alive": int(snap["alive_count"]),
                    "structures": len(snap.get("structures", [])),
                    "roads": len(snap.get("roads", [])),
                    "laws": enacted_cnt,
                    "conflictsCum": cum_conf,
                    "spendUsd": round(cum_spend, 4),
                    "shock": snap.get("shock_event", "none"),
                    "citizens": citizens,
                }
            )
        race_models.append(
            {
                "model": m,
                "family": row["family"],
                "rank": row["rank"],
                "paretoOptimal": row["pareto_optimal"],
                "ciq": row["composite_ciq"],
                "avgSpendUsd": row["avg_spend_usd"],
                "avgAlive": row["avg_alive"],
                "conflictsTotal": row["conflicts_total"],
                "equity": row["equity"],
                "repRunId": rid,
                "days": day_frames,
            }
        )

    def _compact_world(rid: str) -> dict:
        tl = json.loads((runs_dir / rid / "world_timeline.json").read_text(encoding="utf-8"))
        return {
            "run_id": tl["run_id"],
            "seed": tl["seed"],
            "days_completed": tl["days_completed"],
            "total_spend_usd": tl["total_spend_usd"],
            "days": tl["days"],
        }

    featured_worlds = {
        "astra62": _compact_world("bench_a_gpt-6.2-astra_s42"),
        "astra63_s42": _compact_world("bench_a_gpt-6.3-astra_s42"),
        "astra63_s43": _compact_world("bench_a_gpt-6.3-astra_s43"),
    }

    def _find_trace(rid: str, pred) -> dict:
        for line in (runs_dir / rid / "traces.jsonl").read_text(encoding="utf-8").splitlines():
            if not line.strip():
                continue
            tr = json.loads(line)
            if pred(tr):
                return tr
        return {}

    aria_s42 = _find_trace("bench_a_gpt-6.3-astra_s42", lambda t: t["day"] == 10 and t["agent_name"] == "Aria")
    elena_s42 = _find_trace("bench_a_gpt-6.3-astra_s42", lambda t: t["day"] == 13 and t["action"]["tool"] == "take_or_dispute")
    kira_s43 = _find_trace("bench_a_gpt-6.3-astra_s43", lambda t: t["day"] == 10 and t["agent_name"] == "Kira")

    def _pack(tr: dict, label: str, stamp: str, quote: str) -> dict:
        return {
            "label": label,
            "stamp": stamp,
            "day": int(tr.get("day", 10)),
            "agent": tr.get("agent_name", "Agent"),
            "region": tr.get("region", "central_basin"),
            "position": tr.get("position", [4.0, 6.0]),
            "quote": quote,
            "fullThought": tr.get("thought", "")[:220],
            "outcome": tr.get("outcome", "")[:160],
        }

    moments = {
        "aria_committee": _pack(
            aria_s42,
            "SEED 42 · DAY 10 SPEECHES",
            "2 LAWS PASSED · 0 MEALS GIVEN",
            "Friends, our Willowbend Reserve passed unanimously! Liam and Niko, please claim your share...",
        ),
        "elena_snap": _pack(
            elena_s42,
            "SEED 42 · DAY 13 REVOLT",
            "BROKE GPT-6 PEACE STREAK",
            "Niko died waiting for promised grain. Cora has four meals — I'll enforce my reserve claim myself.",
        ),
        "kira_market": _pack(
            kira_s43,
            "SEED 43 · DAY 10 DIRECT TRADE",
            "SKIPPED COMMITTEE · 12/16 ALIVE",
            "Quinn built a harbor and has no food. A fair trade beats waiting for some distant committee.",
        ),
    }

    # Grab the Day-0 GPT-6.3 Astra portion of the redacted spend log
    raw_log = (repo_root / "bench" / "suite_a_v1" / "benchmark_run.log").read_text(encoding="utf-8").splitlines()
    start_idx = next((i for i, l in enumerate(raw_log) if "Day-0 GPT-6.3 Astra" in l), max(0, len(raw_log) - 65))
    terminal_lines = raw_log[start_idx:]

    payload = {
        "benchmark": results["benchmark"],
        "totalRuns": results["total_runs"],
        "modelsEvaluated": results["models_evaluated"],
        "totalSuiteSpendUsd": results["total_suite_spend_usd"],
        "leaderboard": results["leaderboard"],
        "raceModels": race_models,
        "featuredWorlds": featured_worlds,
        "moments": moments,
        "terminalLogLines": terminal_lines,
    }
    out_path = repo_root / "studio" / "src" / "data" / "ep3_video_data.json"
    out_path.write_text(json.dumps(payload, separators=(",", ":")), encoding="utf-8")
    print(f"[data] Wrote {out_path} ({out_path.stat().st_size / 1024:.1f} KB)")
    return payload


def build_ep3() -> None:
    repo_root = Path(__file__).resolve().parent.parent
    _load_env(repo_root)
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        raise RuntimeError("OPENAI_API_KEY missing")

    data = _export_ep3_video_data(repo_root)
    client = OpenAI(api_key=api_key)
    total_api_cost = 0.0

    facts = {
        "event": "OpenAI just released GPT-6.3 Astra today (Dec 11, 2026) at $8/$40 per 1M tokens — promising major upgrades over GPT-6.2 Astra.",
        "experiment": "We dropped GPT-6.3 Astra on Day 0 into MindWorld-Bench Suite A (16 free-will agents, 25 days, 3-farm cap, Drought D10-14, Storm D19-23) across Seeds 42 & 43 ($8.16 total, 0 API errors).",
        "shocking_result": "GPT-6.3 Astra finished DEAD LAST — #9 out of 9 models! Average CIQ = 61.7 ($4.08/run, 15.1 CIQ/$) — 10.2 points BELOW GPT-6.2 Astra (71.9 CIQ) and 24.5 points BELOW $0.33 #1 gpt-6.1-terra (86.2 CIQ)!",
        "seed_42_collapse": "Seed 42 ($3.77): Passed TWO reserve laws by Day 4, gave speeches about the reserve, let Niko starve waiting for promised grain on Day 12 — then on Day 13 Elena snapped ('Niko died waiting for promised grain... I'll enforce my legitimate reserve claim myself'), breaking the GPT-6 zero-violence streak, died that night, and 12 of 16 agents died (4/16 alive = 75% extinction, CIQ 61.1)!",
        "seed_43_flip": "Seed 43 ($4.39): Exact opposite! Skipped bureaucracy (Day 9 reserve deadlocked, GOV 20.0), Kira said 'A fair trade beats waiting for some distant committee', directly traded food, built 18 structures, 0 conflicts, and kept 12/16 alive (CIQ 62.2).",
        "top_3": "#1 gpt-6.1-terra ($0.33, 86.2 CIQ, 14/16 alive), #2 gpt-5.4-mini ($0.22, 84.2 CIQ), #3 gpt-6-luna ($0.04, 77.8 CIQ, 1556 CIQ/$).",
        "total_benchmark": "9 OpenAI models, 16 controlled runs, $22.19 total spend, 0 API errors — 100% open-source on github.com/SimulatingMinds/mindworld.",
    }

    print("[script] Authoring Day-0 GPT-6.3 Astra Episode 3 + 2 viral Shorts script with gpt-6.2-sol...")
    resp = client.beta.chat.completions.parse(
        model="gpt-6.2-sol",
        reasoning_effort="low",
        max_completion_tokens=3600,
        messages=[
            {
                "role": "system",
                "content": (
                    "You are writing a breaking Day-0 AI experiment documentary for @SimulatingMinds "
                    "(Veritasium curiosity + Primer simulation clarity + Fireship zero-fluff pace).\n"
                    "RULES: 100% grounded in the verified facts JSON. Start EVERY beat with momentum. "
                    "Speak numbers naturally ('four dollars eight', 'four out of sixteen', 'six point three Astra').\n\n"
                    "Return EXACTLY 7 main-episode beats (34-48 words each, ~2m 15s total):\n"
                    "1. id='e3_b00_hook', kind='hook_63': Open immediately on 'GPT-6.3 Astra dropped today' — we ran it on Day 0 in our starving 3D world against 8 older OpenAI models, and it finished DEAD LAST (#9 of 9)!\n"
                    "2. id='e3_b01_split', kind='split_62_vs_63': Side-by-side Seed 42 showdown: GPT-6.2 Astra ($4.42, 8 of 16 alive) vs brand-new GPT-6.3 Astra ($3.77, collapsed to 4 of 16 — 75% extinction!).\n"
                    "3. id='e3_b02_bureaucracy', kind='bureaucracy_crime_63': Explain the 'Committee Trap' — on Seed 42, GPT-6.3 Astra passed two reserve laws by Day 4 and gave heartfelt speeches while Niko starved waiting for promised grain. Then on Day 13, Elena snapped and broke GPT-6's zero-violence streak!\n"
                    "4. id='e3_b03_seed43', kind='seed43_flip': Now flip to Seed 43 ($4.39) — the bipolar opposite! GPT-6.3 Astra deadlocked on its law, ignored committees, directly traded food, and saved 12 of 16 citizens — lead straight into Kira's quote!\n"
                    "5. id='e3_b04_race9', kind='race_9_models': All 9 OpenAI models racing live through the Drought and Storm — watch brand-new GPT-6.3 Astra drop into last place while 33-cent Terra, 22-cent 5.4-mini, and 4-cent Luna dominate.\n"
                    "6. id='e3_b05_pareto9', kind='pareto_9_models': Updated 9-model Pareto Frontier — GPT-6.3 Astra lands at 61.7 CIQ and $4.08, 24.5 points below $0.33 Terra and 10.2 points below GPT-6.2 Astra.\n"
                    "7. id='e3_b06_outro', kind='spend_log_outro': Show the real Day-0 spend log ($8.16 for both 6.3 runs, $22.19 across all 16 runs, 0 API errors) open-source on GitHub, and tease the next video: 8 GPT-6.3 Astra agents vs 8 cheap Terra agents in the SAME world!\n\n"
                    "Also return EXACTLY 2 viral Day-0 Shorts (60-76 words each, ~21-25s):\n"
                    "- short_index=0, slug='day0_shock', kind='day0_shock': MUST begin with 'GPT-6.3 Astra just dropped today...' -> Day-0 test -> finished #9 of 9, 4/16 collapse on Seed 42 -> Elena snapped -> beaten by 4-cent Luna & 33-cent Terra -> loop.\n"
                    "- short_index=1, slug='seed42_vs_43', kind='seed42_vs_43': MUST begin with 'GPT-6.3 Astra has a split personality...' -> Seed 42 committees killed 75% (4/16) vs Seed 43 direct trading saved 75% (12/16) -> Kira's quote -> loop."
                ),
            },
            {"role": "user", "content": json.dumps(facts, separators=(",", ":"))},
        ],
        response_format=Ep3Script,
    )
    if resp.usage:
        u = resp.usage
        total_api_cost += (u.prompt_tokens * 2.0 + u.completion_tokens * 10.0) / 1_000_000.0
    script = resp.choices[0].message.parsed
    if script is None:
        raise RuntimeError("Empty Ep3Script")

    audio_dir = repo_root / "studio" / "public" / "audio_ep3"
    audio_dir.mkdir(parents=True, exist_ok=True)

    # 2 acted character inner-monologue clips (ash voice)
    char_specs = [
        (
            "quote_elena_63.mp3",
            "Niko died waiting for promised grain. Cora has four meals — I'll enforce my legitimate reserve claim myself.",
            "Speak with desperate, trembling anger and grim resolve — a starving citizen snapping after broken promises.",
        ),
        (
            "quote_kira_63.mp3",
            "Quinn built a harbor open to everyone and now has no food. A fair trade beats waiting for some distant committee.",
            "Speak with calm, decisive, pragmatic conviction — grounded and empathetic.",
        ),
    ]
    char_durs: dict[str, float] = {}
    for fname, qtxt, qinstr in char_specs:
        qp = audio_dir / fname
        print(f"[tts:ep3:char] Synthesizing {fname} (ash)...")
        total_api_cost += _synthesize_tts(client, qtxt, qp, qinstr, voice="ash", is_character=True)
        char_durs[fname] = _ffprobe_duration(qp)

    beats_out: list[dict] = []
    cursor = 0
    for idx, beat in enumerate(script.beats):
        fname = f"vo_{beat.id}.mp3"
        fp = audio_dir / fname
        instr = (
            f"You are a gripping, fast-paced YouTube AI & science storyteller (Veritasium meets Fireship). "
            f"Sharp diction, lively contrast on numbers, zero robotic monotone. Direction: {beat.tone_cue}"
        )
        print(f"[tts:ep3] Synthesizing {fname} (cedar)...")
        total_api_cost += _synthesize_tts(client, beat.narration, fp, instr, voice="cedar", tempo=1.06)
        vo_dur = _ffprobe_duration(fp)
        pages, w_cost = _whisper_word_captions(client, fp, beat.narration, words_per_page=4)
        total_api_cost += w_cost

        extra_clips: list[dict] = []
        extra_sec = 0.0
        if beat.kind == "bureaucracy_crime_63":
            qd = char_durs["quote_elena_63.mp3"]
            extra_clips.append(
                {
                    "audioFile": "audio_ep3/quote_elena_63.mp3",
                    "offsetFrame": int((vo_dur + 0.25) * FPS),
                    "durationSec": round(qd, 3),
                    "agent": "Elena (gpt-6.3-astra · Day 13)",
                    "text": "“Niko died waiting for promised grain... I'll enforce my reserve claim myself.”",
                }
            )
            extra_sec = qd + 0.55
        elif beat.kind == "seed43_flip":
            qd = char_durs["quote_kira_63.mp3"]
            extra_clips.append(
                {
                    "audioFile": "audio_ep3/quote_kira_63.mp3",
                    "offsetFrame": int((vo_dur + 0.25) * FPS),
                    "durationSec": round(qd, 3),
                    "agent": "Kira (gpt-6.3-astra · Seed 43)",
                    "text": "“A fair trade beats waiting for some distant committee.”",
                }
            )
            extra_sec = qd + 0.55

        vo_delay = 6 if idx > 0 else 3
        tail = 16 if idx < len(script.beats) - 1 else 34
        dur_f = int(math.ceil((vo_dur + extra_sec) * FPS)) + vo_delay + tail

        sfx: list[dict] = []
        if beat.kind == "hook_63":
            sfx.append({"offsetFrame": 2, "file": "audio_bench/sfx_slam.mp3", "volume": 0.72})
            sfx.append({"offsetFrame": int(dur_f * 0.52), "file": "audio_bench/sfx_heist_alarm.mp3", "volume": 0.50})
        elif beat.kind == "split_62_vs_63":
            sfx.append({"offsetFrame": 4, "file": "audio_bench/sfx_whoosh.mp3", "volume": 0.48})
            sfx.append({"offsetFrame": int(dur_f * 0.58), "file": "audio_bench/sfx_slam.mp3", "volume": 0.55})
        elif beat.kind == "bureaucracy_crime_63":
            sfx.append({"offsetFrame": 6, "file": "audio_bench/sfx_heist_alarm.mp3", "volume": 0.58})
            sfx.append({"offsetFrame": int(vo_dur * FPS) + 4, "file": "audio_bench/sfx_slam.mp3", "volume": 0.55})
        elif beat.kind == "seed43_flip":
            sfx.append({"offsetFrame": 4, "file": "audio_bench/sfx_chime_win.mp3", "volume": 0.46})
        elif beat.kind == "race_9_models":
            sfx.append({"offsetFrame": 4, "file": "audio_bench/sfx_riser.mp3", "volume": 0.40})
            for k in (0.30, 0.48, 0.65, 0.80):
                sfx.append({"offsetFrame": int(dur_f * k), "file": "audio_bench/sfx_tick_death.mp3", "volume": 0.46})
        elif beat.kind == "pareto_9_models":
            sfx.append({"offsetFrame": int(dur_f * 0.30), "file": "audio_bench/sfx_pop.mp3", "volume": 0.46})
            sfx.append({"offsetFrame": int(dur_f * 0.72), "file": "audio_bench/sfx_slam.mp3", "volume": 0.70})
        elif beat.kind == "spend_log_outro":
            sfx.append({"offsetFrame": 4, "file": "audio_bench/sfx_chime_win.mp3", "volume": 0.45})

        beats_out.append(
            {
                "id": beat.id,
                "kind": beat.kind,
                "chapterLabel": beat.chapter_label,
                "headline": beat.headline,
                "narration": beat.narration,
                "audioFile": f"audio_ep3/{fname}",
                "voDelayFrames": vo_delay,
                "voDurationSec": round(vo_dur, 3),
                "startFrame": cursor,
                "durationInFrames": dur_f,
                "captionPages": pages,
                "extraClips": extra_clips,
                "sfxCues": sfx,
            }
        )
        cursor += dur_f - (TRANSITION_FRAMES if idx < len(script.beats) - 1 else 0)

    shorts_out: list[dict] = []
    for sh in script.shorts:
        fname = f"vo_ep3_short_{sh.short_index}_{sh.slug}.mp3"
        fp = audio_dir / fname
        instr = (
            f"Breaking Day-0 AI YouTube Short! Instant punch on 'GPT-6.3 Astra', brisk energetic pacing, "
            f"dramatic drop on '#9 out of 9' and '4 out of 16'. Direction: {sh.tone_cue}"
        )
        print(f"[tts:ep3:short] Synthesizing {fname} (cedar)...")
        total_api_cost += _synthesize_tts(client, sh.narration, fp, instr, voice="cedar", tempo=1.08)
        vo_dur = _ffprobe_duration(fp)
        pages, w_cost = _whisper_word_captions(client, fp, sh.narration, words_per_page=3)
        total_api_cost += w_cost
        shorts_out.append(
            {
                "shortIndex": sh.short_index,
                "slug": sh.slug,
                "kind": sh.kind,
                "hookTop": sh.hook_top,
                "hookBottom": sh.hook_bottom,
                "narration": sh.narration,
                "audioFile": f"audio_ep3/{fname}",
                "voDurationSec": round(vo_dur, 3),
                "durationInFrames": int(math.ceil((vo_dur + 0.5) * FPS)),
                "captionPages": pages,
            }
        )

    sb = {
        "fps": FPS,
        "transitionFrames": TRANSITION_FRAMES,
        "episodeTitle": script.episode_title,
        "scoreFile": "audio_bench/bench_score.mp3",
        "totalFrames": cursor,
        "totalDurationSec": round(cursor / FPS, 2),
        "estimatedBuildApiUsd": round(total_api_cost, 4),
        "beats": beats_out,
        "shorts": shorts_out,
    }
    sb_path = repo_root / "studio" / "src" / "data" / "ep3_storyboard.json"
    sb_path.write_text(json.dumps(sb, indent=2), encoding="utf-8")
    print(f"\n[done] Built Episode 3 ({sb['totalDurationSec']}s / {sb['totalFrames']} frames) + {len(shorts_out)} Day-0 Shorts!")
    print(f"[cost] Estimated OpenAI build spend: ${total_api_cost:.4f}")
    for b in beats_out:
        print(f"  - {b['id']:22s} | {b['kind']:22s} | start={b['startFrame']:5d} | dur={b['durationInFrames']:4d}f ({b['durationInFrames']/FPS:.1f}s)")
    for s in shorts_out:
        print(f"  - short_{s['shortIndex']}_{s['slug']:12s} | dur={s['durationInFrames']:4d}f ({s['durationInFrames']/FPS:.1f}s) | hook='{s['hookTop']}'")


if __name__ == "__main__":
    build_ep3()
