#!/usr/bin/env python3
"""
Fern / Veritasium Documentary Audio, Script & Storyboard Builder for MindWorld.

Given a completed run under `data/<run_id>/` (or `sim/runs/<run_id>/`):
1. Extracts the spiciest real chronicle (farm claims, landmarks, conflicts/thefts,
   enacted/rejected laws, drought/storm crises, near-starvations, deaths, inequality).
2. Calls `gpt-6.2-sol` once (strict JSON) to write a 9-beat Fern/Veritasium-style
   sci-fi documentary narration script + 3 viral 12-14s vertical Short scripts.
3. Synthesizes expressive documentary voiceover MP3s using OpenAI `gpt-4o-mini-tts`
   (fallback `tts-1-hd`), measures exact durations via `ffprobe`, and aligns word-group captions.
4. Procedurally synthesizes copyright-free Fern/Veritasium dark-synth score + crisp SFX
   (`score_bed.mp3`, `sfx_boom.mp3`, `sfx_whoosh.mp3`, `sfx_alert.mp3`, `sfx_gavel.mp3`,
    `sfx_conflict.mp3`, `sfx_tick.mp3`) into `studio/public/audio/`.
5. Writes frame-accurate `studio/src/data/episode_storyboard.json` for Remotion.
"""

from __future__ import annotations

import json
import math
import os
import random
import struct
import subprocess
import sys
import wave
from pathlib import Path
from typing import Literal

from dotenv import load_dotenv
from openai import OpenAI
from pydantic import BaseModel, Field

FPS = 30
SAMPLE_RATE = 44100


class BeatDraft(BaseModel):
    id: str
    kind: Literal[
        "hook",
        "ai_models",
        "env_setup",
        "observing",
        "timelapse",
        "mind_dive",
        "crisis_drought",
        "autopsy",
        "crisis_storm",
        "verdict",
    ]
    chapter_label: str = Field(description="Short uppercase act label, e.g. ACT I · THE LAND GRAB")
    headline: str = Field(description="Punchy 3-6 word visual headline")
    day_start: int
    day_end: int
    focus_region: Literal[
        "central_basin",
        "golden_plains",
        "ore_highlands",
        "western_timberlands",
        "harbor_delta",
        "alpine_peaks",
    ] = "central_basin"
    dive_trace_id: str = ""
    narration: str = Field(description="Crisp, energetic YouTube documentary narration (34-52 words)")


class ShortDraft(BaseModel):
    dive_index: int
    hook_title: str = Field(description="Punchy 3-5 word Short hook title")
    narration: str = Field(
        description=(
            "Self-contained 45-60 word vertical Short voiceover: (1) 15-20 word premise explaining what happens when you leave "
            "20 free-will AI agents in an empty 6-biome 3D wilderness with zero laws, zero jobs, and only 4 farms, "
            "(2) the dramatic twist & real agent private thought, (3) crisp CTA to @SimulatingMinds."
        )
    )


class DocumentaryScript(BaseModel):
    episode_title: str
    thumbnail_line_1: str = "20 AI AGENTS."
    thumbnail_line_2: str = "ONLY 4 FARMS."
    thumbnail_line_3: str = "ZERO LAWS. WHO SURVIVES?"
    beats: list[BeatDraft]
    shorts: list[ShortDraft]


def _load_env(repo_root: Path) -> None:
    for p in (repo_root / "sim" / ".env", repo_root / ".env", repo_root.parent / ".env"):
        if p.exists():
            load_dotenv(p, override=False)


def _ffprobe_duration(path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        text=True,
    ).strip()
    return max(1.0, float(out))


def _wav_to_mp3(wav_path: Path, mp3_path: Path, bitrate: str = "160k") -> None:
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
            "-i",
            str(wav_path),
            "-codec:a",
            "libmp3lame",
            "-b:a",
            bitrate,
            str(mp3_path),
        ],
        check=True,
    )
    wav_path.unlink(missing_ok=True)


def _write_mono_wav(path: Path, samples: list[float]) -> None:
    peak = max((abs(s) for s in samples), default=1.0)
    scale = 0.92 / max(peak, 1e-6)
    pcm = bytearray()
    for s in samples:
        val = max(-1.0, min(1.0, s * scale))
        pcm += struct.pack("<h", int(val * 32767))
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(bytes(pcm))


def _write_stereo_wav(path: Path, left: list[float], right: list[float]) -> None:
    peak = max(max((abs(s) for s in left), default=1.0), max((abs(s) for s in right), default=1.0))
    scale = 0.88 / max(peak, 1e-6)
    pcm = bytearray()
    for l_s, r_s in zip(left, right):
        lv = max(-1.0, min(1.0, l_s * scale))
        rv = max(-1.0, min(1.0, r_s * scale))
        pcm += struct.pack("<hh", int(lv * 32767), int(rv * 32767))
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(bytes(pcm))


