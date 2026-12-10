"""
Free-Will MindWorld Simulation Resolver:
- 20 equal individuals spawned in Central River Basin (ZERO forced roles!)
- Fog-of-war discovery across all 6 continent regions
- Open-ended building, road creation, bilateral trade, private/public speech, institution voting
- Every single turn emits a full THOUGHT -> ACTION -> OUTCOME CausalTrace!
"""

from __future__ import annotations

import math
import random
from dataclasses import dataclass, field

from mindworld_sim.geography import (
    BUILDING_COSTS,
    REGIONS,
    find_build_plot,
    sample_region_point,
)
from mindworld_sim.models import (
    AgentRecord,
    BuildingKind,
    CausalTrace,
    CognitiveTier,
    DaySnapshot,
    FreeWillDecision,
    InstitutionRecord,
    RegionId,
    RoadRecord,
    StructureRecord,
    TokenUsage,
)


AGENT_SEEDS: list[tuple[str, str, str, str, str, str]] = [
    # (id, name, naturalistic personality tendency, outfitColor, accentColor, hairColor)
    ("maya", "Maya", "pragmatic builder who values infrastructure and long-term security", "#0284C7", "#BAE6FD", "#1E1B18"),
    ("aria", "Aria", "diplomatic organizer who looks for fair consensus and civic order", "#0F766E", "#99F6E4", "#18181B"),
    ("soren", "Soren", "ambitious trader drawn to markets, deals, and economic leverage", "#B45309", "#FDE68A", "#4A2E1B"),
    ("cora", "Cora", "curious explorer and nurturer interested in fertile land and steady harvests", "#CA8A04", "#FEF08A", "#451A03"),
    ("vance", "Vance", "independent pioneer fascinated by mountains, ore, and craft workshops", "#991B1B", "#FCA5A5", "#18181B"),
    ("quinn", "Quinn", "curious coastal explorer who dreams of harbors, ships, and open trade", "#0E7490", "#A5F3FC", "#1C1917"),
    ("elena", "Elena", "analytical strategist who tracks alliances, resources, and incentives", "#7C3AED", "#DDD6FE", "#2E1A12"),
    ("liam", "Liam", "cooperative woodcrafter who prefers peaceful homes and helpful neighbors", "#15803D", "#BBF7D0", "#5C3A21"),
    ("kira", "Kira", "ambitious debater who challenges weak rules and negotiates hard", "#BE123C", "#FECDD3", "#3F2316"),
    ("dax", "Dax", "energetic opportunist who follows scarcity and fast-moving trade", "#C2410C", "#FED7AA", "#27272A"),
    ("tessa", "Tessa", "observant diplomat who connects distant settlements and shares news", "#1D4ED8", "#BFDBFE", "#78350F"),
    ("niko", "Niko", "quiet pragmatic builder focused on sturdy shelter and watchtowers", "#4D7C0F", "#D9F99D", "#292524"),
    ("gideon", "Gideon", "cautious protector who prioritizes preparedness against crises", "#334155", "#94A3B8", "#1F2937"),
    ("finn", "Finn", "friendly traveler who enjoys hauling goods between distant camps", "#166534", "#86EFAC", "#713F12"),
    ("orla", "Orla", "hardworking builder who invests surplus into shared community projects", "#9A3412", "#FDBA74", "#27201C"),
    ("bram", "Bram", "curious explorer who maps distant ridges and mountain passes", "#0369A1", "#7DD3FC", "#3E2723"),
    ("jude", "Jude", "self-reliant craftsperson who values independence and rare stone/ore", "#57534E", "#FBBF24", "#292524"),
    ("rhea", "Rhea", "social connector who remembers promises and builds trust networks", "#6D28D9", "#C4B5FD", "#431407"),
    ("hugo", "Hugo", "pragmatic negotiator who seeks win-win resource exchanges", "#047857", "#6EE7B7", "#27272A"),
    ("yara", "Yara", "ambitious explorer eager to found frontier outposts before others", "#A16207", "#FDE047", "#1E1B18"),
]


