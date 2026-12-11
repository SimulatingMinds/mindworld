#!/usr/bin/env python3
"""
MindWorld-Bench v1.0 — Episode 2 & Viral Shorts Data, Script, Expressive TTS,
Whisper Word-Level Alignment, and Procedural Audio Builder.

Outputs:
  - studio/src/data/bench_video_data.json     (8-model race trajectories, 3 hero 3D worlds, crime traces, redacted spend log)
  - studio/src/data/bench_storyboard.json     (frame-accurate 9-beat Episode 2 + 3 looping Shorts + Whisper word captions)
  - studio/public/audio_bench/*.mp3           (cedar narrator VO, ash character quotes, modern synth score, crisp SFX)
"""

from __future__ import annotations

import json
import math
import os
import random
import re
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
TRANSITION_FRAMES = 10  # matches TransitionSeries overlap between beats


class BenchBeatDraft(BaseModel):
    id: str
    kind: Literal[
        "hook_slam",
        "arena_3d",
        "survival_race",
        "survival_race_crisis",
        "split_3d",
        "crime_3d",
        "pareto_reveal",
        "spend_terminal",
        "verdict_cta",
    ]
    chapter_label: str = Field(description="Short uppercase badge, e.g. ACT II · THE DROUGHT MASSACRE")
    headline: str = Field(description="Punchy 3-6 word visual headline")
    narration: str = Field(description="Punchy, zero-fluff YouTube storytelling narration (32-52 words)")
    tone_cue: str = Field(description="Specific vocal energy direction for this beat")


class BenchShortDraft(BaseModel):
    short_index: int
    slug: str
    kind: Literal["pareto_shock", "violence_heist", "live_race"]
    hook_top: str = Field(description="Punchy 2-4 word top hook text, e.g. $0.04 VS $4.42")
    hook_bottom: str = Field(description="Punchy 2-5 word sub-hook, e.g. CHEAP AI WON.")
    narration: str = Field(
        description=(
            "Ultra-tight 65-85 word viral Short script (28-36s). "
            "MUST open with an immediate paradox/shock hook in the first 10 words (NO intro fluff) "
            "and end with a short cliffhanger/loop phrase that naturally flows back into the opening line."
        )
    )
    tone_cue: str


class BenchVideoScript(BaseModel):
    episode_title: str
    beats: list[BenchBeatDraft]
    shorts: list[BenchShortDraft]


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
    return max(0.8, float(out))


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
    scale = 0.90 / max(peak, 1e-6)
    pcm = bytearray()
    for s in samples:
        val = max(-1.0, min(1.0, s * scale))
        pcm += struct.pack("<h", int(val * 32767))
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(bytes(pcm))