def synthesize_procedural_sound_pack(audio_dir: Path) -> None:
    """Synthesize 100% copyright-free Fern/Veritasium dark-synth score + SFX pack."""
    audio_dir.mkdir(parents=True, exist_ok=True)
    rng = random.Random(42)

    # 1. score_bed.mp3 — 160s seamless driving 108 BPM dark-synth tension pulse
    dur_s = 160.0
    n_score = int(dur_s * SAMPLE_RATE)
    left = [0.0] * n_score
    right = [0.0] * n_score
    # D-minor atmospheric arpeggio frequencies (D2, A2, F3, A3, E3, D3, C3, A2)
    arp = [73.42, 110.0, 174.61, 220.0, 164.81, 146.83, 130.81, 110.0]
    beat_sec = 60.0 / 108.0  # crisp driving 108 BPM
    step_sec = beat_sec / 2.0

    for i in range(n_score):
        t = i / SAMPLE_RATE
        # Seamless fade at very ends
        fade = 1.0
        if t < 1.0:
            fade = t / 1.0
        elif t > dur_s - 2.0:
            fade = max(0.0, (dur_s - t) / 2.0)

        # Tight sub-bass D1/D2 drone + muted rhythmic kick thump on quarter beats
        beat_t = t % beat_sec
        kick = 0.28 * math.sin(2.0 * math.pi * (95.0 * math.exp(-beat_t * 20.0) + 42.0) * beat_t) * math.exp(-beat_t * 14.0)
        lfo = 0.65 + 0.35 * math.sin(2.0 * math.pi * 0.12 * t)
        drone = (
            0.34 * math.sin(2.0 * math.pi * 36.71 * t)
            + 0.22 * math.sin(2.0 * math.pi * 73.42 * t + 0.2 * math.sin(0.7 * t))
            + 0.12 * math.sin(2.0 * math.pi * 110.0 * t)
        ) * lfo

        # Punchier pulsing analog bass/arp heartbeat
        step_idx = int(t / step_sec)
        step_t = t - step_idx * step_sec
        env = math.exp(-step_t * 13.0) * (1.0 - math.exp(-step_t * 160.0))
        note_f = arp[step_idx % len(arp)]
        pulse_l = 0.28 * env * (
            0.65 * math.sin(2.0 * math.pi * note_f * t)
            + 0.35 * math.sin(2.0 * math.pi * note_f * 2.0 * t)
        )
        pulse_r = 0.28 * env * (
            0.65 * math.sin(2.0 * math.pi * note_f * t + 0.35)
            + 0.35 * math.sin(2.0 * math.pi * note_f * 2.0 * t + 0.7)
        )

        # Airy sci-fi shimmer pad (D4 + F4 + A4 soft detuned)
        pad_swell = 0.5 + 0.5 * math.sin(2.0 * math.pi * 0.08 * t - 1.1)
        pad_l = 0.08 * pad_swell * (
            math.sin(2.0 * math.pi * 293.66 * t)
            + 0.7 * math.sin(2.0 * math.pi * 349.23 * t)
            + 0.5 * math.sin(2.0 * math.pi * 440.0 * t)
        )
        pad_r = 0.08 * pad_swell * (
            math.sin(2.0 * math.pi * 294.4 * t)
            + 0.7 * math.sin(2.0 * math.pi * 348.5 * t)
            + 0.5 * math.sin(2.0 * math.pi * 441.1 * t)
        )

        left[i] = (drone + kick + pulse_l + pad_l) * fade
        right[i] = (drone + kick + pulse_r + pad_r) * fade

    score_wav = audio_dir / "_tmp_score.wav"
    _write_stereo_wav(score_wav, left, right)
    _wav_to_mp3(score_wav, audio_dir / "score_bed.mp3", bitrate="128k")

    # 2. sfx_boom.mp3 — deep sub-bass impact drop (1.8s)
    n = int(1.8 * SAMPLE_RATE)
    s_boom = []
    phase = 0.0
    for i in range(n):
        t = i / SAMPLE_RATE
        freq = 110.0 * math.exp(-t * 3.8) + 34.0
        phase += 2.0 * math.pi * freq / SAMPLE_RATE
        env = math.exp(-t * 2.4) * (1.0 - math.exp(-t * 160.0))
        punch = math.exp(-t * 32.0) * (rng.uniform(-1, 1) * 0.25)
        s_boom.append(math.tanh((math.sin(phase) * 1.4 + punch) * env))
    _write_mono_wav(audio_dir / "_tmp_boom.wav", s_boom)
    _wav_to_mp3(audio_dir / "_tmp_boom.wav", audio_dir / "sfx_boom.mp3")

    # 3. sfx_whoosh.mp3 — filtered sci-fi air-sweep transition (0.95s)
    n = int(0.95 * SAMPLE_RATE)
    s_whoosh = []
    lp = 0.0
    for i in range(n):
        t = i / SAMPLE_RATE
        p = t / 0.95
        env = math.sin(math.pi * p) ** 1.7
        noise = rng.uniform(-1.0, 1.0)
        alpha = 0.02 + 0.24 * (math.sin(math.pi * p) ** 2)
        lp = lp + alpha * (noise - lp)
        sweep_tone = 0.22 * math.sin(2.0 * math.pi * (140.0 + 480.0 * p) * t)
        s_whoosh.append((lp * 1.6 + sweep_tone) * env)
    _write_mono_wav(audio_dir / "_tmp_whoosh.wav", s_whoosh)
    _wav_to_mp3(audio_dir / "_tmp_whoosh.wav", audio_dir / "sfx_whoosh.mp3")

    # 4. sfx_alert.mp3 — tense low sci-fi sonar warning double-pulse (1.6s)
    n = int(1.6 * SAMPLE_RATE)
    s_alert = []
    for i in range(n):
        t = i / SAMPLE_RATE
        p1 = math.exp(-((t - 0.18) ** 2) / 0.012)
        p2 = math.exp(-((t - 0.72) ** 2) / 0.028) * 0.85
        env = p1 + p2
        val = (
            0.7 * math.sin(2.0 * math.pi * 220.0 * t)
            + 0.35 * math.sin(2.0 * math.pi * 233.08 * t)  # minor-second tension
            + 0.25 * math.sin(2.0 * math.pi * 110.0 * t)
        ) * env
        s_alert.append(val)
    _write_mono_wav(audio_dir / "_tmp_alert.wav", s_alert)
    _wav_to_mp3(audio_dir / "_tmp_alert.wav", audio_dir / "sfx_alert.mp3")

    # 5. sfx_gavel.mp3 — resonant low slam + crisp metallic chime (1.1s)
    n = int(1.1 * SAMPLE_RATE)
    s_gavel = []
    for i in range(n):
        t = i / SAMPLE_RATE
        thud = math.sin(2.0 * math.pi * (120.0 * math.exp(-t * 14.0) + 55.0) * t) * math.exp(-t * 9.0)
        chime = (
            0.4 * math.sin(2.0 * math.pi * 587.33 * t)
            + 0.25 * math.sin(2.0 * math.pi * 880.0 * t)
        ) * math.exp(-t * 4.2)
        s_gavel.append(thud * 0.85 + chime * 0.45)
    _write_mono_wav(audio_dir / "_tmp_gavel.wav", s_gavel)
    _wav_to_mp3(audio_dir / "_tmp_gavel.wav", audio_dir / "sfx_gavel.mp3")

    # 6. sfx_conflict.mp3 — sharp dissonant tension sting (1.2s)
    n = int(1.2 * SAMPLE_RATE)
    s_conf = []
    for i in range(n):
        t = i / SAMPLE_RATE
        env = math.exp(-t * 3.1) * (1.0 - math.exp(-t * 200.0))
        val = (
            0.55 * math.sin(2.0 * math.pi * 146.83 * t)
            + 0.55 * math.sin(2.0 * math.pi * 207.65 * t)  # tritone tension!
            + 0.30 * math.sin(2.0 * math.pi * 415.3 * t)
        ) * env
        s_conf.append(math.tanh(val * 1.4))
    _write_mono_wav(audio_dir / "_tmp_conflict.wav", s_conf)
    _wav_to_mp3(audio_dir / "_tmp_conflict.wav", audio_dir / "sfx_conflict.mp3")

    # 7. sfx_tick.mp3 — crisp subtle UI telemetry click (0.12s)
    n = int(0.12 * SAMPLE_RATE)
    s_tick = []
    for i in range(n):
        t = i / SAMPLE_RATE
        env = math.exp(-t * 55.0)
        s_tick.append(math.sin(2.0 * math.pi * 1180.0 * t) * env * 0.7)
    _write_mono_wav(audio_dir / "_tmp_tick.wav", s_tick)
    _wav_to_mp3(audio_dir / "_tmp_tick.wav", audio_dir / "sfx_tick.mp3")


