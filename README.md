# MindWorld

**What happens if you drop 20 free-will AI agents into an empty `240×240` 3D continent—with zero jobs, zero laws, zero currency, and zero buildings—and let them control how the world develops?**

Built in public by **[@SimulatingMinds](https://www.youtube.com/@SimulatingMinds)**. Every milestone is committed one feature at a time so you can follow along, inspect every `THOUGHT -> ACTION -> OUTCOME` causal trace, and suggest ideas via GitHub Issues!

---

## Milestone 2 Preview — `240×240` 6-Region Continent

### Full 6-Region Continent Overview
![Full 6-Region Continent Overview](docs/previews/continent_overview.png)

### Region 1 — Central River Basin (Starting Capital Zone)
![Central River Basin](docs/previews/golden_hour.png)

### Region 5 — Southern Harbor Delta (Coastal Bay & Beaches)
![Southern Harbor Delta](docs/previews/harbor_delta.png)

### Regions 2 & 3 — Golden Plains Meeting the Eastern Ore Highlands
![Golden Plains & Ore Highlands](docs/previews/ore_highlands.png)

### Twilight Cycle (Starfield & Glowing Eastern Ore Ridges)
![Twilight Cycle](docs/previews/twilight.png)

---

## The 6 Discoverable Regions (Natural Economic Geography)

| Region | Geography & Resources | Emergent Civilization Role |
| :--- | :--- | :--- |
| **1. Central River Basin** | Wide terraced meadows straddling the winding river & stepping-stone ford | Starting settlement, bridges, central market, council plaza |
| **2. Golden Plains** | Broad rolling sunlit grasslands & sparse meadow oaks (East) | Agricultural estates, granaries, windmills, rival farming town |
| **3. Eastern Ore Highlands** | Terraced rocky mesas with iron, stone & glowing gold seams (Northeast) | Mining outpost — scarce food creates natural trade routes with the Plains |
| **4. Western Timberlands** | Dense rolling pine & oak forests (West) | Lumber camps, frontier cabins, hidden trails |
| **5. Southern Harbor Delta** | Wide turquoise coastal bay, golden beaches, sea stacks & open ocean (South) | Docks, fishing piers, coastal trade port |
| **6. Northern Alpine Peaks** | Snow-capped granite range & secluded glacial headwater lake (North) | Natural northern boundary & dramatic mountain pass |

---

## Core Research Design

- **Zero Forced Roles:** No pre-assigned "farmers", "mayors", or "saboteurs"—agents decide how to specialize, cooperate, trade, govern, or deceive.
- **Agent-Controlled 3D Development:** Agents choose where to clear land, build bridges across the river, lay roads, erect houses/markets/docks/town halls, and name districts and signs.
- **Full `THOUGHT -> ACTION -> OUTCOME` Causal Traces:** Every decision is logged in structured `traces.jsonl` (open-source & auditable) and rendered directly inside YouTube videos via cinematic **"Mind Dive"** camera slow-mos.
- **3-Tier GPT-6.2 Cognitive Router:** Combines fast routing (`gpt-6-luna`), deliberate daily reasoning (`gpt-6.2-sol`), and high-stakes reflection/law-writing (`gpt-6.2-astra`) under a strict USD budget guard.

---

## Build-in-Public Roadmap (One Feature Per Commit)

- [x] **Commit 1 — Realistic 3D Valley Engine:** Sculpted terrain, custom GLSL water shader with shoreline foam & Fresnel reflections, procedural bump/bark textures, atmospheric sky dome, drifting clouds, circling birds, and soft PCF shadows.
- [x] **Commit 2 — `240×240` 6-Region Continent & GPU Instanced Flora** *(this commit)*: Expanded playable world ~8× into 6 distinct regions (Harbor Delta, Central Basin, Golden Plains, Ore Highlands, Western Timberlands, Alpine Peaks), endless ocean horizon, camera-tracking crisp shadows, and ~1,300+ GPU-instanced trees/rocks/reeds/crystals rendering in ~17 draw calls.
- [ ] **Commit 3 — Articulated 3D Agents, A* Road Network & Modular Town Architecture:** Walking agents navigating real A* paths/roads, clearing plots, and building timber/stone bridges, glowing night houses, docks, workshops, markets, lanterns, and custom named signs.
- [ ] **Commit 4 — Free-Will Cognitive Engine & Causal Trace Logger:** Open-ended tool-calling loop, memory & reflection, `traces.jsonl` (`perceived -> thought -> action -> outcome`), 3-tier GPT-6.2 router, and hard `--max-usd` circuit breaker.
- [ ] **Commit 5 — Cinematic "Mind Dive" Video Renderer:** Camera swoops behind key agents, animated `THOUGHT -> ACTION -> OUTCOME` on-screen cards, and emergent telemetry (division of labor, social graph centrality, inequality, invented laws).
- [ ] **Commit 6 — Episode 1 Live GPT-6.2 Experiment:** Run the full free-will civilization simulation, publish raw open-source traces, and release Episode 1 on [@SimulatingMinds](https://www.youtube.com/@SimulatingMinds).

> **Have an idea for Commit 3 or 4?** Open an Issue and let's build it together!

---

## Run Locally

Requires **Node.js 20+**.

```bash
cd studio
npm install

# Launch interactive Remotion 3D preview in your browser
npm run dev

# Render 1080p stills
npm run still:overview
npm run still:golden
npm run still:harbor
npm run still:highlands
npm run still:twilight

# Render 12-second 1080p multi-region drone flyover MP4
npm run render:flyover
```