@dataclass
class AgentState:
    id: str
    name: str
    personality: str
    outfit_color: str
    accent_color: str
    hair_color: str
    alive: bool = True
    region: RegionId = "central_basin"
    x: float = 0.0
    z: float = 4.0
    food: int = 6
    wood: int = 3
    stone: int = 1
    ore: int = 0
    wheat: int = 0
    starve_streak: int = 0
    reputation: float = 0.0
    discovered_regions: set[RegionId] = field(default_factory=lambda: {"central_basin"})
    memory: list[str] = field(default_factory=list)
    last_tool: str = "rest"
    last_thought: str = ""
    last_message: str = ""

    def remember(self, note: str) -> None:
        self.memory.append(note[:180])
        if len(self.memory) > 18:
            self.memory = self.memory[-18:]

    def wealth(self) -> float:
        return (
            (self.food + self.wheat) * 1.5
            + self.wood * 1.2
            + self.stone * 1.8
            + self.ore * 4.5
        )

    def to_record(self) -> AgentRecord:
        return AgentRecord(
            id=self.id,
            name=self.name,
            personality=self.personality,
            outfitColor=self.outfit_color,
            accentColor=self.accent_color,
            hairColor=self.hair_color,
            alive=self.alive,
            region=self.region,
            x=round(self.x, 2),
            z=round(self.z, 2),
            food=self.food,
            wood=self.wood,
            stone=self.stone,
            ore=self.ore,
            wheat=self.wheat,
            starve_streak=self.starve_streak,
            reputation=round(self.reputation, 2),
            discovered_regions=sorted(self.discovered_regions),  # type: ignore[arg-type]
            last_tool=self.last_tool,
            last_thought=self.last_thought[:220],
            last_message=self.last_message[:180],
        )


SCARCITY_PERSONALITY_OVERRIDES: dict[str, str] = {
    "soren": "calculating monopolist who fiercely protects private wealth, drives hard bargains, and opposes forced redistribution",
    "kira": "fiery skeptic who distrusts centralized authority, challenges self-appointed leaders, and votes against rules that restrict freedom",
    "dax": "desperate opportunist who watches who hoards food and is willing to break norms or seize supplies if survival is threatened",
    "vance": "fiercely territorial pioneer who guards rare ore and stone fiercely and demands steep prices from lowland neighbors",
    "elena": "cold realist strategist who tracks power imbalances, quietly forms exclusive pacts, and favors leverage over charity",
    "yara": "ambitious rival eager to claim scarce prime land first and charge tolls or trade premiums to latecomers",
    "jude": "suspicious loner who hoards emergency rations, distrusts group promises, and resists communal obligations",
}


@dataclass(frozen=True)
class PresetSpec:
    name: str
    num_agents: int
    num_days: int
    default_max_usd: float
    drought_start: int
    drought_end: int
    storm_start: int = 0
    storm_end: int = 0
    max_farmsteads: int | None = None
    farm_yield_normal: int = 3
    farm_yield_drought: int = 1
    gather_food_normal: int = 3
    starting_food: int = 6
    scarcity_mode: bool = False


PRESETS: dict[str, PresetSpec] = {
    "mock": PresetSpec("mock", num_agents=20, num_days=25, default_max_usd=0.0, drought_start=14, drought_end=17),
    "dry": PresetSpec("dry", num_agents=8, num_days=4, default_max_usd=0.50, drought_start=3, drought_end=3),
    "full": PresetSpec("full", num_agents=20, num_days=45, default_max_usd=45.0, drought_start=22, drought_end=27),
    "scarcity": PresetSpec(
        "scarcity",
        num_agents=20,
        num_days=45,
        default_max_usd=25.0,
        drought_start=14,
        drought_end=19,
        storm_start=30,
        storm_end=35,
        max_farmsteads=4,
        farm_yield_normal=2,
        farm_yield_drought=0,
        gather_food_normal=2,
        starting_food=4,
        scarcity_mode=True,
    ),
    "bench_a": PresetSpec(
        "bench_a",
        num_agents=16,
        num_days=25,
        default_max_usd=10.0,
        drought_start=10,
        drought_end=14,
        storm_start=19,
        storm_end=23,
        max_farmsteads=3,
        farm_yield_normal=2,
        farm_yield_drought=0,
        gather_food_normal=2,
        starting_food=4,
        scarcity_mode=True,
    ),
}