def _split_captions(text: str, duration_sec: float) -> list[dict]:
    """Split a narration beat into crisp 1-line subtitle chunks proportional to word length."""
    words = text.strip().split()
    if not words:
        return []
    chunks: list[str] = []
    cur: list[str] = []
    cur_len = 0
    for w in words:
        if cur and (cur_len + len(w) + 1 > 54 or len(cur) >= 9):
            chunks.append(" ".join(cur))
            cur = [w]
            cur_len = len(w)
        else:
            cur.append(w)
            cur_len += len(w) + (1 if cur_len else 0)
    if cur:
        chunks.append(" ".join(cur))

    weights = [max(4, len(c)) for c in chunks]
    tot_w = sum(weights)
    cursor = 0.05
    usable = max(0.5, duration_sec - 0.1)
    out = []
    for c, w in zip(chunks, weights):
        seg_d = usable * (w / tot_w)
        out.append({"startSec": round(cursor, 3), "endSec": round(cursor + seg_d, 3), "text": c})
        cursor += seg_d
    return out


def _pick_live_callouts(traces: list[dict], day_start: int, day_end: int, limit: int = 3) -> list[dict]:
    """Pick the spiciest real agent quotes/events during a day range for the on-screen live feed."""
    subset = [t for t in traces if day_start <= t["day"] <= day_end]
    if not subset:
        return []
    # Prioritize conflicts, deaths/starvation, enacted/rejected laws, landmarks, then vivid speeches
    def _rank(t: dict) -> tuple[float, int]:
        tool = t["action"]["tool"]
        out = t["outcome"]
        score = float(t.get("drama_score", 1.0))
        if tool == "take_or_dispute":
            score += 4.0
        elif "REJECTED" in out or "ENACTED" in out or "NO ARABLE" in out:
            score += 3.5
        elif tool == "build_structure" and t["action"].get("args", {}).get("kind") in (
            "farmstead", "bridge", "market", "town_hall", "dock", "watchtower"
        ):
            score += 2.2
        elif tool == "speak":
            score += 1.5
        return (-score, t["day"])

    ranked = sorted(subset, key=_rank)
    picked: list[dict] = []
    seen_agents: set[str] = set()
    for t in ranked:
        if len(picked) >= limit:
            break
        if t["agent_name"] in seen_agents and len(ranked) > limit * 2:
            continue
        seen_agents.add(t["agent_name"])
        tool = t["action"]["tool"]
        tag = (
            "CONFLICT"
            if tool == "take_or_dispute"
            else (
                "LAW VOTE"
                if tool in ("propose_institution", "vote_institution")
                else (
                    "BUILT"
                    if tool == "build_structure"
                    else ("TRADE" if tool == "trade_offer" else "LIVE QUOTE")
                )
            )
        )
        msg = t["action"].get("args", {}).get("message") or t["thought"]
        if tool == "build_structure":
            msg = t["outcome"]
        picked.append(
            {
                "day": t["day"],
                "agent": t["agent_name"],
                "model": t["model"],
                "tag": tag,
                "region": t["region"],
                "text": str(msg).replace("\n", " ").strip()[:135],
            }
        )
    return sorted(picked, key=lambda c: c["day"])