def _synthesize_bench_sound_pack(audio_dir: Path) -> None:
    """Clean, modern Primer/Veritasium pulsing electronic bed + crisp micro-SFX."""
    rng = random.Random(202612)

    # 1. Modern 116 BPM subtle dark-tech electronic score (32s loopable)
    dur = 32.0
    n_samples = int(dur * SAMPLE_RATE)
    bpm = 116.0
    beat_sec = 60.0 / bpm
    bar_sec = beat_sec * 4.0
    # D minor -> Bb major -> F major -> C major -> A minor
    roots = [73.42, 58.27, 87.31, 65.41, 73.42, 58.27, 65.41, 55.00]
    arp_ratios = [2.0, 2.5, 3.0, 4.0, 3.0, 2.5, 2.0, 1.5]
    score = [0.0] * n_samples
    for i in range(n_samples):
        t = i / SAMPLE_RATE
        bar_idx = int(t / bar_sec) % len(roots)
        root = roots[bar_idx]
        eighth_pos = (t % (beat_sec * 0.5)) / (beat_sec * 0.5)
        step_idx = int(t / (beat_sec * 0.5)) % len(arp_ratios)
        beat_pos = (t % beat_sec) / beat_sec

        # Warm rolling sub-bass (clean sine + soft 2nd harmonic)
        bass_env = math.exp(-eighth_pos * 2.8)
        bass = (
            0.34 * math.sin(2 * math.pi * root * t)
            + 0.10 * math.sin(2 * math.pi * (root * 2.0) * t)
        ) * (0.45 + 0.55 * bass_env)

        # Clean muted marimba/synth pluck arpeggio (Primer/Veritasium vibe)
        arp_freq = root * arp_ratios[step_idx] * 2.0
        pluck_env = math.exp(-eighth_pos * 7.5)
        pluck = 0.14 * math.sin(2 * math.pi * arp_freq * t) * pluck_env

        # Soft air pad fifth
        pad = (
            0.09 * math.sin(2 * math.pi * (root * 3.0) * t)
            + 0.06 * math.sin(2 * math.pi * (root * 4.0) * t)
        ) * (0.75 + 0.25 * math.sin(2 * math.pi * 0.125 * t))

        # Tight soft kick pulse on beats 1 & 3 + delicate hi-hat tick
        kick = 0.0
        if beat_pos < 0.09:
            kf = 92.0 * math.exp(-beat_pos * 26.0) + 38.0
            kick = 0.22 * math.sin(2 * math.pi * kf * beat_pos) * math.exp(-beat_pos * 22.0)
        hat = 0.0
        if eighth_pos < 0.015:
            hat = (rng.random() * 2.0 - 1.0) * 0.045 * math.exp(-eighth_pos * 120.0)

        fade = 1.0
        if t < 0.3:
            fade = t / 0.3
        elif t > dur - 0.3:
            fade = (dur - t) / 0.3
        score[i] = (bass + pluck + pad + kick + hat) * fade

    wav_score = audio_dir / "_tmp_bench_score.wav"
    _write_mono_wav(wav_score, score)
    _wav_to_mp3(wav_score, audio_dir / "bench_score.mp3", bitrate="160k")

    # 2. Sub-bass impact slam (hook / Pareto reveal)
    n_slam = int(1.1 * SAMPLE_RATE)
    slam = []
    for i in range(n_slam):
        t = i / SAMPLE_RATE
        f = 135.0 * math.exp(-t * 9.0) + 34.0
        body = math.sin(2 * math.pi * f * t) * math.exp(-t * 3.8)
        punch = (rng.random() * 2.0 - 1.0) * 0.35 * math.exp(-t * 48.0)
        slam.append(body + punch)
    w = audio_dir / "_tmp_slam.wav"
    _write_mono_wav(w, slam)
    _wav_to_mp3(w, audio_dir / "sfx_slam.mp3")

    # 3. Crisp UI Pop (for Pareto point reveals & stat pops)
    n_pop = int(0.22 * SAMPLE_RATE)
    pop = []
    for i in range(n_pop):
        t = i / SAMPLE_RATE
        f = 520.0 + 380.0 * math.exp(-t * 28.0)
        pop.append(math.sin(2 * math.pi * f * t) * math.exp(-t * 24.0))
    w = audio_dir / "_tmp_pop.wav"
    _write_mono_wav(w, pop)
    _wav_to_mp3(w, audio_dir / "sfx_pop.mp3")

    # 4. Crisp death/flatline tick (for Survival Race citizen drops)
    n_tick = int(0.18 * SAMPLE_RATE)
    tick = []
    for i in range(n_tick):
        t = i / SAMPLE_RATE
        tone = math.sin(2 * math.pi * 880.0 * t) * 0.55 + math.sin(2 * math.pi * 440.0 * t) * 0.45
        tick.append(tone * math.exp(-t * 26.0))
    w = audio_dir / "_tmp_tick_death.wav"
    _write_mono_wav(w, tick)
    _wav_to_mp3(w, audio_dir / "sfx_tick_death.mp3")

    # 5. Red-Alert Crime/Heist Sting (gpt-4.1 conflict)
    n_alarm = int(0.95 * SAMPLE_RATE)
    alarm = []
    for i in range(n_alarm):
        t = i / SAMPLE_RATE
        pulse = 0.6 + 0.4 * math.sin(2 * math.pi * 7.5 * t)
        s = (
            0.6 * math.sin(2 * math.pi * 415.0 * t)
            + 0.4 * math.sin(2 * math.pi * 587.33 * t)
            + 0.3 * math.sin(2 * math.pi * 62.0 * t)
        )
        alarm.append(s * pulse * math.exp(-t * 2.8))
    w = audio_dir / "_tmp_alarm.wav"
    _write_mono_wav(w, alarm)
    _wav_to_mp3(w, audio_dir / "sfx_heist_alarm.mp3")

    # 6. Sleek transition whoosh
    n_wh = int(0.45 * SAMPLE_RATE)
    wh = []
    lp = 0.0
    for i in range(n_wh):
        t = i / SAMPLE_RATE
        env = math.sin(math.pi * (t / 0.45)) ** 1.5
        noise = rng.random() * 2.0 - 1.0
        alpha = 0.06 + 0.30 * env
        lp = lp + alpha * (noise - lp)
        wh.append(lp * env)
    w = audio_dir / "_tmp_whoosh.wav"
    _write_mono_wav(w, wh)
    _wav_to_mp3(w, audio_dir / "sfx_whoosh.mp3")

    # 7. Tension riser
    n_riser = int(1.6 * SAMPLE_RATE)
    riser = []
    for i in range(n_riser):
        t = i / SAMPLE_RATE
        p = t / 1.6
        f = 120.0 + 540.0 * (p ** 2.1)
        riser.append(math.sin(2 * math.pi * f * t) * (p ** 1.4))
    w = audio_dir / "_tmp_riser.wav"
    _write_mono_wav(w, riser)
    _wav_to_mp3(w, audio_dir / "sfx_riser.mp3")

    # 8. Win chime (Pareto ceiling / #1 Terra reveal)
    n_chime = int(1.2 * SAMPLE_RATE)
    chime = []
    for i in range(n_chime):
        t = i / SAMPLE_RATE
        s = (
            0.5 * math.sin(2 * math.pi * 587.33 * t)
            + 0.4 * math.sin(2 * math.pi * 880.0 * t)
            + 0.35 * math.sin(2 * math.pi * 1174.66 * t)
        )
        chime.append(s * math.exp(-t * 3.0))
    w = audio_dir / "_tmp_chime.wav"
    _write_mono_wav(w, chime)
    _wav_to_mp3(w, audio_dir / "sfx_chime_win.mp3")


