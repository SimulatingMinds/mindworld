# MindWorld

**What happens if you drop 20 free-will AI agents into an empty `240×240` 3D continent—with zero jobs, zero laws, zero currency, and zero buildings—and let them control how the world develops?**

Built in public by **[@SimulatingMinds](https://www.youtube.com/@SimulatingMinds)**. Every milestone is committed one feature at a time so you can follow along, inspect every `THOUGHT -> ACTION -> OUTCOME` causal trace, and suggest ideas via GitHub Issues!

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
- [x] **Commit 4 — Free-Will Cognitive Engine & Causal Trace Logger** *(this commit)*: Zero-forced-role Python simulation (`sim/mindworld_sim/`), fog-of-war region discovery, open-ended building/speech/trade/institution-voting tools, `traces.jsonl` causal logger, 3-tier GPT-6.2 Cognitive Router, `BudgetGuard` (`--max-usd` + `--resume`), and emergent analytics (`metrics.json` + `mind_dives.json`).
- [ ] **Commit 5 — Cinematic "Mind Dive" Video Renderer:** Wire real `world_timeline.json` + `mind_dives.json` straight into Remotion so the 3D camera swoops behind agents and renders live `THOUGHT -> ACTION -> OUTCOME` cards + emergent telemetry charts.
- [ ] **Commit 6 — Episode 1 Live GPT-6.2 Experiment:** Run the live GPT-6.2 civilization experiment, publish the complete raw open-source trace dataset, and release Episode 1 on [@SimulatingMinds](https://www.youtube.com/@SimulatingMinds).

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
```

### 2. 3D Video Studio (`studio/`, Node 20+)
```bash
cd studio
npm install
npm run dev              # Live Remotion 3D preview in browser
npm run render:town      # Render 10s Living Town flyover MP4
```