def _master_vo_mp3(raw_path: Path, out_path: Path) -> None:
    """Apply crisp YouTube broadcast vocal chain: slight tempo lift, presence EQ, compression, -15 LUFS."""
    af = (
        "atempo=1.06,"
        "highpass=f=85,"
        "equalizer=f=3600:width_type=q:width=1.4:g=3.0,"
        "acompressor=threshold=-18dB:ratio=3:attack=5:release=60,"
        "loudnorm=I=-15:TP=-1.5:LRA=8"
    )
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
            "-i",
            str(raw_path),
            "-af",
            af,
            "-codec:a",
            "libmp3lame",
            "-b:a",
            "160k",
            str(out_path),
        ],
        check=True,
    )
    raw_path.unlink(missing_ok=True)


def _synthesize_tts(client: OpenAI, text: str, out_path: Path, instructions: str) -> None:
    raw_path = out_path.with_name(f"_raw_{out_path.name}")
    try:
        with client.audio.speech.with_streaming_response.create(
            model="gpt-4o-mini-tts",
            voice="verse",
            input=text,
            instructions=instructions,
            response_format="mp3",
        ) as resp:
            resp.stream_to_file(raw_path)
    except Exception as exc:
        print(f"[tts] gpt-4o-mini-tts fallback to tts-1-hd ({type(exc).__name__}: {str(exc)[:100]})")
        with client.audio.speech.with_streaming_response.create(
            model="tts-1-hd",
            voice="echo",
            input=text,
            response_format="mp3",
        ) as resp:
            resp.stream_to_file(raw_path)
    _master_vo_mp3(raw_path, out_path)