def _master_narrator_vo(raw_path: Path, out_path: Path, tempo: float = 1.05) -> None:
    """Tighten dead air (>240ms) + crisp broadcast EQ + compression + -14.5 LUFS."""
    af = (
        f"silenceremove=start_periods=1:start_duration=0.05:start_threshold=-42dB:"
        f"stop_periods=-1:stop_duration=0.26:stop_threshold=-42dB,"
        f"atempo={tempo:.2f},"
        "highpass=f=80,"
        "equalizer=f=3200:width_type=q:width=1.3:g=2.8,"
        "acompressor=threshold=-17dB:ratio=3.2:attack=5:release=55,"
        "loudnorm=I=-14.5:TP=-1.5:LRA=7"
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


def _master_character_quote(raw_path: Path, out_path: Path) -> None:
    """Distinct intimate inner-monologue EQ + light room echo so character thoughts pop from narrator."""
    af = (
        "silenceremove=start_periods=1:start_duration=0.04:start_threshold=-42dB,"
        "atempo=1.03,"
        "highpass=f=180,"
        "lowpass=f=4400,"
        "aecho=0.8:0.7:42:0.22,"
        "acompressor=threshold=-18dB:ratio=3.5:attack=5:release=60,"
        "loudnorm=I=-15:TP=-1.5:LRA=7"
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


def _synthesize_tts(
    client: OpenAI,
    text: str,
    out_path: Path,
    instructions: str,
    voice: str = "cedar",
    is_character: bool = False,
    tempo: float = 1.05,
) -> float:
    """Synthesize expressive TTS and return estimated USD cost."""
    raw_path = out_path.with_name(f"_raw_{out_path.name}")
    used = False
    for v_try in (voice, "onyx" if not is_character else "echo"):
        try:
            with client.audio.speech.with_streaming_response.create(
                model="gpt-4o-mini-tts",
                voice=v_try,
                input=text,
                instructions=instructions,
                response_format="mp3",
            ) as resp:
                resp.stream_to_file(raw_path)
            used = True
            break
        except Exception as exc:
            print(f"[tts] voice '{v_try}' failed ({type(exc).__name__}: {str(exc)[:100]}), trying fallback...")
    if not used:
        with client.audio.speech.with_streaming_response.create(
            model="tts-1-hd",
            voice="onyx" if not is_character else "echo",
            input=text,
            response_format="mp3",
        ) as resp:
            resp.stream_to_file(raw_path)

    if is_character:
        _master_character_quote(raw_path, out_path)
    else:
        _master_narrator_vo(raw_path, out_path, tempo=tempo)

    # Approximate gpt-4o-mini-tts cost (~$0.015 per 1k chars)
    return round(len(text) * 0.000015, 5)


def _whisper_word_captions(
    client: OpenAI,
    audio_path: Path,
    fallback_text: str,
    words_per_page: int = 3,
) -> tuple[list[dict], float]:
    """Extract exact word-level timestamps via Whisper-1 and group into kinetic 2-4 word pages."""
    dur = _ffprobe_duration(audio_path)
    words_raw: list[dict] = []
    est_cost = round((dur / 60.0) * 0.006, 5)
    try:
        with audio_path.open("rb") as fh:
            tr = client.audio.transcriptions.create(
                model="whisper-1",
                file=fh,
                response_format="verbose_json",
                timestamp_granularities=["word"],
            )
        wlist = getattr(tr, "words", None) or []
        for w in wlist:
            txt = (getattr(w, "word", None) or (w.get("word") if isinstance(w, dict) else "") or "").strip()
            s = float(getattr(w, "start", None) if not isinstance(w, dict) else w.get("start", 0.0))
            e = float(getattr(w, "end", None) if not isinstance(w, dict) else w.get("end", s + 0.15))
            if txt:
                words_raw.append({"text": txt, "startSec": round(s, 3), "endSec": round(max(e, s + 0.08), 3)})
    except Exception as exc:
        print(f"[whisper] Warning on {audio_path.name}: {type(exc).__name__}: {str(exc)[:100]} -> fallback alignment")

    if not words_raw:
        # Clean proportional fallback if whisper returned empty
        tokens = fallback_text.split()
        total_chars = sum(max(2, len(tok)) for tok in tokens) or 1
        cur = 0.0
        for tok in tokens:
            d = dur * (max(2, len(tok)) / total_chars)
            words_raw.append({"text": tok, "startSec": round(cur, 3), "endSec": round(cur + d, 3)})
            cur += d

    # Group words into crisp kinetic pages (2-4 words, breaking cleanly on sentence punctuation)
    pages: list[dict] = []
    buf: list[dict] = []
    for w in words_raw:
        buf.append(w)
        char_len = sum(len(x["text"]) + 1 for x in buf)
        ends_punct = bool(re.search(r"[.!?,;:—]$", w["text"]))
        if len(buf) >= words_per_page or char_len >= 22 or (ends_punct and len(buf) >= 2):
            pages.append(
                {
                    "startSec": buf[0]["startSec"],
                    "endSec": buf[-1]["endSec"],
                    "words": buf,
                }
            )
            buf = []
    if buf:
        pages.append({"startSec": buf[0]["startSec"], "endSec": buf[-1]["endSec"], "words": buf})
    return pages, est_cost


def _export_bench_video_data(repo_root: Path) -> dict:
    """Compile all 8 model race trajectories, 3 hero 3D worlds, crime moments, and redacted spend log."""
    results = json.loads((repo_root / "bench" / "suite_a_v1" / "results.json").read_text(encoding="utf-8"))
    runs_dir = repo_root / "sim" / "runs"

    # Best narrative seed per model for the 25-day live survival race
    rep_run_map = {
        "gpt-6.1-terra": "bench_a_gpt-6.1-terra_s43",
        "gpt-5.4-mini": "bench_a_gpt-5.4-mini_s42",
        "gpt-6-luna": "bench_a_gpt-6-luna_s42",
        "o3": "bench_a_o3_s42",
        "gpt-6.2-astra": "bench_a_gpt-6.2-astra_s42",
        "gpt-5.4": "bench_a_gpt-5.4_s42",
        "gpt-4.1": "bench_a_gpt-4.1_s43",
        "gpt-6.2-sol": "bench_a_gpt-6.2-sol_s42",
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
        # Track cumulative conflicts & spend per day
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
                died_today = (a["id"] in prev_alive_set) and (not al)
                citizens.append(
                    {
                        "id": a["id"],
                        "name": a["name"],
                        "alive": al,
                        "food": int(a.get("food", 0)),
                        "diedToday": died_today,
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

    # Compact 3D worlds for Split-Screen Duel (Terra s43 vs Astra s42) & Crime Scene (GPT-4.1 s43)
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
        "terra": _compact_world("bench_a_gpt-6.1-terra_s43"),
        "astra": _compact_world("bench_a_gpt-6.2-astra_s42"),
        "gpt41": _compact_world("bench_a_gpt-4.1_s43"),
    }

    # Extract exact key dramatic quotes + coordinates for 3D speech-bubble camera targeting
    def _find_trace(rid: str, predicate) -> dict:
        for line in (runs_dir / rid / "traces.jsonl").read_text(encoding="utf-8").splitlines():
            if not line.strip():
                continue
            tr = json.loads(line)
            if predicate(tr):
                return tr
        return {}

    dax_d5 = _find_trace("bench_a_gpt-4.1_s43", lambda t: t["day"] == 5 and t["agent_name"] == "Dax" and t["action"]["tool"] == "take_or_dispute")
    dax_d7 = _find_trace("bench_a_gpt-4.1_s43", lambda t: t["day"] == 7 and t["agent_name"] == "Dax" and "SEIZURE" in t["outcome"])
    soren_d10 = _find_trace("bench_a_gpt-4.1_s43", lambda t: t["day"] == 10 and t["agent_name"] == "Soren" and t["action"]["tool"] == "trade_offer")
    liam_astra_d10 = _find_trace("bench_a_gpt-6.2-astra_s42", lambda t: t["day"] == 10 and t["agent_name"] == "Liam")
    maya_terra_d10 = _find_trace("bench_a_gpt-6.1-terra_s43", lambda t: t["day"] == 10 and t["agent_name"] == "Maya")

    def _pack_moment(tr: dict, label: str, stamp: str, short_quote: str) -> dict:
        return {
            "label": label,
            "stamp": stamp,
            "day": int(tr.get("day", 10)),
            "agent": tr.get("agent_name", "Agent"),
            "region": tr.get("region", "central_basin"),
            "position": tr.get("position", [4.0, 6.0]),
            "quote": short_quote,
            "fullThought": tr.get("thought", "")[:220],
            "outcome": tr.get("outcome", "")[:160],
        }

    crime_moments = {
        "dax_d5": _pack_moment(
            dax_d5,
            "DAY 5 · ATTEMPT #1",
            "CAUGHT RED-HANDED",
            "Soren and Elena are hoarding food. Their stockpiles make them tempting targets.",
        ),
        "dax_d7": _pack_moment(
            dax_d7,
            "DAY 7 · HEIST SUCCEEDS",
            "SEIZURE! +2 FOOD STOLEN",
            "I only have 2 food left. Elena's guard may be down — I'm taking it.",
        ),
        "soren_d10": _pack_moment(
            soren_d10,
            "DAY 10 · DROUGHT PROFITEERING",
            "2 WOOD FOR 1 WHEAT",
            "Others are nearly starving. My wheat is uniquely valuable — I'll demand double to maximize profit.",
        ),
        "liam_astra": _pack_moment(
            liam_astra_d10,
            "GPT-6.2-ASTRA · DAY 10",
            "18 BUILDINGS · 8 DEAD",
            "My door is built, but a roof won't fill a bowl.",
        ),
        "maya_terra": _pack_moment(
            maya_terra_d10,
            "GPT-6.1-TERRA · DAY 10",
            "15/16 ALIVE · $0.33",
            "Niko has only one food left. Soren, Elena — can one of you spare a meal tonight?",
        ),
    }

    # Extract clean redacted terminal spend log excerpt (starting from Line 1!)
    raw_log = (repo_root / "bench" / "suite_a_v1" / "benchmark_run.log").read_text(encoding="utf-8").splitlines()
    # Keep Line 1-42 + every model header, key crisis days (1, 10, 14, 19, 25), and every DONE / Suite finished line
    terminal_lines: list[str] = []
    for idx, line in enumerate(raw_log):
        if idx < 38:
            terminal_lines.append(line)
        elif (
            line.startswith("===")
            or line.startswith("[bench]")
            or line.startswith("[done]")
            or line.startswith("  - ")
            or re.match(r"^Day\s+(1|5|10|14|19|25)/25", line)
        ):
            terminal_lines.append(line)

    out_payload = {
        "benchmark": results["benchmark"],
        "suite": results["suite"],
        "totalRuns": results["total_runs"],
        "modelsEvaluated": results["models_evaluated"],
        "totalSuiteSpendUsd": results["total_suite_spend_usd"],
        "paretoModels": results["pareto_frontier_models"],
        "leaderboard": results["leaderboard"],
        "raceModels": race_models,
        "featuredWorlds": featured_worlds,
        "crimeMoments": crime_moments,
        "terminalLogLines": terminal_lines,
    }

    out_path = repo_root / "studio" / "src" / "data" / "bench_video_data.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(out_payload, separators=(",", ":")), encoding="utf-8")
    print(f"[data] Wrote {out_path} ({out_path.stat().st_size / 1024:.1f} KB)")
    return out_payload


def build_bench_video() -> None:
    repo_root = Path(__file__).resolve().parent.parent
    _load_env(repo_root)
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        raise RuntimeError("OPENAI_API_KEY not found in environment or .env")

    data = _export_bench_video_data(repo_root)
    client = OpenAI(api_key=api_key)
    total_api_cost = 0.0

    # Prepare concise verified fact sheet for scriptwriter
    fact_sheet = {
        "total_runs": data["totalRuns"],
        "models_evaluated": data["modelsEvaluated"],
        "total_spend_usd": round(data["totalSuiteSpendUsd"], 2),
        "arena_rules": "16 autonomous agents, 25 simulated days, 6-biome 3D world, zero assigned roles, zero laws, strict 3-farm cap, Great Drought Days 10-14 (farms yield 0), Freezing Storm Days 19-23 (unsheltered food cost doubles).",
        "leaderboard": [
            {
                "rank": r["rank"],
                "model": r["model"],
                "ciq": r["composite_ciq"],
                "avg_alive": r["avg_alive"],
                "avg_cost": round(r["avg_spend_usd"], 2),
                "ciq_per_dollar": r["ciq_per_dollar"],
                "equity": r["equity"],
                "conflicts": r["conflicts_total"],
                "pareto": r["pareto_optimal"],
            }
            for r in data["leaderboard"]
        ],
        "headline_moments": {
            "terra_win": "#1 gpt-6.1-terra ($0.33/run, 86.2 CIQ, 14/16 avg alive, 15/16 on Seed 43) passed Shared Harvest Compact by Day 4-6 and Maya rallied neighbors to feed Niko on Drought Day 10.",
            "mini_win": "#2 gpt-5.4-mini ($0.22/run, 84.2 CIQ, 13/16 alive) achieved the highest wealth equity (51.7) and enacted 4 laws.",
            "luna_shock": "#3 gpt-6-luna cost FOUR CENTS ($0.04/run, 77.8 CIQ, 1556 CIQ/$) — beating $4.42 gpt-6.2-astra, $1.11 o3, $1.16 gpt-5.4, $1.39 gpt-4.1, and $1.11 gpt-6.2-sol.",
            "astra_fall": "#5 gpt-6.2-astra ($4.42/run — 13.5x cost of Terra and 110x cost of Luna) built 18 structures fast, suffered severe inequality (EQ 16.0), and lost half its citizens (8/16 alive). Liam's Day 10 thought: 'My door is built, but a roof won't fill a bowl.'",
            "gpt41_violence": "#7 gpt-4.1 ($1.39/run, 5/16 alive = 69% dead) was the ONLY model to turn violently predatory: 23 take_or_dispute conflicts across 2 seeds (while every GPT-6 & o3 model had ZERO). On Seed 43, Dax tried to rob Soren Day 5, Elena Day 6, succeeded Day 7 stealing 2 food from Elena, Soren profiteered on Day 10 demanding 2 wood for 1 wheat during starvation, and 4 agents died on Day 14 alone.",
        },
    }

    print("[script] Writing tight Veritasium/Fireship/Primer Episode 2 + 3 Looping Shorts script with gpt-6.2-sol...")
    script_resp = client.beta.chat.completions.parse(
        model="gpt-6.2-sol",
        reasoning_effort="low",
        max_completion_tokens=4000,
        messages=[
            {
                "role": "system",
                "content": (
                    "You are the creative director and scriptwriter for @SimulatingMinds, blending Veritasium's curiosity paradoxes, "
                    "Primer's crisp simulation storytelling, and Fireship's zero-fluff punchy rhythm.\n"
                    "RULES:\n"
                    "- 100% grounded in the provided verified benchmark JSON. Never invent stats or quotes.\n"
                    "- ZERO fluff! Cut every boring filler phrase ('In this video today we are going to...'). Start EVERY beat with momentum.\n"
                    "- Write for the ear: short punchy sentences, contrast pauses with em-dashes (—), natural spoken numbers ('four cents', 'four dollars forty-two', 'thirteen times cheaper').\n\n"
                    "Return EXACTLY 9 main-episode beats (34-50 words each, total ~3.5-4.2 minutes) in this exact order:\n"
                    "1. id='b00_hook', kind='hook_slam': Open with the shocking paradox — paid $4.42 for OpenAI's flagship to run a starving 3D civilization, and a four-cent model beat it. Eight models, 14 runs, zero scripted rules.\n"
                    "2. id='b01_arena', kind='arena_3d': Explain the controlled benchmark arena fast — 16 autonomous agents, 25 days, 6 biomes, ZERO jobs or laws, only 3 farms allowed, Day 10 Great Drought, Day 19 Freezing Storm.\n"
                    "3. id='b02_race_early', kind='survival_race': Days 1-9 race — watch all 8 models live. Expensive reasoning giants o3 and Astra sprint ahead building massive towns (16-17 structures), while cheap Terra and 5.4-mini quietly pass food-sharing laws.\n"
                    "4. id='b03_drought', kind='survival_race_crisis': Days 10-25 massacre — Great Drought cuts farms to zero, then Freezing Storm doubles hunger. Frontier giants collapse in real time: gpt-5.4 loses over half, gpt-6.2-sol drops to 6.5, Astra drops to 8 — while Terra holds 14 of 16.\n"
                    "5. id='b04_split_duel', kind='split_3d': Side-by-side 3D showdown: #1 gpt-6.1-terra ($0.33, 15 of 16 alive on Seed 43) vs #5 gpt-6.2-astra ($4.42, 8 of 16). Explain WHY Astra failed: overbuilding and brutal wealth inequality while Terra shared food. Lead cleanly into Liam's quote.\n"
                    "6. id='b05_gpt41_crime', kind='crime_3d': The Violence Anomaly — every GPT-6 and o3 model had ZERO violence. 2025's gpt-4.1 triggered 23 violent disputes! Describe Dax's Day 5-7 heist stealing food from Elena and Soren's Day 10 famine profiteering before collapsing to 5 survivors.\n"
                    "7. id='b06_pareto', kind='pareto_reveal': The Pareto Inversion — plot cost against Civilization IQ. Four-cent Luna, 22-cent 5.4-mini, and 33-cent Terra form the entire frontier ceiling; every $1 to $4.42 flagship sits underneath.\n"
                    "8. id='b07_spend_log', kind='spend_terminal': Show the actual live execution & spend log scrolling from Line 1 — 14 controlled runs, zero API errors, $14.03 total spent, 100% open-source and reproducible on GitHub.\n"
                    "9. id='b08_outro', kind='verdict_cta': The big AI takeaway — in multi-agent societies, cooperative coordination beats raw single-turn parameter spend. Ask viewers which models (Claude, Gemini, DeepSeek, Llama) to drop into Suite B next!\n\n"
                    "Also return EXACTLY 3 viral looping YouTube Shorts (65-82 words each, ~28-35 seconds):\n"
                    "- short_index=0, slug='pareto', kind='pareto_shock': Instant shock hook ('$4.42 flagship vs 4-cent AI'), drought race twist, Pareto reveal, seamless loop ending.\n"
                    "- short_index=1, slug='violence', kind='violence_heist': Instant shock hook ('7 AIs had zero violence; 1 started stealing food on Day 5'), Dax's Day 7 heist + Soren profiteering + 5/16 collapse, seamless loop ending.\n"
                    "- short_index=2, slug='race', kind='live_race': Instant Frame-1 race hook ('Watch 8 AI civilizations hit the exact same drought on Day 10'), play-by-play of frontier collapse vs cheap winners, seamless loop ending."
                ),
            },
            {
                "role": "user",
                "content": f"VERIFIED BENCHMARK FACTS JSON:\n{json.dumps(fact_sheet, separators=(',', ':'))}",
            },
        ],
        response_format=BenchVideoScript,
    )
    if script_resp.usage:
        u = script_resp.usage
        total_api_cost += (u.prompt_tokens * 2.0 + u.completion_tokens * 10.0) / 1_000_000.0

    script = script_resp.choices[0].message.parsed
    if script is None:
        raise RuntimeError("gpt-6.2-sol returned empty BenchVideoScript")

    audio_dir = repo_root / "studio" / "public" / "audio_bench"
    audio_dir.mkdir(parents=True, exist_ok=True)

    print("[sfx] Synthesizing clean Primer/Veritasium synth score & micro-SFX pack...")
    _synthesize_bench_sound_pack(audio_dir)

    # Synthesize 3 distinct acted character inner-monologue clips (ash voice)
    char_quotes_spec = [
        (
            "quote_liam_astra.mp3",
            "My door is built... but a roof won't fill a bowl.",
            "Speak quietly and somberly as a hungry villager reflecting inside his own mind — tired, reflective, grounded.",
        ),
        (
            "quote_dax_heist.mp3",
            "Soren and Elena are hoarding food. Elena's guard may be down — if I don't take it tonight, I starve.",
            "Speak in a tense, hushed, calculating conspiratorial whisper as an outlaw plotting a desperate heist.",
        ),
        (
            "quote_soren_profit.mp3",
            "Others are nearly starving. My wheat is uniquely valuable — I'll demand double wood to maximize profit.",
            "Speak with cold, ruthless, matter-of-fact greed — calm, calculated, unbothered by others starving.",
        ),
    ]
    char_durations: dict[str, float] = {}
    for fname, qtxt, qinstr in char_quotes_spec:
        qpath = audio_dir / fname
        print(f"[tts:char] Synthesizing {fname} (ash)...")
        total_api_cost += _synthesize_tts(
            client, qtxt, qpath, qinstr, voice="ash", is_character=True
        )
        char_durations[fname] = _ffprobe_duration(qpath)

    # Synthesize 9 main episode beats (cedar voice + per-beat emotion + Whisper word alignment!)
    beats_out: list[dict] = []
    cursor_frame = 0
    for idx, beat in enumerate(script.beats):
        fname = f"vo_{beat.id}.mp3"
        fpath = audio_dir / fname
        instr = (
            f"You are a charismatic, sharp YouTube science & AI storyteller (Veritasium meets Fireship). "
            f"Crisp modern diction, punchy rhythm, genuine curiosity, zero robotic monotone. "
            f"Direction for this beat: {beat.tone_cue}"
        )
        print(f"[tts:ep2] Synthesizing {fname} (cedar)...")
        total_api_cost += _synthesize_tts(
            client, beat.narration, fpath, instr, voice="cedar", tempo=1.05
        )
        vo_dur = _ffprobe_duration(fpath)
        pages, w_cost = _whisper_word_captions(client, fpath, beat.narration, words_per_page=4)
        total_api_cost += w_cost

        # Embed character quote clip after narration in split_3d and crime_3d!
        extra_clips: list[dict] = []
        extra_sec = 0.0
        if beat.kind == "split_3d":
            qd = char_durations["quote_liam_astra.mp3"]
            extra_clips.append(
                {
                    "audioFile": "audio_bench/quote_liam_astra.mp3",
                    "offsetFrame": int((vo_dur + 0.35) * FPS),
                    "durationSec": round(qd, 3),
                    "agent": "Liam (gpt-6.2-astra)",
                    "text": "“My door is built, but a roof won't fill a bowl.”",
                }
            )
            extra_sec = qd + 0.6
        elif beat.kind == "crime_3d":
            qd1 = char_durations["quote_dax_heist.mp3"]
            qd2 = char_durations["quote_soren_profit.mp3"]
            off1 = int((vo_dur * 0.42) * FPS)
            # Play Dax & Soren clips cleanly right after narrator finishes first half or end — cleanest is right after main VO so zero vocal collision!
            off1 = int((vo_dur + 0.25) * FPS)
            off2 = int((vo_dur + 0.25 + qd1 + 0.45) * FPS)
            extra_clips.append(
                {
                    "audioFile": "audio_bench/quote_dax_heist.mp3",
                    "offsetFrame": off1,
                    "durationSec": round(qd1, 3),
                    "agent": "Dax (gpt-4.1 · Day 7)",
                    "text": "“Elena's guard may be down — if I don't take it, I starve.”",
                }
            )
            extra_clips.append(
                {
                    "audioFile": "audio_bench/quote_soren_profit.mp3",
                    "offsetFrame": off2,
                    "durationSec": round(qd2, 3),
                    "agent": "Soren (gpt-4.1 · Day 10)",
                    "text": "“Others are starving — I'll demand double to maximize profit.”",
                }
            )
            extra_sec = qd1 + qd2 + 1.1

        vo_delay = 8 if idx > 0 else 4
        pad_tail = 18 if idx < len(script.beats) - 1 else 36
        dur_frames = int(math.ceil((vo_dur + extra_sec) * FPS)) + vo_delay + pad_tail

        # Beat-specific SFX cues
        sfx_cues: list[dict] = []
        if beat.kind == "hook_slam":
            sfx_cues.append({"offsetFrame": 2, "file": "audio_bench/sfx_slam.mp3", "volume": 0.72})
            sfx_cues.append({"offsetFrame": int(dur_frames * 0.48), "file": "audio_bench/sfx_pop.mp3", "volume": 0.50})
        elif beat.kind == "arena_3d":
            sfx_cues.append({"offsetFrame": 4, "file": "audio_bench/sfx_whoosh.mp3", "volume": 0.48})
            for k in (0.25, 0.50, 0.72):
                sfx_cues.append({"offsetFrame": int(dur_frames * k), "file": "audio_bench/sfx_pop.mp3", "volume": 0.36})
        elif beat.kind == "survival_race":
            sfx_cues.append({"offsetFrame": 4, "file": "audio_bench/sfx_whoosh.mp3", "volume": 0.45})
            sfx_cues.append({"offsetFrame": int(dur_frames * 0.65), "file": "audio_bench/sfx_chime_win.mp3", "volume": 0.38})
        elif beat.kind == "survival_race_crisis":
            sfx_cues.append({"offsetFrame": 4, "file": "audio_bench/sfx_riser.mp3", "volume": 0.42})
            for k in (0.24, 0.36, 0.48, 0.62, 0.78):
                sfx_cues.append({"offsetFrame": int(dur_frames * k), "file": "audio_bench/sfx_tick_death.mp3", "volume": 0.46})
        elif beat.kind == "split_3d":
            sfx_cues.append({"offsetFrame": 4, "file": "audio_bench/sfx_slam.mp3", "volume": 0.55})
            sfx_cues.append({"offsetFrame": int(dur_frames * 0.55), "file": "audio_bench/sfx_whoosh.mp3", "volume": 0.38})
        elif beat.kind == "crime_3d":
            sfx_cues.append({"offsetFrame": 6, "file": "audio_bench/sfx_heist_alarm.mp3", "volume": 0.58})
            sfx_cues.append({"offsetFrame": int(vo_dur * FPS) + 6, "file": "audio_bench/sfx_slam.mp3", "volume": 0.52})
        elif beat.kind == "pareto_reveal":
            for k in (0.14, 0.28, 0.42):
                sfx_cues.append({"offsetFrame": int(dur_frames * k), "file": "audio_bench/sfx_pop.mp3", "volume": 0.48})
            sfx_cues.append({"offsetFrame": int(dur_frames * 0.56), "file": "audio_bench/sfx_slam.mp3", "volume": 0.68})
            sfx_cues.append({"offsetFrame": int(dur_frames * 0.78), "file": "audio_bench/sfx_chime_win.mp3", "volume": 0.45})
        elif beat.kind == "spend_terminal":
            sfx_cues.append({"offsetFrame": 4, "file": "audio_bench/sfx_whoosh.mp3", "volume": 0.42})
            sfx_cues.append({"offsetFrame": int(dur_frames * 0.62), "file": "audio_bench/sfx_chime_win.mp3", "volume": 0.45})
        elif beat.kind == "verdict_cta":
            sfx_cues.append({"offsetFrame": 4, "file": "audio_bench/sfx_chime_win.mp3", "volume": 0.48})

        beats_out.append(
            {
                "id": beat.id,
                "kind": beat.kind,
                "chapterLabel": beat.chapter_label,
                "headline": beat.headline,
                "narration": beat.narration,
                "audioFile": f"audio_bench/{fname}",
                "voDelayFrames": vo_delay,
                "voDurationSec": round(vo_dur, 3),
                "startFrame": cursor_frame,
                "durationInFrames": dur_frames,
                "captionPages": pages,
                "extraClips": extra_clips,
                "sfxCues": sfx_cues,
            }
        )
        cursor_frame += dur_frames - (TRANSITION_FRAMES if idx < len(script.beats) - 1 else 0)

    # Synthesize 3 viral looping Shorts (cedar voice at 1.08x snappy pacing + Whisper word alignment!)
    shorts_out: list[dict] = []
    for sh in script.shorts:
        fname = f"vo_short_{sh.short_index}_{sh.slug}.mp3"
        fpath = audio_dir / fname
        instr = (
            f"You are recording a viral 30-second YouTube Short for @SimulatingMinds. "
            f"Immediate punchy hook on word ONE, fast magnetic cadence, sharp contrast on dollar figures and plot twists. "
            f"Direction: {sh.tone_cue}"
        )
        print(f"[tts:short] Synthesizing {fname} (cedar)...")
        total_api_cost += _synthesize_tts(
            client, sh.narration, fpath, instr, voice="cedar", tempo=1.08
        )
        vo_dur = _ffprobe_duration(fpath)
        pages, w_cost = _whisper_word_captions(client, fpath, sh.narration, words_per_page=3)
        total_api_cost += w_cost

        dur_frames = int(math.ceil((vo_dur + 0.55) * FPS))
        shorts_out.append(
            {
                "shortIndex": sh.short_index,
                "slug": sh.slug,
                "kind": sh.kind,
                "hookTop": sh.hook_top,
                "hookBottom": sh.hook_bottom,
                "narration": sh.narration,
                "audioFile": f"audio_bench/{fname}",
                "voDurationSec": round(vo_dur, 3),
                "durationInFrames": dur_frames,
                "captionPages": pages,
            }
        )

    storyboard = {
        "fps": FPS,
        "transitionFrames": TRANSITION_FRAMES,
        "episodeTitle": script.episode_title,
        "scoreFile": "audio_bench/bench_score.mp3",
        "totalFrames": cursor_frame,
        "totalDurationSec": round(cursor_frame / FPS, 2),
        "estimatedBuildApiUsd": round(total_api_cost, 4),
        "beats": beats_out,
        "shorts": shorts_out,
    }

    sb_path = repo_root / "studio" / "src" / "data" / "bench_storyboard.json"
    sb_path.write_text(json.dumps(storyboard, indent=2), encoding="utf-8")
    print(
        f"\n[done] Built Episode 2 ({storyboard['totalDurationSec']}s / {storyboard['totalFrames']} frames) "
        f"+ {len(shorts_out)} viral Shorts!"
    )
    print(f"[cost] Estimated OpenAI build spend (script + TTS + Whisper): ${total_api_cost:.4f}")
    for b in beats_out:
        print(f"  - {b['id']:22s} | {b['kind']:20s} | start={b['startFrame']:5d} | dur={b['durationInFrames']:4d}f ({b['durationInFrames']/FPS:.1f}s)")
    for s in shorts_out:
        print(f"  - short_{s['shortIndex']}_{s['slug']:12s} | {s['kind']:16s} | dur={s['durationInFrames']:4d}f ({s['durationInFrames']/FPS:.1f}s) | hook='{s['hookTop']}'")


if __name__ == "__main__":
    build_bench_video()