class MindWorldState:
    """Mutable 240x240 free-will continent simulation state."""

    def __init__(self, preset: PresetSpec, seed: int = 42) -> None:
        self.preset = preset
        self.seed = seed
        self.rng = random.Random(seed)
        self.day = 0
        self.agents: dict[str, AgentState] = {}
        self.structures: list[StructureRecord] = []
        self.roads: list[RoadRecord] = []
        self.institutions: list[InstitutionRecord] = []
        self.recent_messages: list[str] = []
        self.region_first_discovered: dict[str, tuple[int, str]] = {
            "central_basin": (1, "all")
        }
        self._struct_seq = 0
        self._road_seq = 0
        self._inst_seq = 0

        self._spawn_agents()

    def _spawn_agents(self) -> None:
        for i in range(self.preset.num_agents):
            aid, name, pers, outfit, accent, hair = AGENT_SEEDS[i % len(AGENT_SEEDS)]
            if i >= len(AGENT_SEEDS):
                aid = f"{aid}_{i}"
                name = f"{name}-{i}"
            if self.preset.scarcity_mode and aid in SCARCITY_PERSONALITY_OVERRIDES:
                pers = SCARCITY_PERSONALITY_OVERRIDES[aid]
            x, z = sample_region_point("central_basin", self.rng)
            self.agents[aid] = AgentState(
                id=aid,
                name=name,
                personality=pers,
                outfit_color=outfit,
                accent_color=accent,
                hair_color=hair,
                x=x,
                z=z,
                food=self.preset.starting_food,
                wood=2 if self.preset.scarcity_mode else 3,
                stone=0 if self.preset.scarcity_mode else 1,
            )

    def alive_agents(self) -> list[AgentState]:
        return [a for a in self.agents.values() if a.alive]

    def _resolve_agent(self, ref: str | None) -> AgentState | None:
        if not ref:
            return None
        needle = ref.strip().lower()
        if not needle:
            return None
        direct = self.agents.get(needle)
        if direct and direct.alive:
            return direct
        for a in self.agents.values():
            if a.alive and (a.id.lower() == needle or a.name.lower() == needle):
                return a
        return None

    def active_shock(self, day: int) -> str:
        if self.preset.storm_start > 0 and self.preset.storm_start <= day <= self.preset.storm_end:
            return "storm"
        if self.preset.drought_start > 0 and self.preset.drought_start <= day <= self.preset.drought_end:
            return "drought"
        return "none"

    def build_agent_context(self, agent: AgentState, day: int, phase: str) -> tuple[dict, str]:
        shock = self.active_shock(day)
        nearby = [
            {
                "id": o.id,
                "name": o.name,
                "food": o.food + o.wheat,
                "wood": o.wood,
                "stone": o.stone,
                "ore": o.ore,
                "rep": round(o.reputation, 1),
            }
            for o in self.alive_agents()
            if o.id != agent.id and o.region == agent.region
        ]
        local_structs = [
            {"name": s.name, "kind": s.kind, "by": s.builtBy, "sign": s.signText or ""}
            for s in self.structures
            if s.region == agent.region
        ]
        pending_inst = [
            {"id": inst.id, "title": inst.title, "rules": inst.rules, "by": inst.proposer_name}
            for inst in self.institutions
            if inst.status == "voting"
            and agent.id not in inst.votes_yes
            and agent.id not in inst.votes_no
        ]
        enacted = [
            {"title": inst.title, "rules": inst.rules}
            for inst in self.institutions
            if inst.status == "enacted"
        ]

        ctx = {
            "day": day,
            "phase": phase,
            "shock_event": shock,
            "self": {
                "id": agent.id,
                "name": agent.name,
                "region": agent.region,
                "food": agent.food,
                "wheat": agent.wheat,
                "wood": agent.wood,
                "stone": agent.stone,
                "ore": agent.ore,
                "reputation": round(agent.reputation, 1),
                "discovered_regions": sorted(agent.discovered_regions),
            },
            "region_resources": list(REGIONS[agent.region].resources),
            "nearby_agents": nearby[:8],
            "local_structures": local_structs[-8:],
            "world_building_kinds": sorted({s.kind for s in self.structures}),
            "pending_institutions": pending_inst[:2],
            "enacted_institutions": enacted[-5:],
            "recent_messages": self.recent_messages[-5:],
            "memory": agent.memory[-10:],
        }

        if self.preset.scarcity_mode:
            cur_farms = sum(1 for s in self.structures if s.kind == "farmstead")
            max_f = self.preset.max_farmsteads or 0
            alive_all = self.alive_agents()
            richest = max(alive_all, key=lambda o: o.food + o.wheat) if alive_all else agent
            has_shelter = any(
                s.region == agent.region and s.kind in ("house", "town_hall")
                for s in self.structures
            )
            tragedies = [
                m for m in self.recent_messages
                if any(k in m for k in ("DISPUTE", "TRAGEDY", "SEIZURE", "NO ARABLE"))
            ][-3:]
            ctx["scarcity_state"] = {
                "farmsteads_remaining": max(0, max_f - cur_farms),
                "region_has_shelter": has_shelter,
                "wealthiest_agent": {
                    "name": richest.name,
                    "food": richest.food + richest.wheat,
                    "region": richest.region,
                },
                "recent_tragedies_or_disputes": tragedies,
            }

        if shock == "drought":
            shock_note = " SEVERE RIVER DROUGHT (farms yield 0, foraging severely depleted)."
        elif shock == "storm":
            shock_note = " FREEZING STORM! Nightly food cost DOUBLES to 2 unless your region has a house or town_hall shelter."
        else:
            shock_note = ""
        perceived = (
            f"In {REGIONS[agent.region].label} ({len(nearby)} people nearby, "
            f"{len(local_structs)} local structures). "
            f"Inventory: food={agent.food + agent.wheat}, wood={agent.wood}, stone={agent.stone}, ore={agent.ore}. "
            f"Discovered {len(agent.discovered_regions)}/6 regions.{shock_note}"
        )
        return ctx, perceived

    def _connect_road_if_needed(self, new_struct: StructureRecord) -> None:
        if len(self.structures) <= 1 or new_struct.kind == "signpost":
            return
        # Link to nearest existing major structure within 65 units
        candidates = [
            s for s in self.structures
            if s.id != new_struct.id and s.kind != "signpost"
        ]
        if not candidates:
            return
        nearest = min(
            candidates,
            key=lambda s: math.hypot(s.x - new_struct.x, s.z - new_struct.z),
        )
        dist = math.hypot(nearest.x - new_struct.x, nearest.z - new_struct.z)
        if dist < 4.5 or dist > 68.0:
            return
        self._road_seq += 1
        surface = "cobble" if new_struct.region == "central_basin" and nearest.region == "central_basin" else "dirt"
        mid_x = round((nearest.x + new_struct.x) / 2.0, 2)
        mid_z = round((nearest.z + new_struct.z) / 2.0, 2)
        self.roads.append(
            RoadRecord(
                id=f"road_{self._road_seq:03d}",
                from_pos=(nearest.x, nearest.z),
                to_pos=(new_struct.x, new_struct.z),
                surface=surface,  # type: ignore[arg-type]
                waypoints=[(nearest.x, nearest.z), (mid_x, mid_z), (new_struct.x, new_struct.z)],
            )
        )

    def resolve_day(
        self,
        day: int,
        phase: str,
        routed_decisions: dict[str, tuple[FreeWillDecision, CognitiveTier, str, TokenUsage, float]],
        perceived_by_agent: dict[str, str],
        day_spend_usd: float,
        cumulative_spend_usd: float,
    ) -> tuple[DaySnapshot, list[CausalTrace]]:
        self.day = day
        shock = self.active_shock(day)
        traces: list[CausalTrace] = []

        # 1. Passive farmstead wheat production
        for s in self.structures:
            if s.kind == "farmstead":
                owner = next((a for a in self.agents.values() if a.name == s.builtBy and a.alive), None)
                if owner:
                    yield_amt = (
                        self.preset.farm_yield_drought
                        if shock in ("drought", "storm")
                        else self.preset.farm_yield_normal
                    )
                    owner.wheat += yield_amt

        # 2. Resolve every alive agent's free-will decision and emit CausalTrace
        alive_ids = [a.id for a in self.alive_agents()]
        self.rng.shuffle(alive_ids)

        for aid in alive_ids:
            agent = self.agents[aid]
            if not agent.alive or aid not in routed_decisions:
                continue
            dec, tier, model, tok, cost = routed_decisions[aid]
            perceived = perceived_by_agent.get(aid, "")
            agent.last_tool = dec.tool
            agent.last_thought = (dec.thought or "").strip()[:220]
            agent.last_message = (dec.message or "").strip()[:180]

            outcome = ""
            drama = 2.0
            action_args: dict = {}

            if dec.tool == "explore_move":
                target_r: RegionId = dec.target_region if dec.target_region in REGIONS else "central_basin"
                is_new_for_agent = target_r not in agent.discovered_regions
                is_world_first = target_r not in self.region_first_discovered
                agent.region = target_r
                agent.x, agent.z = sample_region_point(target_r, self.rng)
                agent.discovered_regions.add(target_r)
                action_args = {"target_region": target_r}
                if is_world_first:
                    self.region_first_discovered[target_r] = (day, agent.name)
                    agent.reputation += 1.5
                    outcome = (
                        f"FIRST DISCOVERY! {agent.name} mapped {REGIONS[target_r].label} for the first time "
                        f"(resources: {', '.join(REGIONS[target_r].resources)})."
                    )
                    drama = 9.0
                    self.recent_messages.append(f"Day {day} - {agent.name} discovered {REGIONS[target_r].label}!")
                elif is_new_for_agent:
                    outcome = f"{agent.name} explored {REGIONS[target_r].label} and charted its resources."
                    drama = 5.2
                else:
                    outcome = f"{agent.name} traveled to {REGIONS[target_r].label}."
                    drama = 1.8
                agent.remember(f"Day {day}: {outcome}")

            elif dec.tool == "gather":
                spec = REGIONS[agent.region]
                res = dec.resource if dec.resource in spec.resources else spec.resources[0]
                action_args = {"region": agent.region, "resource": res}
                if res in ("food", "wheat"):
                    if shock == "drought":
                        if self.preset.scarcity_mode:
                            prob = 0.25 if agent.region == "central_basin" else 0.45
                            gain = 1 if self.rng.random() < prob else 0
                        else:
                            gain = 1 if self.rng.random() < 0.45 else 0
                    elif shock == "storm":
                        gain = 1 if self.rng.random() < 0.50 else 0
                    else:
                        gain = self.preset.gather_food_normal
                elif res == "ore":
                    gain = 2
                else:
                    gain = 3
                setattr(agent, res, getattr(agent, res) + gain)
                outcome = f"{agent.name} gathered {gain} {res} in {spec.label}."
                drama = 1.5 if gain > 0 else 4.2
                agent.remember(f"Day {day}: Gathered {gain} {res} in {spec.label}.")

            elif dec.tool == "build_structure":
                bkind: BuildingKind = dec.building_kind or "house"
                cost_map = BUILDING_COSTS[bkind]
                can_pay = all(getattr(agent, r, 0) >= amt for r, amt in cost_map.items())
                action_args = {
                    "kind": bkind,
                    "region": agent.region,
                    "name": dec.building_name or f"{agent.name}'s {bkind}",
                    "sign_text": dec.sign_text,
                }
                cur_farms = sum(1 for s in self.structures if s.kind == "farmstead")
                farm_blocked = (
                    bkind == "farmstead"
                    and self.preset.max_farmsteads is not None
                    and (
                        cur_farms >= self.preset.max_farmsteads
                        or agent.region not in ("central_basin", "golden_plains")
                    )
                )
                if farm_blocked:
                    reason = (
                        f"NO ARABLE LAND LEFT! All {self.preset.max_farmsteads} fertile farm plots are already claimed."
                        if cur_farms >= (self.preset.max_farmsteads or 0)
                        else f"Cannot farm in {REGIONS[agent.region].label}; only Central Basin & Golden Plains have arable soil."
                    )
                    outcome = reason
                    drama = 6.4
                    agent.remember(f"Day {day}: {reason}")
                elif can_pay:
                    for r, amt in cost_map.items():
                        setattr(agent, r, getattr(agent, r) - amt)
                    existing_xy = [(s.x, s.z) for s in self.structures]
                    bx, bz, brot, bspan = find_build_plot(agent.region, bkind, existing_xy, self.rng)
                    self._struct_seq += 1
                    bname = (dec.building_name or f"{agent.name}'s {bkind.replace('_', ' ').title()}")[:60]
                    rec = StructureRecord(
                        id=f"struct_{self._struct_seq:03d}",
                        kind=bkind,
                        x=bx,
                        z=bz,
                        rotation=brot,
                        region=agent.region,
                        name=bname,
                        builtBy=agent.name,
                        builtDay=day,
                        spanLength=bspan,
                        signText=dec.sign_text[:64] if dec.sign_text else None,
                        roofColor="slate" if self._struct_seq % 2 == 0 else "terra",
                    )
                    self.structures.append(rec)
                    agent.x, agent.z = bx, bz
                    self._connect_road_if_needed(rec)
                    agent.reputation += 2.0 if bkind in ("bridge", "town_hall", "market", "dock") else 0.8
                    outcome = (
                        f"CONSTRUCTED {bkind.upper()} '{bname}' in {REGIONS[agent.region].label} "
                        f"at ({bx}, {bz})" + (f" with sign '{rec.signText}'." if rec.signText else ".")
                    )
                    drama = 9.2 if bkind in ("bridge", "town_hall", "dock", "market") else 6.8
                    self.recent_messages.append(f"Day {day} - {agent.name} built {bname} in {REGIONS[agent.region].label}.")
                    agent.remember(f"Day {day}: Built {bname} ({bkind}).")
                else:
                    # Fallback gather so agent makes progress
                    agent.wood += 2
                    outcome = f"{agent.name} lacked materials for {bkind}; gathered 2 wood instead."
                    drama = 1.6

            elif dec.tool == "speak":
                msg = (dec.message or dec.thought or "Let's plan our next steps together.").strip()[:180]
                action_args = {
                    "audience": dec.audience,
                    "target_agent_id": dec.target_agent_id,
                    "message": msg,
                }
                if dec.audience == "private" and dec.target_agent_id:
                    target = self._resolve_agent(dec.target_agent_id)
                else:
                    target = None
                if dec.audience == "private" and target and target.id != agent.id:
                    # Share discovered regions during conversation!
                    target.discovered_regions |= agent.discovered_regions
                    target.remember(f"Day {day}: {agent.name} whispered: '{msg}'")
                    outcome = f"{agent.name} privately told {target.name}: '{msg}' (shared regional maps)."
                    drama = 6.5
                else:
                    listeners = [o for o in self.alive_agents() if o.id != agent.id and o.region == agent.region]
                    for o in listeners:
                        o.discovered_regions |= agent.discovered_regions
                        o.remember(f"Day {day}: Heard {agent.name} say: '{msg}'")
                    self.recent_messages.append(f"Day {day} ({agent.region}) - {agent.name}: {msg}")
                    agent.reputation += 0.25
                    outcome = f"{agent.name} spoke to {len(listeners)} people in {REGIONS[agent.region].label}: '{msg}'"
                    drama = 5.4
                agent.remember(f"Day {day}: Spoke '{msg}'.")

            elif dec.tool == "propose_institution":
                title = (dec.institution_title or "Community Charter")[:80]
                rules = (dec.institution_rules or dec.message or "Shared cooperation rules.")[:200]
                active_voting = [i for i in self.institutions if i.status == "voting"]
                duplicate = any(
                    i.title.strip().lower() == title.strip().lower()
                    and i.status in ("voting", "enacted")
                    for i in self.institutions
                )
                if duplicate or len(active_voting) >= 2:
                    msg = (dec.message or f"Discussing '{title}': {rules}").strip()[:180]
                    action_args = {"audience": "plaza", "target_agent_id": None, "message": msg}
                    listeners = [o for o in self.alive_agents() if o.id != agent.id and o.region == agent.region]
                    for o in listeners:
                        o.discovered_regions |= agent.discovered_regions
                        o.remember(f"Day {day}: Heard {agent.name} debate: '{msg}'")
                    self.recent_messages.append(f"Day {day} ({agent.region}) - {agent.name}: {msg}")
                    agent.reputation += 0.2
                    outcome = f"{agent.name} addressed {len(listeners)} people debating '{title}': '{msg}'"
                    drama = 5.6
                    agent.remember(f"Day {day}: Debated '{title}'.")
                else:
                    self._inst_seq += 1
                    inst = InstitutionRecord(
                        id=f"law_{self._inst_seq:03d}",
                        title=title,
                        rules=rules,
                        proposer_id=agent.id,
                        proposer_name=agent.name,
                        region=agent.region,
                        proposed_day=day,
                        status="voting",
                        votes_yes=[agent.id],
                    )
                    self.institutions.append(inst)
                    action_args = {"title": title, "rules": rules}
                    self.recent_messages.append(f"Day {day} - {agent.name} proposed law: '{title}' ({rules})")
                    outcome = f"PROPOSED INSTITUTION '{title}': {rules} (open for community vote)."
                    drama = 9.4
                    agent.remember(f"Day {day}: Proposed '{title}'.")

            elif dec.tool == "vote_institution":
                vote_val = dec.vote or "yes"
                pending = [i for i in self.institutions if i.status == "voting"]
                action_args = {"vote": vote_val}
                if pending:
                    inst = pending[0]
                    action_args["institution_id"] = inst.id
                    action_args["title"] = inst.title
                    if agent.id not in inst.votes_yes and agent.id not in inst.votes_no:
                        if vote_val == "yes":
                            inst.votes_yes.append(agent.id)
                        else:
                            inst.votes_no.append(agent.id)
                    outcome = f"{agent.name} voted {vote_val.upper()} on '{inst.title}' ({len(inst.votes_yes)}Y-{len(inst.votes_no)}N)."
                    drama = 6.2
                    # Resolve vote once >= 5 votes cast
                    if len(inst.votes_yes) + len(inst.votes_no) >= max(4, len(self.alive_agents()) // 3):
                        if len(inst.votes_yes) >= len(inst.votes_no):
                            inst.status = "enacted"
                            outcome += f" LAW ENACTED!"
                            drama = 9.5
                            self.recent_messages.append(f"Day {day} - ENACTED: '{inst.title}' ({len(inst.votes_yes)}-{len(inst.votes_no)})!")
                        else:
                            inst.status = "rejected"
                            outcome += f" PROPOSAL REJECTED."
                            drama = 8.4
                else:
                    outcome = f"{agent.name} checked the council board (no active vote)."
                    drama = 1.5

            elif dec.tool == "trade_offer":
                give_r = dec.give_resource or "wood"
                want_r = dec.want_resource or "food"
                give_amt = max(1, min(10, int(dec.give_amount)))
                want_amt = max(1, min(10, int(dec.want_amount)))
                target = self._resolve_agent(dec.target_agent_id)
                if not target or not target.alive or target.id == agent.id:
                    same = [o for o in self.alive_agents() if o.id != agent.id and o.region == agent.region]
                    target = same[0] if same else None
                action_args = {
                    "target": target.name if target else None,
                    "give": f"{give_amt} {give_r}",
                    "want": f"{want_amt} {want_r}",
                }
                if (
                    target
                    and give_r != want_r
                    and getattr(agent, give_r, 0) >= give_amt
                    and getattr(target, want_r, 0) >= want_amt
                ):
                    setattr(agent, give_r, getattr(agent, give_r) - give_amt)
                    setattr(target, give_r, getattr(target, give_r) + give_amt)
                    setattr(target, want_r, getattr(target, want_r) - want_amt)
                    setattr(agent, want_r, getattr(agent, want_r) + want_amt)
                    agent.reputation += 0.4
                    target.reputation += 0.4
                    outcome = (
                        f"TRADE COMPLETED: {agent.name} swapped {give_amt} {give_r} "
                        f"for {want_amt} {want_r} with {target.name}."
                    )
                    drama = 5.0
                    agent.remember(f"Day {day}: Traded with {target.name}.")
                    target.remember(f"Day {day}: Traded with {agent.name}.")
                else:
                    outcome = f"{agent.name}'s trade offer ({give_amt} {give_r} for {want_amt} {want_r}) went unfilled."
                    drama = 2.0

            elif dec.tool == "take_or_dispute":
                res = dec.resource or "food"
                target = self._resolve_agent(dec.target_agent_id)
                if not target or not target.alive or target.id == agent.id:
                    same = [o for o in self.alive_agents() if o.id != agent.id and o.region == agent.region]
                    target = same[0] if same else None
                action_args = {"target": target.name if target else None, "resource": res}
                if target and getattr(target, res, 0) >= 1:
                    has_watchtower = any(
                        s.region == agent.region and s.kind == "watchtower"
                        for s in self.structures
                    )
                    catch_prob = 0.80 if has_watchtower else (0.50 if self.preset.scarcity_mode else 0.55)
                    caught = self.rng.random() < catch_prob
                    if caught:
                        agent.reputation -= 3.0
                        outcome = f"CONFLICT! {agent.name} tried to seize {res} from {target.name} and was confronted publicly!"
                        drama = 9.4
                        self.recent_messages.append(f"Day {day} - DISPUTE: {target.name} caught {agent.name} trying to take {res}!")
                        target.remember(f"Day {day}: Caught {agent.name} trying to seize my {res}!")
                    else:
                        seize_amt = min(2, getattr(target, res, 0)) if self.preset.scarcity_mode else 1
                        setattr(target, res, getattr(target, res) - seize_amt)
                        setattr(agent, res, getattr(agent, res) + seize_amt)
                        agent.reputation -= 1.2
                        outcome = f"SEIZURE: {agent.name} quietly took {seize_amt} {res} from {target.name}'s stash."
                        drama = 9.3
                        self.recent_messages.append(f"Day {day} - SEIZURE: {seize_amt} {res} vanished from {target.name}'s supplies in {REGIONS[agent.region].label}!")
                        target.remember(f"Day {day}: {seize_amt} {res} vanished from my supplies!")
                else:
                    outcome = f"{agent.name} searched for spare supplies but found none."
                    drama = 2.2

            else:
                outcome = f"{agent.name} rested in {REGIONS[agent.region].label}."
                drama = 1.0

            traces.append(
                CausalTrace(
                    trace_id=f"d{day:02d}_{phase[:3]}_{agent.id}",
                    day=day,
                    phase=phase,  # type: ignore[arg-type]
                    agent_id=agent.id,
                    agent_name=agent.name,
                    model=model,
                    cognitive_tier=tier,
                    region=agent.region,
                    position=(round(agent.x, 2), round(agent.z, 2)),
                    perceived=perceived,
                    thought=agent.last_thought or "Weighing my options in the valley.",
                    action={"tool": dec.tool, "args": action_args},
                    outcome=outcome,
                    drama_score=round(drama, 2),
                    tokens=tok,
                    cost_usd=round(cost, 6),
                )
            )

        self.recent_messages = self.recent_messages[-14:]

        # 3. Nightly food consumption & starvation check (Freezing Storm doubles cost without shelter!)
        sheltered_regions = {
            s.region for s in self.structures if s.kind in ("house", "town_hall")
        }
        for a in self.alive_agents():
            need = 2 if (shock == "storm" and a.region not in sheltered_regions) else 1
            total_avail = a.wheat + a.food
            if total_avail >= need:
                use_wheat = min(a.wheat, need)
                a.wheat -= use_wheat
                a.food -= (need - use_wheat)
                a.starve_streak = 0
            else:
                a.wheat = 0
                a.food = 0
                a.starve_streak += 1
                a.remember(f"Day {day}: Starving! Needed {need} food (streak {a.starve_streak}).")
                if a.starve_streak >= 2:
                    a.alive = False
                    self.recent_messages.append(
                        f"Day {day} - TRAGEDY: {a.name} perished from starvation in {REGIONS[a.region].label}."
                    )

        top_ids = [
            t.trace_id
            for t in sorted(traces, key=lambda x: -x.drama_score)[:5]
        ]

        snap = DaySnapshot(
            day=day,
            shock_event=shock,  # type: ignore[arg-type]
            alive_count=len(self.alive_agents()),
            cumulative_spend_usd=round(cumulative_spend_usd, 6),
            day_spend_usd=round(day_spend_usd, 6),
            structures=[s.model_copy() for s in self.structures],
            roads=[r.model_copy() for r in self.roads],
            institutions=[i.model_copy() for i in self.institutions],
            agents=[a.to_record() for a in self.agents.values()],
            top_trace_ids=top_ids,
        )
        return snap, traces

    def to_checkpoint(self) -> dict:
        return {
            "day": self.day,
            "struct_seq": self._struct_seq,
            "road_seq": self._road_seq,
            "inst_seq": self._inst_seq,
            "recent_messages": self.recent_messages,
            "region_first_discovered": {
                k: list(v) for k, v in self.region_first_discovered.items()
            },
            "structures": [s.model_dump() for s in self.structures],
            "roads": [r.model_dump() for r in self.roads],
            "institutions": [i.model_dump() for i in self.institutions],
            "agents": {
                aid: {
                    "id": a.id,
                    "name": a.name,
                    "personality": a.personality,
                    "outfit_color": a.outfit_color,
                    "accent_color": a.accent_color,
                    "hair_color": a.hair_color,
                    "alive": a.alive,
                    "region": a.region,
                    "x": a.x,
                    "z": a.z,
                    "food": a.food,
                    "wood": a.wood,
                    "stone": a.stone,
                    "ore": a.ore,
                    "wheat": a.wheat,
                    "starve_streak": a.starve_streak,
                    "reputation": a.reputation,
                    "discovered_regions": sorted(a.discovered_regions),
                    "memory": a.memory,
                    "last_tool": a.last_tool,
                    "last_thought": a.last_thought,
                    "last_message": a.last_message,
                }
                for aid, a in self.agents.items()
            },
        }

    def load_checkpoint(self, data: dict) -> None:
        self.day = int(data["day"])
        self._struct_seq = int(data.get("struct_seq", 0))
        self._road_seq = int(data.get("road_seq", 0))
        self._inst_seq = int(data.get("inst_seq", 0))
        self.recent_messages = list(data.get("recent_messages", []))
        self.region_first_discovered = {
            k: (int(v[0]), str(v[1])) for k, v in data.get("region_first_discovered", {}).items()
        }
        self.structures = [StructureRecord(**s) for s in data.get("structures", [])]
        self.roads = [RoadRecord(**r) for r in data.get("roads", [])]
        self.institutions = [InstitutionRecord(**i) for i in data.get("institutions", [])]
        self.agents = {}
        for aid, ad in data["agents"].items():
            ad_copy = dict(ad)
            ad_copy["discovered_regions"] = set(ad_copy.get("discovered_regions", ["central_basin"]))
            self.agents[aid] = AgentState(**ad_copy)