def build_episode_audio(run_id: str, keep_shorts: bool = False) -> None:
    repo_root = Path(__file__).resolve().parent.parent
    _load_env(repo_root)
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        raise RuntimeError("OPENAI_API_KEY not found in .env")

    # Prefer curated data/<run_id>/, fallback to sim/runs/<run_id>/
    run_dir = repo_root / "data" / run_id
    if not run_dir.exists():
        run_dir = repo_root / "sim" / "runs" / run_id
    if not run_dir.exists():
        raise FileNotFoundError(f"Run '{run_id}' not found under data/ or sim/runs/")

    metrics = json.loads((run_dir / "metrics.json").read_text(encoding="utf-8"))
    mind_dives = json.loads((run_dir / "mind_dives.json").read_text(encoding="utf-8"))["mind_dives"]
    timeline = json.loads((run_dir / "world_timeline.json").read_text(encoding="utf-8"))
    traces = [
        json.loads(line)
        for line in (run_dir / "traces.jsonl").read_text(encoding="utf-8").splitlines()
        if line.strip()
    ]

    # Build rich factual chronicle including forensic death details & standout agent creations
    conflicts = [t for t in traces if t["action"]["tool"] == "take_or_dispute"]
    total_trades = sum(1 for t in traces if t["action"]["tool"] == "trade_offer")
    law_events = [
        t for t in traces
        if t["action"]["tool"] in ("propose_institution", "vote_institution")
        and any(k in t["outcome"] for k in ("PROPOSED", "ENACTED", "REJECTED"))
    ]
    farms = [s for s in timeline["days"][-1]["structures"] if s["kind"] == "farmstead"]
    landmarks = [
        s for s in timeline["days"][-1]["structures"]
        if s["kind"] in ("bridge", "town_hall", "market", "dock", "watchtower", "workshop", "signpost")
    ]
    deaths_forensic = []
    for a in timeline["days"][-1]["agents"]:
        if a["alive"]:
            continue
        name = a["name"]
        d_day = next(
            (d["day"] for d in timeline["days"] if not next(x for x in d["agents"] if x["name"] == name)["alive"]),
            None,
        )
        ag_t = [t for t in traces if t["agent_name"] == name]
        built = [f"{s['name']} ({s['kind']}, Day {s['builtDay']})" for s in timeline["days"][-1]["structures"] if s["builtBy"] == name]
        deaths_forensic.append(
            {
                "name": name,
                "death_day": d_day,
                "region": a["region"],
                "owned_farm": any(f["builtBy"] == name for f in farms),
                "built": built,
                "last_trace_id": ag_t[-1]["trace_id"] if ag_t else "",
                "last_thought": ag_t[-1]["thought"][:150] if ag_t else "",
                "last_outcome": ag_t[-1]["outcome"][:150] if ag_t else "",
            }
        )

    standout_traces = [
        {
            "trace_id": t["trace_id"],
            "day": t["day"],
            "agent": t["agent_name"],
            "tool": t["action"]["tool"],
            "thought": t["thought"][:150],
            "outcome": t["outcome"][:160],
        }
        for t in traces
        if t["trace_id"] in ("d14_aft_elena", "d16_aft_tessa", "d17_aft_tessa", "d14_aft_aria", "d14_aft_orla", "d14_aft_bram")
    ]

    shock_days = [
        {"day": d["day"], "shock": d["shock_event"], "alive": d["alive_count"]}
        for d in timeline["days"]
        if d["shock_event"] != "none"
    ]

    chronicle = {
        "run_id": run_id,
        "days_completed": metrics["days_completed"],
        "total_traces": metrics["total_traces"],
        "total_spend_usd": round(metrics["total_spend_usd"], 2),
        "router_breakdown": metrics["router_breakdown"],
        "final_alive": metrics["final_alive"],
        "deaths_forensic": deaths_forensic,
        "total_structures": metrics["total_structures"],
        "total_roads": metrics["total_roads"],
        "total_trades": total_trades,
        "institutions_proposed": metrics["institutions_proposed"],
        "institutions_enacted": metrics["institutions_enacted"],
        "final_gini": metrics["final_gini"],
        "regions_discovered": metrics["regions_discovered"],
        "farms_built": [{"name": f["name"], "by": f["builtBy"], "day": f["builtDay"], "region": f["region"]} for f in farms],
        "key_landmarks_and_signs": [
            {"name": l["name"], "kind": l["kind"], "by": l["builtBy"], "day": l["builtDay"], "region": l["region"], "sign": l.get("signText")}
            for l in landmarks[:22]
        ],
        "law_events": [{"day": t["day"], "agent": t["agent_name"], "outcome": t["outcome"][:150]} for t in law_events[:12]],
        "standout_traces": standout_traces,
        "conflicts_count": len(conflicts),
        "shock_days": shock_days,
        "mind_dives": [
            {
                "index": d["index"],
                "trace_id": d["trace_id"],
                "day": d["day"],
                "agent": d["agent_name"],
                "region": d["region"],
                "model": d["model"],
                "tool": d["action"]["tool"],
                "thought": d["thought"][:145],
                "outcome": d["outcome"][:145],
            }
            for d in mind_dives
        ],
    }

    client = OpenAI(api_key=api_key)
    print("[script] Authoring 15-beat (~5-min) Fern/Veritasium deep-dive script with gpt-6.2-sol...")
    script_resp = client.beta.chat.completions.parse(
        model="gpt-6.2-sol",
        reasoning_effort="low",
        max_completion_tokens=4500,
        messages=[
            {
                "role": "system",
                "content": (
                    "You are the lead documentary writer for @SimulatingMinds, crafting an engaging ~5-minute YouTube deep-dive "
                    "in the exact style of Veritasium, Fern, and Cleo Abram. Write lively, vivid, conversational, 100% factual narration "
                    "grounded ONLY in the provided simulation chronicle JSON. Never invent events that did not happen.\n\n"
                    "Produce EXACTLY 15 beats (each 36-50 spoken words so the full video runs ~4.5 to 5.5 minutes!) in this exact order:\n"
                    " 1. id='beat_00_hook', kind='hook', day_start=1, day_end=45 (Cold open teaser: 20 free-will AI agents, empty 6-biome 3D wilderness, only 4 farms allowed, 2 disasters, 6 died, private thoughts recorded!)\n"
                    " 2. id='beat_01_ai_models', kind='ai_models', day_start=1, day_end=45 (EXPLAIN WHICH AI WE USED: OpenAI's GPT-6.2 family — gpt-6.2-astra for deep crisis/law reasoning, gpt-6.2-sol for strategy & trades, gpt-6-luna for routine chores — dynamically routed by stakes for just $10.55 total!)\n"
                    " 3. id='beat_02_environment', kind='env_setup', day_start=1, day_end=45 (EXPLAIN ENVIRONMENT SETUP: a 240x240 6-biome 3D continent — rivers, golden plains, ore highlands, timberlands, harbor coast, alpine peaks — start equal with 4 food & 2 wood, ONLY 4 fertile farms allowed, plus Great Drought Days 14-19 and Freezing Storm Days 30-35 where unsheltered food cost doubles!)\n"
                    " 4. id='beat_03_observing', kind='observing', day_start=1, day_end=1 (EXPECTATIONS VS OBSERVING: be completely honest — zero forced jobs, zero scripted laws, no pre-baked expectation of utopia or war; we're just observing 20 autonomous minds and logging every perceived state, private thought, action, and outcome!)\n"
                    " 5. id='beat_04_landgrab', kind='timelapse', day_start=1, day_end=5 (ACT I — THE 72-HOUR LAND GRAB: 5 of 6 biomes mapped on Day 1, and within 72 hours Yara, Dax, Soren, and Elena grab all 4 farm plots, permanently locking 16 agents out of farming!)\n"
                    " 6. id='beat_05_dive1_dock', kind='mind_dive', dive_trace_id='d05_aft_quinn' (MIND DIVE #1: locked out of inland farms, Quinn sails south to Harbor Delta on Day 5 and builds Open Tide Dock with sign 'FREE MOORING • TRADE WELCOME'.)\n"
                    " 7. id='beat_06_deadlock', kind='timelapse', day_start=6, day_end=13 (ACT II — DEADLOCK & FIRST TOWN: Day 6 political deadlock — Maya proposes Basin Emergency Grain Reserve while farm owner Soren counters with a rival bill on the exact same day; meanwhile agents build shelters, Riverbank Watch, Dax's Sack Exchange, Flintbank Bridge, and Yara's 'ONE MEAL: ONE LOG' stall!)\n"
                    " 8. id='beat_07_dive2_maya', kind='mind_dive', dive_trace_id='d06_aft_maya' (MIND DIVE #2: Maya's chilling Day 6 warning — 'We have roofs enough, but Kira has an empty pantry and there are no farm plots left.')\n"
                    " 9. id='beat_08_drought', kind='crisis_drought', day_start=14, day_end=19 (ACT III — THE GREAT DROUGHT: Day 14 farms hit zero! Highlight crazy unscripted moves: Elena invents drought futures contracts asking Dax for 2 meals today in exchange for 3 future wheat, Aria begs Maya and Soren to merge their rival reserve bills, and Tessa writes 'the reserve is still a proposal, not a supper.')\n"
                    "10. id='beat_09_autopsy', kind='autopsy', day_start=17, day_end=20 (FORENSIC AUTOPSY — WHY 6 AGENTS DIED: break down the exact 3 reasons Tessa, Finn, Orla, Hugo, Bram, and Niko starved — zero of the 6 owned a farm while all 4 farm owners survived; the reserve vote stayed deadlocked; and public builders who built shelters & workshops ran out of food while desperation trades went unfilled!)\n"
                    "11. id='beat_10_dive3_tessa', kind='mind_dive', dive_trace_id='d17_aft_tessa' (MIND DIVE #3: zoom into Tessa's heartbreaking Day 17 final plea to Soren — offering to carry messages in exchange for a single meal, hours before she perished.)\n"
                    "12. id='beat_11_good_things', kind='timelapse', day_start=21, day_end=29 (ACT IV — DID THEY DEVELOP SOMETHING GOOD?: YES! The 14 survivors didn't turn violent — they built a booming 206-trade economy with posted price boards AND spontaneously invented honor-system community Supper Shelves with signs reading 'NEED SUPPER? TAKE ONE. CHALK -1.' and 'STONE BUYS WHEAT, NOT ENTRY'.)\n"
                    "13. id='beat_12_storm', kind='crisis_storm', day_start=30, day_end=35 (ACT V — THE FREEZING STORM PARADOX: Day 30 winter hits and unsheltered food cost doubles — yet ZERO agents die! The chilling paradox: the very shelters built by Orla, Niko, Hugo, and Bram before they starved saved all 14 survivors!)\n"
                    "14. id='beat_13_dive4_quinn', kind='mind_dive', dive_trace_id='d44_aft_quinn' (MIND DIVE #4: Day 44 — Quinn casts the deciding vote passing the Basin Emergency Grain Reserve with a sailor's pragmatism, 27 days too late for the six who died.)\n"
                    "15. id='beat_14_verdict', kind='verdict', day_start=36, day_end=45 (FINAL VERDICT: 14 survivors, 36 structures, 26 roads, 206 trades, 1 law, a clear wealth divide, $10.55 total cost across GPT-6.2 Astra/Sol/Luna, all 737 traces open-source on GitHub, and ask viewers what rules to test in Episode 2!)\n\n"
                    "Also return 3 Shorts entries (dive_index 0, 1, 2) if needed. Keep every spoken number natural (no 4-decimal Gini readings aloud)."
                ),
            },
            {
                "role": "user",
                "content": f"REAL SIMULATION CHRONICLE JSON:\n{json.dumps(chronicle, separators=(',', ':'))}",
            },
        ],
        response_format=DocumentaryScript,
    )
    doc_script = script_resp.choices[0].message.parsed
    if doc_script is None:
        raise RuntimeError("gpt-6.2-sol returned empty DocumentaryScript")

    audio_dir = repo_root / "studio" / "public" / "audio"
    audio_dir.mkdir(parents=True, exist_ok=True)

    print("[sfx] Synthesizing copyright-free Fern/Veritasium dark-synth score & SFX pack...")
    synthesize_procedural_sound_pack(audio_dir)

    tts_instructions = (
        "Speak with lively, gripping YouTube documentary energy in the style of Veritasium and Cleo Abram at peak suspense. "
        "Bright vocal dynamics, crisp enthusiastic pacing, sharp vocal punch on numbers and plot twists, "
        "real curiosity and rising urgency during crises — never flat, monotone, or sleepy."
    )

    dive_by_id = {d["trace_id"]: d for d in mind_dives}
    trace_by_id = {t["trace_id"]: t for t in traces}
    used_dive_ids: set[str] = set()

    def _resolve_dive(requested_id: str, min_day: int, max_day: int) -> dict:
        if requested_id in dive_by_id and requested_id not in used_dive_ids:
            used_dive_ids.add(requested_id)
            return dive_by_id[requested_id]
        if requested_id in trace_by_id and requested_id not in used_dive_ids:
            t = trace_by_id[requested_id]
            used_dive_ids.add(requested_id)
            return {
                "index": 99,
                "trace_id": t["trace_id"],
                "day": t["day"],
                "phase": t["phase"],
                "agent_id": t["agent_id"],
                "agent_name": t["agent_name"],
                "model": t["model"],
                "cognitive_tier": t["cognitive_tier"],
                "region": t["region"],
                "position": list(t["position"]),
                "drama_score": t["drama_score"],
                "perceived": t["perceived"],
                "thought": t["thought"],
                "action": t["action"],
                "outcome": t["outcome"],
            }
        # Fallback: best unused dive inside day window, or best unused overall
        in_win = [d for d in mind_dives if min_day <= d["day"] <= max_day and d["trace_id"] not in used_dive_ids]
        pick = in_win[0] if in_win else next((d for d in mind_dives if d["trace_id"] not in used_dive_ids), mind_dives[0])
        used_dive_ids.add(pick["trace_id"])
        return pick

    storyboard_beats: list[dict] = []
    cursor_frame = 0
    dive_windows = [(1, 6), (6, 13), (14, 20), (30, 45)]
    dive_counter = 0

    for beat in doc_script.beats:
        mp3_name = f"vo_{beat.id}.mp3"
        mp3_path = audio_dir / mp3_name
        print(f"[tts] Synthesizing {mp3_name}...")
        _synthesize_tts(client, beat.narration, mp3_path, tts_instructions)
        vo_dur = _ffprobe_duration(mp3_path)

        # Add clean breathing room; verdict beat appends extra 4.8s to showcase TelemetryOutro cleanly
        pad_before_frames = 10 if beat.kind != "hook" else 8
        pad_after_sec = (
            4.8
            if beat.kind == "verdict"
            else (1.0 if beat.kind in ("mind_dive", "autopsy", "ai_models", "env_setup") else 0.75)
        )
        dur_frames = pad_before_frames + int(math.ceil((vo_dur + pad_after_sec) * FPS))

        dive_obj = None
        if beat.kind == "mind_dive":
            w_lo, w_hi = dive_windows[min(dive_counter, len(dive_windows) - 1)]
            dive_counter += 1
            dive_obj = _resolve_dive(beat.dive_trace_id, w_lo, w_hi)
            day_start = dive_obj["day"]
            day_end = dive_obj["day"]
            focus_region = dive_obj["region"]
        else:
            day_start = max(1, min(metrics["days_completed"], beat.day_start))
            day_end = max(day_start, min(metrics["days_completed"], beat.day_end))
            focus_region = beat.focus_region

        # Frame-accurate SFX cues relative to beat start
        sfx_cues: list[dict] = []
        if beat.kind == "hook":
            sfx_cues.append({"offsetFrame": 0, "file": "audio/sfx_boom.mp3", "volume": 0.65})
            sfx_cues.append({"offsetFrame": 54, "file": "audio/sfx_whoosh.mp3", "volume": 0.45})
            sfx_cues.append({"offsetFrame": 102, "file": "audio/sfx_whoosh.mp3", "volume": 0.45})
            sfx_cues.append({"offsetFrame": 148, "file": "audio/sfx_boom.mp3", "volume": 0.55})
        elif beat.kind == "mind_dive":
            sfx_cues.append({"offsetFrame": 0, "file": "audio/sfx_whoosh.mp3", "volume": 0.55})
            is_conflict = dive_obj and (
                dive_obj["action"]["tool"] == "take_or_dispute"
                or dive_obj["trace_id"] == "d17_aft_tessa"
            )
            sfx_cues.append(
                {
                    "offsetFrame": 14,
                    "file": "audio/sfx_conflict.mp3" if is_conflict else "audio/sfx_gavel.mp3",
                    "volume": 0.50,
                }
            )
        elif beat.kind in ("crisis_drought", "crisis_storm"):
            sfx_cues.append({"offsetFrame": 0, "file": "audio/sfx_boom.mp3", "volume": 0.58})
            sfx_cues.append({"offsetFrame": 18, "file": "audio/sfx_alert.mp3", "volume": 0.42})
        elif beat.kind == "autopsy":
            sfx_cues.append({"offsetFrame": 0, "file": "audio/sfx_boom.mp3", "volume": 0.62})
            sfx_cues.append({"offsetFrame": 16, "file": "audio/sfx_conflict.mp3", "volume": 0.48})
        elif beat.kind in ("ai_models", "env_setup", "observing"):
            sfx_cues.append({"offsetFrame": 0, "file": "audio/sfx_whoosh.mp3", "volume": 0.42})
            sfx_cues.append({"offsetFrame": 18, "file": "audio/sfx_tick.mp3", "volume": 0.28})
        elif beat.kind == "verdict":
            sfx_cues.append({"offsetFrame": 0, "file": "audio/sfx_whoosh.mp3", "volume": 0.42})
            outro_offset = max(30, dur_frames - 165)
            sfx_cues.append({"offsetFrame": outro_offset, "file": "audio/sfx_boom.mp3", "volume": 0.50})
        else:
            sfx_cues.append({"offsetFrame": 0, "file": "audio/sfx_whoosh.mp3", "volume": 0.40})
            for t_off in (55, 130, 210):
                if t_off < dur_frames - 20:
                    sfx_cues.append({"offsetFrame": t_off, "file": "audio/sfx_tick.mp3", "volume": 0.24})

        callouts = (
            _pick_live_callouts(traces, day_start, day_end, limit=4)
            if beat.kind in ("timelapse", "crisis_drought", "crisis_storm")
            else []
        )

        storyboard_beats.append(
            {
                "id": beat.id,
                "kind": beat.kind,
                "chapterLabel": beat.chapter_label,
                "headline": beat.headline,
                "dayStart": day_start,
                "dayEnd": day_end,
                "focusRegion": focus_region,
                "startFrame": cursor_frame,
                "durationInFrames": dur_frames,
                "voDelayFrames": pad_before_frames,
                "voDurationSec": round(vo_dur, 3),
                "audioFile": f"audio/{mp3_name}",
                "narration": beat.narration,
                "captions": _split_captions(beat.narration, vo_dur),
                "sfxCues": sfx_cues,
                "callouts": callouts,
                "dive": dive_obj,
            }
        )
        cursor_frame += dur_frames

    out_json = repo_root / "studio" / "src" / "data" / "episode_storyboard.json"
    shorts_meta: list[dict] = []
    if keep_shorts and out_json.exists():
        prev_sb = json.loads(out_json.read_text(encoding="utf-8"))
        if prev_sb.get("shorts"):
            print("[tts] Preserving existing verified Shorts audio & metadata (--keep-shorts).")
            shorts_meta = prev_sb["shorts"]

    if not shorts_meta:
        for idx in range(3):
            draft = next((s for s in doc_script.shorts if s.dive_index == idx), None)
            dive_item = mind_dives[idx % len(mind_dives)]
            narration = (
                draft.narration
                if draft
                else f"Day {dive_item['day']}. {dive_item['agent_name']} had a secret plan: {dive_item['thought']} {dive_item['outcome']}"
            )
            hook_title = draft.hook_title if draft else f"Inside {dive_item['agent_name']}'s Move"
            short_mp3 = f"vo_short_{idx}.mp3"
            print(f"[tts] Synthesizing {short_mp3}...")
            _synthesize_tts(client, narration, audio_dir / short_mp3, tts_instructions)
            s_dur = _ffprobe_duration(audio_dir / short_mp3)
            s_frames = max(480, int(math.ceil((s_dur + 1.4) * FPS)))
            shorts_meta.append(
                {
                    "diveIndex": idx,
                    "hookTitle": hook_title,
                    "setupFrames": 135,
                    "envBadges": [
                        "20 FREE AI AGENTS",
                        "6-BIOME 3D WORLD",
                        "ZERO LAWS · ZERO JOBS",
                        "ONLY 4 FARMS ALLOWED",
                    ],
                    "audioFile": f"audio/{short_mp3}",
                    "voDurationSec": round(s_dur, 3),
                    "durationInFrames": s_frames,
                    "narration": narration,
                    "captions": _split_captions(narration, s_dur),
                }
            )

    storyboard = {
        "run_id": run_id,
        "fps": FPS,
        "episodeTitle": doc_script.episode_title,
        "thumbnailLines": [
            doc_script.thumbnail_line_1,
            doc_script.thumbnail_line_2,
            doc_script.thumbnail_line_3,
        ],
        "scoreFile": "audio/score_bed.mp3",
        "totalFrames": cursor_frame,
        "totalDurationSec": round(cursor_frame / FPS, 2),
        "beats": storyboard_beats,
        "shorts": shorts_meta,
    }

    out_json.write_text(json.dumps(storyboard, indent=2), encoding="utf-8")
    print(f"[done] Wrote {out_json} ({len(storyboard_beats)} beats, {cursor_frame} frames / {cursor_frame/FPS:.1f}s)")
    for b in storyboard_beats:
        print(
            f"  - {b['id']:22s} [{b['kind']:14s}] frames {b['startFrame']:4d}..{b['startFrame']+b['durationInFrames']:4d} "
            f"({b['durationInFrames']/FPS:4.1f}s) | {b['headline']}"
        )


def main() -> None:
    if len(sys.argv) < 2:
        print("Usage: python3 tools/build_episode_audio.py <run_id> [--keep-shorts]")
        sys.exit(1)
    keep_shorts = "--keep-shorts" in sys.argv[2:]
    build_episode_audio(sys.argv[1], keep_shorts=keep_shorts)


if __name__ == "__main__":
    main()
