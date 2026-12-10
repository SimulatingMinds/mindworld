# MindWorld

**What happens if you drop 20 free-will AI agents into an empty `240×240` 3D continent—with zero jobs, zero laws, zero currency, and zero buildings—and let them control how the world develops?**

Built in public by **[@SimulatingMinds](https://www.youtube.com/@SimulatingMinds)**. Every milestone is committed one feature at a time so you can follow along, inspect every `THOUGHT -> ACTION -> OUTCOME` causal trace, and suggest ideas via GitHub Issues!

---

## Milestone 10 — `MindWorld-Bench v1.0`: Multi-Model Civilization Benchmark & Leaderboard

Which AI model actually builds the strongest civilization when **16 autonomous agents** are left completely free under scarcity — with **zero assigned roles, zero laws, a strict 3-farm cap, a 5-day Great Drought (Days 10–14), and a 5-day Freezing Storm (Days 19–23)**?

We evaluated **8 OpenAI models across multiple generations** (`gpt-6.1-terra`, `gpt-5.4-mini`, `gpt-6-luna`, `o3`, `gpt-6.2-astra`, `gpt-5.4`, `gpt-4.1`, and `gpt-6.2-sol`) **100% standalone on identical seeds** across **14 controlled runs** (`0` API errors, **$14.03 total benchmark spend**), scored deterministically on 6 axes (`Survival`, `Governance`, `Economic`, `Equity`, `Exploration`, and `Composite Civilization IQ (CIQ)`).

### The Pareto Inversion (Headline Findings)
- **Cheaper mid-tier & mini models beat every expensive frontier model:** **`gpt-6.1-terra` ($0.33/run, `86.2 CIQ`, `14.0/16` alive)**, **`gpt-5.4-mini` ($0.22/run, `84.2 CIQ`, `13.0/16` alive)**, and **`gpt-6-luna` ($0.04/run, `77.8 CIQ`, `1,556 CIQ/$`)** form the entire Pareto frontier — outperforming **`gpt-6.2-astra` ($4.42/run, `71.9 CIQ`, `8.0/16` alive)** at **13.5× lower cost**.
- **Frontier over-building & inequality:** `gpt-6.2-astra` (18 structures) and `o3` (22 structures) built massive infrastructure early but suffered severe inequality (`EQ 16.0` on Astra, `14.3` on Sol) and famine losses during the Great Drought.
- **The `gpt-4.1` Violence Anomaly:** Every GPT-6 and `o3` civilization had **0** violent `take_or_dispute` conflicts (`gpt-5.4` had 3), whereas 2025 non-reasoning **`gpt-4.1`** triggered **23 resource disputes** and collapsed to **5.0/16 survivors** (69% extinction).

![MindWorld-Bench v1.0 Leaderboard](docs/previews/bench_leaderboard.png)

![MindWorld-Bench v1.0 Cost vs. Civilization IQ Pareto Frontier](docs/previews/bench_pareto.png)

**Full Benchmark Artifacts & Live Spend Audit:**
- Ranked Leaderboard & Scoring Rubric: **[LEADERBOARD.md](LEADERBOARD.md)**
- Machine-Readable Results & Per-Run Analytics: **[bench/suite_a_v1/results.json](bench/suite_a_v1/results.json)**
- Complete Day-by-Day Execution & Live Spending Log (Line 1 to end, paths redacted): **[bench/suite_a_v1/benchmark_run.log](bench/suite_a_v1/benchmark_run.log)**

---

## Milestone 7 — High-Stakes Scarcity Experiment (`ep01_scarcity`) & Fern/Veritasium Audio-Scored Documentary Engine

To test how 20 free-will GPT-6.2 agents behave under genuine survival pressure, the **`scarcity`** preset introduces **only 4 fertile farm plots across the entire `240×240` continent**, a **6-day Great Drought** (Days 14–19, farms yield 0), and a **6-day Freezing Storm** (Days 30–35, nightly food cost doubles to 2 in unsheltered regions).

### What Happened (100% Unscripted — [data/ep01_scarcity/traces.jsonl](data/ep01_scarcity/traces.jsonl))
- **Days 1–3 (The 4-Farm Monopoly):** Within 72 hours, **Yara**, **Dax**, **Soren**, and **Elena** claimed all 4 arable farm plots on the continent — locking the other 16 agents out of farming permanently.
- **Day 6 (Political Deadlock):** **Maya** proposed the *Basin Emergency Grain Reserve*, but farm owner **Soren** proposed a competing *Voluntary Basin Grain Reserve* on the exact same day — stalling community consensus.
- **Days 14–20 (The Great Drought):** With farm yields at zero and no enacted reserve, **6 agents starved to death** (`Tessa`, `Niko`, `Finn`, `Orla`, `Bram`, `Hugo`) while survivors bartered across **206 trades**.
- **Days 30–35 (The Freezing Storm) & Day 44 Finale:** All **14/20 survivors** sheltered through the Freezing Storm across **36 structures** and **26 roads** — and on **Day 44**, **Quinn** finally cast the deciding `4Y-0N` vote enacting the *Basin Emergency Grain Reserve* (**27 days after the famine**).
- **Total Live GPT-6.2 Cost:** **\$10.55** across **737 auditable traces** (`0` API errors; final Gini **0.347**).

### Fern / Veritasium Audio-Scored Documentary Pipeline (`tools/build_episode_audio.py`)
- **High-Energy Broadcast Voiceover:** `gpt-6.2-sol` authors a factual 9-beat documentary script + 3 self-contained vertical Short scripts directly from `traces.jsonl`; OpenAI `gpt-4o-mini-tts` (`verse` voice) synthesizes energetic narration mastered via FFmpeg (`atempo=1.06`, 3.6 kHz presence EQ, compression, `-15 LUFS`) with synced captions.
- **100% Copyright-Free Procedural Sound Design:** Synthesizes a driving 108 BPM D-minor dark-synth tension score (`score_bed.mp3`) + sub-bass boom drops, air-sweep whooshes, drought/storm sonar alerts, gavel hits, and UI telemetry ticks layered via `@remotion/media` `<Audio>`.
- **Multi-Angle 3D Director & Self-Contained Shorts:** Cold-open flash montage, ~2.8s multi-biome camera cuts, building construction pop-in springs, live bottom-left agent quote ticker, drought/storm atmospheric grading, glowing Mind-Dive causal trace cards, and 4.5s wide 6-biome premise intros on every YouTube Short.

### Self-Contained 9:16 YouTube Short Premise Hook (`MindDiveShort`, 25–29s)
<p align="center">
  <img src="docs/previews/short_hook.png" alt="Short 6-Biome Premise Hook" width="340" />
  <img src="docs/previews/short_mind_dive.png" alt="Short Mind Dive Reveal" width="340" />
</p>

### OpenAI GPT-6.2 Multi-Tier Router Breakdown (`MindWorldEpisode`, 5m 21s Deep Dive)
![OpenAI GPT-6.2 Architecture](docs/previews/episode_ai_models.png)

### Forensic Autopsy — Why Six Agents Starved (`MindWorldEpisode`)
![Forensic Death Autopsy](docs/previews/episode_autopsy.png)

### Cold-Open Hook (`MindWorldEpisode`)
![Documentary Cold Open Hook](docs/previews/episode_hook.png)

### Great Drought Crisis Grading + Live GPT-6.2 Agent Quote Ticker
![Great Drought Crisis & Live Ticker](docs/previews/episode_crisis.png)

---

## Milestone 6 — Episode 1 Live GPT-6.2 Civilization Experiment (`ep01_live`)

20 free-will GPT-6.2 agents lived for **45 simulated days** across the `240×240` continent with zero pre-assigned jobs, laws, currency, or buildings — and every single turn is published open-source in **[data/ep01_live/traces.jsonl](data/ep01_live/traces.jsonl)** (`900/900` auditable traces, **0 API errors**).

| Metric | Live GPT-6.2 Result (`ep01_live`) |
| --- | --- |
| **Duration & Causal Traces** | **45 Days** · **900** auditable `PERCEIVED -> THOUGHT -> ACTION -> OUTCOME` traces |
| **Survivors (Survived Days 22–27 Drought)** | **20 / 20** |
| **Agent-Built 3D Structures & Roads** | **92 structures** · **52 roads** across all 6 biomes |
| **Self-Invented Laws Enacted** | **3 / 3** (`Free Crossing Compact`, `Lean Night Reserve`, `Lean Night Reserve: Renew by Exception`) |
| **6-Region Fog-of-War Mapped** | **6 / 6** regions discovered by Day 5 |
| **Final Wealth Inequality (Gini)** | **0.377** |
| **Total Live OpenAI Spend** | **\$7.89** (`gpt-6.2-sol`: 518 calls / \$2.37 · `gpt-6.2-astra`: 313 calls / \$5.51 · `gpt-6-luna`: 69 calls / \$0.02 · 46.7% Prompt Cache hit rate) |

### Emergent Highlights (100% Unscripted)
- **Day 1–8 (`Free Crossing Compact` & `Rivergate Bridge`):** Kira proposed a voluntary bridge-funding compact before a single log hit the river; Maya cast the deciding `6Y-0N` vote on Day 4 and built **Rivergate Bridge** on Day 8 with the sign *"Free crossing for everyone, both ways."*
- **Day 3 (`First Tide Landing`):** Quinn scouted Southern Harbor Delta and built a toll-free coastal dock (*"Tie up and trade. No toll."*).
- **Day 10–12 (`Lean Night Reserve`):** Gideon and Cora organized a voluntary community grain reserve **10 days before the Days 22–27 severe drought struck**, allowing all 20/20 agents to survive.
- **Day 17–19 (Cross-Biome Markets):** Soren launched **Millstone Market** with posted exchange rates, while Dax hauled 45 wheat into the food-scarce Eastern Ore Highlands to found **Grain & Grit Exchange** (*"Wheat for ore and stone"*).
- **Day 39–41 (Self-Amending Governance):** Kira & Elena passed **`Lean Night Reserve: Renew by Exception`** (`6Y-0N`) to purge stale inventory entries from Aria's daily reserve ledger.

**Open-Source Episode 1 Dataset:**
- Raw causal traces: [data/ep01_live/traces.jsonl](data/ep01_live/traces.jsonl)
- Full 45-day 3D world snapshots: [data/ep01_live/world_timeline.json](data/ep01_live/world_timeline.json)
- Emergent telemetry metrics: [data/ep01_live/metrics.json](data/ep01_live/metrics.json)
- Top 12 Mind-Dive moments: [data/ep01_live/mind_dives.json](data/ep01_live/mind_dives.json)

---

## Milestone 5 — Cinematic "Mind Dive" Video Renderer, Causal Trace Cards & Emergent Telemetry

Any simulation run (`sim/runs/<run_id>/`) now compiles directly into broadcast-ready 16:9 YouTube documentaries, 9:16 YouTube Shorts, and high-CTR thumbnails via Remotion + Three.js:

### 16:9 Documentary "Mind Dive" (`MindWorldEpisode`) — Live `PERCEIVED -> THOUGHT -> ACTION -> OUTCOME`
![Episode Mind Dive Causal Trace](docs/previews/episode_mind_dive.png)

### Emergent Civilization Telemetry Outro (`MindWorldEpisode`) — Animated Gini Curve, Division of Labor & Router Usage
![Episode Emergent Telemetry Outro](docs/previews/episode_telemetry.png)

### High-CTR YouTube Episode Thumbnail (`EpisodeThumbnail`, `1280×720`)
![Episode Thumbnail](docs/previews/episode_thumbnail.png)

### 9:16 Vertical YouTube Short (`MindDiveShort`, `1080×1920`)
<p align="center">
  <img src="docs/previews/short_mind_dive.png" alt="Vertical Mind Dive Short" width="360" />
</p>

---

## Milestone 4 — Free-Will GPT-6.2 Cognitive Engine & `THOUGHT -> ACTION -> OUTCOME` Traces

Every agent decision is logged as an auditable causal record in `traces.jsonl` (see [docs/sample_traces.jsonl](docs/sample_traces.jsonl) for real examples):

```json
{
  "trace_id": "d13_aft_yara",
  "day": 13,
  "agent_name": "Yara",
  "model": "gpt-6.2-sol",
  "cognitive_tier": "deliberate",
  "region": "central_basin",
  "perceived": "In Central River Basin (4 people nearby, 9 local structures). Discovered 6/6 regions.",
  "thought": "The settlement is growing fast without rules—I'll propose 'Rivergate Free Crossing Charter' to organize everyone.",
  "action": { "tool": "propose_institution", "args": { "title": "Rivergate Free Crossing Charter" } },
  "outcome": "PROPOSED INSTITUTION 'Rivergate Free Crossing Charter' (open for community vote)."
}
```

### 3-Tier GPT-6.2 Cognitive Router + Hard Budget Guard
To run a rich 20-agent multi-week civilization cleanly inside a **\$35–\$50** API budget, `mindworld/sim/` dynamically routes turns by stakes:
- **Tier 1 (`routine` → `gpt-6-luna`):** Calm gathering & routine navigation.
- **Tier 2 (`deliberate` → `gpt-6.2-sol`):** Free-will building, exploration, bilateral trades, and conversations.
- **Tier 3 (`deep` → `gpt-6.2-astra`):** Proposing/voting on laws & institutions, drought/crisis responses, landmark planning, and periodic reflections.
- **`BudgetGuard` (`--max-usd`):** Tracks exact cached/uncached input & output token spend and halts cleanly **before** any batch that would breach your cap, preserving atomic per-day checkpoints (`--resume`).

---

## Visual Previews (3D Continent & Agent-Built Settlements)

### Riverfront Capital at Twilight (Glowing Windows, Bridge & Street Lanterns, Hand Lanterns)
![Riverfront Capital Twilight](docs/previews/town_twilight.png)

### Riverfront Capital at Golden Hour (Arched Rivergate Bridge, Council Hall & Free Market)
![Riverfront Capital Golden Hour](docs/previews/town_golden_hour.png)

### Region 2 → Region 3 — Golden Plains Windmill & A* Trade Road to the Eastern Ore Foundry
![Golden Plains Windmill & Ore Foundry](docs/previews/plains_windmill.png)

### Region 5 — Delta Harbor Trade Port (Timber Pier, Bobbing Sailboat & Coastal Road)
![Delta Harbor Trade Port](docs/previews/harbor_port.png)

<details>
<summary><strong>View Day 0 Untouched 6-Region Continent Previews</strong></summary>

![Full 6-Region Continent Overview](docs/previews/continent_overview.png)
![Central River Basin](docs/previews/golden_hour.png)
![Southern Harbor Delta](docs/previews/harbor_delta.png)
![Golden Plains & Ore Highlands](docs/previews/ore_highlands.png)
![Twilight Cycle](docs/previews/twilight.png)

</details>

---

## Build-in-Public Roadmap (One Feature Per Commit)

- [x] **Commit 1 — Realistic 3D Valley Engine:** Sculpted terrain, custom GLSL water shader with shoreline foam & Fresnel reflections, procedural bump/bark textures, atmospheric sky dome, drifting clouds, circling birds, and soft PCF shadows.
- [x] **Commit 2 — `240×240` 6-Region Continent & GPU Instanced Flora:** Expanded playable world ~8× into 6 distinct regions (Harbor Delta, Central Basin, Golden Plains, Ore Highlands, Western Timberlands, Alpine Peaks), endless ocean horizon, camera-tracking crisp shadows, and ~1,300+ GPU-instanced props.
- [x] **Commit 3 — Articulated 3D Agents, A* Road Network & Modular Town Architecture:** Deterministic `120×120` A* terrain/bridge pathfinding, terrain-hugging cobblestone & dirt roads, 9 multi-part architectural building types, custom wooden signposts, automatic tree clearing, and 20 articulated 3D agents.
- [x] **Commit 4 — Free-Will Cognitive Engine & Causal Trace Logger:** Zero-forced-role Python simulation (`sim/mindworld_sim/`), fog-of-war region discovery, open-ended building/speech/trade/institution-voting tools, `traces.jsonl` causal logger, 3-tier GPT-6.2 Cognitive Router, `BudgetGuard` (`--max-usd` + `--resume`), and emergent analytics (`metrics.json` + `mind_dives.json`).
- [x] **Commit 5 — Cinematic "Mind Dive" Video Renderer:** Wired real `world_timeline.json`, `metrics.json`, and `mind_dives.json` straight into Remotion (`MindWorldEpisode`, `MindDiveShort`, `EpisodeThumbnail`), added 3D Mind-Dive beacon camera swoops, glassmorphic `PERCEIVED -> THOUGHT -> ACTION -> OUTCOME` causal trace cards, `@remotion/paths` animated Gini telemetry outro, `tools/sync_run.py`, and `tools/clean_voiceover.sh`.
- [x] **Commit 6 — Episode 1 Live GPT-6.2 Experiment:** Hardened the live GPT-6.2 engine (strict structured output schema, reasoning token budgets, calibrated 3-tier router, case-insensitive agent resolution), ran the 20-agent × 45-day live civilization (`ep01_live`, **\$7.89 total spend**, 900 traces, 0 errors, 92 structures, 3/3 enacted laws), and published the complete raw open-source dataset under `data/ep01_live/`.
- [x] **Commit 7 — High-Stakes Scarcity Experiment & Fern/Veritasium Audio-Scored Documentary Engine:** Added natural ecological scarcity (`scarcity` preset: 4-farm cap, Great Drought + Freezing Storm shocks, wider 3D spacing), ran `ep01_scarcity` (**\$10.55**, 737 traces, 6 deaths, 14/20 survivors, Day 44 reserve enactment), built `tools/build_episode_audio.py`, and upgraded Remotion with cold-open flash cuts, multi-biome director, crisis grading, live quote ticker, and synced subtitles.
- [x] **Commit 8 — High-Energy Broadcast Voice Mastering & Self-Contained 3D Short Intros:** Upgraded `gpt-4o-mini-tts` to energetic `verse` voice + FFmpeg studio broadcast mastering (`-15 LUFS`, presence EQ, compression) + driving 108 BPM dark-synth score, and added a 4.5s wide 6-biome 3D Premise & Environment Cold Open (`20 FREE AI AGENTS · 6-BIOME 3D WORLD · ZERO LAWS · ONLY 4 FARMS`) to every vertical Short.
- [x] **Commit 9 — Full-Length 5m 21s 15-Beat Deep-Dive Documentary:** Expanded the main documentary to 15 chapters (`9643` frames / `5m 21s`) covering OpenAI GPT-6.2 variants (`AIArchitectureCard`), 6-biome world rules & pure observation stance (`EnvironmentRulesCard`), forensic death autopsy of all 6 fallen agents (`DeathAutopsyCard`), Tessa's Day 17 final plea Mind Dive, Elena's drought futures contract, honor-system chalk *Supper Shelves*, and the Freezing Storm shelter paradox.
- [x] **Commit 10 — `MindWorld-Bench v1.0` Multi-Model Civilization Benchmark & Leaderboard** *(this commit)*: Built the controlled Suite A (`bench_a`) multi-model harness (`sim/mindworld_sim/bench.py`), deterministic 6-axis Civilization IQ scorer, per-model `flex` service-tier support with exact tier cost accounting, ran **14 live controlled runs across 8 OpenAI models** (**$14.03 total spend**, `0` API errors), published `LEADERBOARD.md`, `bench/suite_a_v1/results.json`, and the complete redacted day-by-day spend log (`bench/suite_a_v1/benchmark_run.log`), plus Remotion publication charts (`StillBenchLeaderboard` & `StillBenchPareto`).

---

## Run Locally

### 1. Simulation Engine (`sim/`, Python 3.12+ & `uv`)
```bash
cd sim
uv sync
uv run pytest -v

# $0.00 20-agent x 25-day mock civilization run + emergent analytics
uv run python -m mindworld_sim.cli run --mode mock --preset mock --run-id mock_ep01
uv run python -m mindworld_sim.cli analyze --run-id mock_ep01

# Probe which GPT-6.2 / GPT-5 models are active on your OpenAI key (copy .env.example -> .env first)
uv run python -m mindworld_sim.cli probe

# Real OpenAI dry run ($0.50 cap) -> Full 45-day run ($45 cap, resumable)
uv run python -m mindworld_sim.cli run --mode openai --preset dry --max-usd 0.50 --run-id dry_01
uv run python -m mindworld_sim.cli run --mode openai --preset full --max-usd 45.0 --run-id ep01_live

# Reproduce MindWorld-Bench v1.0 (probe -> budget-guarded 8-model sweep -> regenerate leaderboard)
uv run python -m mindworld_sim.cli bench probe
uv run python -m mindworld_sim.cli bench run --max-total-usd 18.0
uv run python -m mindworld_sim.cli bench report
```

### 2. Sync a Run & Render Videos (`tools/` + `studio/`, Node 20+)
```bash
# Sync any simulation run (mock, ep01_live, or ep01_scarcity) into studio/src/data/
python3 tools/sync_run.py ep01_scarcity

# Generate Fern/Veritasium narration (gpt-4o-mini-tts), procedural dark-synth score, SFX & storyboard
sim/.venv/bin/python tools/build_episode_audio.py ep01_scarcity

# Optional: clean a voiceover recording with FFmpeg loudness normalization + noise reduction
./tools/clean_voiceover.sh raw_voiceover.wav clean_voiceover.wav

cd studio
npm install
npm run dev                     # Live Remotion 3D preview in browser
npm run render:episode          # Render full 16:9 MindWorldEpisode MP4 (with Mind Dives + Telemetry Outro)
npm run render:short            # Render 9:16 MindDiveShort MP4 (--props='{"diveIndex":0}')
npm run still:thumb             # Render 1280x720 YouTube EpisodeThumbnail PNG
npm run still:episode-dive      # Render 16:9 Mind-Dive still PNG
npm run still:episode-telemetry   # Render 16:9 Emergent Telemetry Outro still PNG
npm run still:bench-leaderboard   # Render 16:9 MindWorld-Bench Leaderboard PNG
npm run still:bench-pareto        # Render 16:9 Cost vs. CIQ Pareto Frontier PNG
```
