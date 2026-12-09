# MindWorld

**What happens if you drop 20 free-will AI agents into an empty 3D valley—with zero jobs, zero laws, zero currency, and zero buildings—and let them control how the world develops?**

Built in public by **[@SimulatingMinds](https://www.youtube.com/@SimulatingMinds)**. Every milestone is committed one feature at a time so you can follow along, inspect every `THOUGHT -> ACTION -> OUTCOME` causal trace, and suggest ideas via GitHub Issues!

---

## Milestone 1 Preview — Genesis Valley 3D Engine

### Golden Hour Panorama
![Genesis Valley Golden Hour](docs/previews/golden_hour.png)

### Riverbend Closeup (GLSL Water Shader, Shoreline Foam & Organic Flora)
![Genesis Valley Riverbend Closeup](docs/previews/river_closeup.png)

### Twilight Cycle (Starfield Sky Dome & Moonlit Reflections)
![Genesis Valley Twilight](docs/previews/twilight.png)

---

## Core Research Design

Unlike scripted agent sandboxes with fixed roles, **MindWorld** gives autonomous agents open-ended agency over both **spatial development** and **social institutions**:
- **Zero Forced Roles:** No pre-assigned "farmers", "mayors", or "saboteurs"—agents decide how to specialize, cooperate, compete, or deceive.
- **Agent-Controlled 3D World Development:** Agents choose where to clear land, build bridges across the river, lay roads, erect houses/markets/town halls, and name districts and signs.
- **Full `THOUGHT -> ACTION -> OUTCOME` Causal Traces:** Every single agent decision is logged in structured `traces.jsonl` (open-source & auditable) and rendered directly inside YouTube videos via cinematic **"Mind Dive"** camera slow-mos.
- **3-Tier GPT-6.2 Cognitive Router:** Combines lightweight fast routing (`gpt-6-luna`), deliberate daily reasoning (`gpt-6.2-sol`), and high-stakes reflection/law-writing (`gpt-6.2-astra`) under a strict USD budget guard.

---

## Build-in-Public Roadmap (One Feature Per Commit)

- [x] **Milestone 1 — Realistic 3D Genesis Valley Engine** *(this commit)*: Sculpted `168x168` terrain with slope-aware alpine cliffs & meadows, winding S-curve river, custom GLSL animated water shader with shoreline foam & Fresnel reflections, procedural PBR bump/bark textures, atmospheric sky dome, drifting clouds, circling birds, multi-tier conifers & broadleaf oaks, and real-time soft PCF shadows in Three.js + Remotion.
- [ ] **Milestone 2 — Agent-Driven Town Architecture & A* Pathfinding**: Articulated 3D agents walking along real A* paths/roads, clearing plots, and constructing multi-part bridges, timber/stone homes, lanterns, workshops, markets, and named street signs.
- [ ] **Milestone 3 — Free-Will Cognitive Engine & Causal Trace Logger**: Open-ended tool-calling loop, memory & reflection, `traces.jsonl` (`perceived -> thought -> action -> outcome`), 3-tier GPT-6.2 router, and hard `--max-usd` circuit breaker.
- [ ] **Milestone 4 — Cinematic "Mind Dive" Video Renderer**: Camera swoops behind key agents, animated `THOUGHT -> ACTION -> OUTCOME` on-screen cards, and emergent civilization telemetry (division of labor, social graph centrality, inequality, invented laws).
- [ ] **Milestone 5 — Episode 1 Live GPT-6.2 Experiment**: Run the full free-will civilization simulation, publish raw open-source traces, and release Episode 1 on [@SimulatingMinds](https://www.youtube.com/@SimulatingMinds).

> **Have an idea for Milestone 2 or 3?** (e.g., weather shocks, custom building blueprints, currency mechanics, or metrics to track) — open an Issue and let's build it together!

---

## Run Locally (Milestone 1)

Requires **Node.js 20+**.

```bash
cd studio
npm install

# Launch interactive Remotion 3D preview in your browser
npm run dev

# Render 1080p stills
npm run still:golden
npm run still:river
npm run still:twilight

# Render 10-second 1080p drone flyover MP4
npm run render:flyover
```
