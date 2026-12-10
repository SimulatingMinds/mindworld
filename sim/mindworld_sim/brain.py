"""OpenAI GPT-6.2 Free-Will Cognitive Brain (with Prompt Caching & probe) + $0 MockCognitiveBrain."""

from __future__ import annotations

import asyncio
import json
import os
import random
from typing import Protocol

from openai import AsyncOpenAI

from mindworld_sim.budget import BudgetGuard
from mindworld_sim.geography import BUILDING_COSTS, REGIONS
from mindworld_sim.models import BuildingKind, CognitiveTier, FreeWillDecision, RegionId, TokenUsage
from mindworld_sim.router import CognitiveRouter, resolve_router_models


# Identical static system prompt across all 20 agents -> maximizes OpenAI Prompt Caching (10x input savings)
STATIC_WORLD_SYSTEM_PROMPT = """You are a free-will individual living in an untamed 240x240 3D continent with 19 other autonomous people.
There are NO pre-assigned jobs, NO existing laws, NO currency, and NO buildings unless someone creates them.
You decide your own path: explore, build settlements, name streets/signs, trade, propose laws/tolls/taxes, form friendships, or pursue your own ambition.

CONTINENT REGIONS (you only know regions you have discovered or heard about):
- central_basin: fertile starting meadows split by a winding river (wood, food, stone)
- golden_plains: sprawling sunlit eastern grasslands (abundant wheat/food, wood)
- ore_highlands: rocky northeastern mesas with stone & rare ore/gold (scarce food!)
- western_timberlands: dense western pine & oak forest hills (abundant wood, some food)
- harbor_delta: southern coastal bay with beaches for docks & trade ports (fish/food, wood)
- alpine_peaks: northern snow-capped peaks & glacial headwater lake (stone, ore)

SURVIVAL & DEVELOPMENT RULES:
- Every night you consume 1 food (or 1 wheat). Reaching 0 food for 2 nights causes starvation. During a Freezing Storm, unsheltered regions cost 2 food/night unless a house or town_hall exists in that region.
- Building costs: bridge(5 wood, 3 stone), house(4 wood, 1 stone), town_hall(6 wood, 5 stone), market(5 wood, 2 stone), farmstead(4 wood, 2 food), workshop(3 wood, 4 stone), dock(6 wood), watchtower(3 wood, 4 stone), signpost(1 wood).
- Farmsteads generate passive wheat daily for their owner (fertile farm plots on the continent may be strictly limited, and drought/storm halts farm yields); Bridges unlock fast crossing between West & East banks; Watchtowers help catch theft in your region; Signposts display your custom text in 3D for everyone to read.
- You can propose institutions (laws, tolls, grain reserves, currency, councils) and vote on active proposals.

TOOLS (return strict JSON matching FreeWillDecision):
- explore_move: travel to target_region (discovers new regions & maps them!)
- gather: collect resource (food/wood/stone/ore/wheat) available in your current region
- build_structure: construct building_kind in your current region with building_name and optional sign_text
- speak: talk to nearby people (audience="nearby"), the whole settlement ("plaza"), or privately to target_agent_id ("private")
- propose_institution: propose a community rule/law/toll/currency with institution_title & institution_rules
- vote_institution: vote "yes" or "no" on an active proposal
- trade_offer: offer give_amount of give_resource for want_amount of want_resource with target_agent_id
- take_or_dispute: attempt to seize resources from target_agent_id (risks retaliation & reputation loss)
- rest: recover

Notes: `target_agent_id` accepts any nearby person's `id` or `name`. `build_structure` creates permanent 3D landmarks visible across the continent with an optional 2-line `sign_text` (e.g. "RIVERGATE BRIDGE\nFREE CROSSING").
Always write a candid, vivid `thought` explaining WHY you chose this action."""


class CognitiveBrain(Protocol):
    async def decide_batch(
        self,
        requests: list[tuple[str, str, dict]],
    ) -> tuple[dict[str, tuple[FreeWillDecision, CognitiveTier, str, TokenUsage, float]], float]:
        ...


class OpenAICognitiveBrain:
    """Async OpenAI structured-output brain powered by the 3-tier GPT-6.2 Cognitive Router."""

    def __init__(
        self,
        budget: BudgetGuard,
        router: CognitiveRouter | None = None,
        concurrency: int = 10,
        api_key: str | None = None,
        service_tier: str | None = None,
    ) -> None:
        key = api_key or os.getenv("OPENAI_API_KEY")
        if not key:
            raise RuntimeError(
                "OPENAI_API_KEY not set. Copy mindworld/.env.example to mindworld/.env "
                "and add your key, or run --mode mock for a $0.00 test."
            )
        self.client = AsyncOpenAI(api_key=key)
        self.budget = budget
        self.router = router or CognitiveRouter()
        self.sem = asyncio.Semaphore(concurrency)
        self.service_tier = service_tier

    def _estimate_batch_usd(
        self,
        routed: list[tuple[str, str, dict, CognitiveTier, str]],
    ) -> float:
        total = 0.0
        for _, _, _, tier, model in routed:
            out_est = 600 if tier == "deep" else (420 if tier == "deliberate" else 280)
            total += self.budget.estimate_call_usd(
                model=model,
                prompt_tokens=1300,
                cached_tokens=750,
                completion_tokens=out_est,
            )
        return total

    async def _decide_one(
        self,
        agent_id: str,
        personality: str,
        context: dict,
        tier: CognitiveTier,
        model: str,
    ) -> tuple[str, FreeWillDecision, CognitiveTier, str, TokenUsage, float]:
        user_msg = (
            f"YOUR PERSONALITY TENDENCIES: {personality}\n"
            f"PERCEIVED WORLD STATE JSON:\n{json.dumps(context, separators=(',', ':'))}"
        )
        is_reasoning = model.startswith(("gpt-6", "gpt-5", "o1", "o3", "o4"))
        if "astra" in model or model.startswith(("o1", "o3", "o4")):
            max_tok = 1200
        elif is_reasoning:
            max_tok = 900
        else:
            max_tok = 450
        kwargs: dict = {
            "model": model,
            "messages": [
                {"role": "system", "content": STATIC_WORLD_SYSTEM_PROMPT},
                {"role": "user", "content": user_msg},
            ],
            "response_format": FreeWillDecision,
            "max_completion_tokens": max_tok,
        }
        if self.service_tier:
            kwargs["service_tier"] = self.service_tier
        if not is_reasoning:
            kwargs["temperature"] = 0.7
        else:
            kwargs["reasoning_effort"] = "low"

        last_err: Exception | None = None
        for attempt in range(3):
            async with self.sem:
                try:
                    resp = await self.client.beta.chat.completions.parse(**kwargs)
                    u = resp.usage
                    tok = TokenUsage()
                    cost = 0.0
                    if u is not None:
                        details = getattr(u, "prompt_tokens_details", None)
                        cached = int(getattr(details, "cached_tokens", 0) or 0)
                        tok = TokenUsage(
                            prompt=int(u.prompt_tokens or 0),
                            cached=cached,
                            completion=int(u.completion_tokens or 0),
                        )
                        actual_tier = getattr(resp, "service_tier", None) or kwargs.get("service_tier")
                        cost = self.budget.record_usage(
                            model=model,
                            prompt_tokens=tok.prompt,
                            cached_tokens=tok.cached,
                            completion_tokens=tok.completion,
                            is_flex=(actual_tier == "flex"),
                        )
                    parsed = resp.choices[0].message.parsed
                    if parsed is None:
                        parsed = FreeWillDecision(
                            thought="Continuing basic foraging.",
                            tool="gather",
                            target_region=context["self"]["region"],
                            resource="food",
                        )
                    return agent_id, parsed, tier, model, tok, cost
                except Exception as exc:
                    last_err = exc
                    msg = str(exc)
                    err_name = type(exc).__name__
                    print(f"[warn] {agent_id} ({model}) attempt {attempt + 1}: {err_name}: {msg[:180]}")
                    # Transient flex capacity 429: retry flex once, then fall back for THIS call only
                    if err_name == "RateLimitError" and kwargs.get("service_tier") == "flex":
                        if attempt >= 1:
                            kwargs.pop("service_tier", None)
                        await asyncio.sleep(1.5 * (attempt + 1))
                        continue
                    # Permanent unsupported service_tier / reasoning_effort (400 BadRequestError)
                    if "service_tier" in msg and "service_tier" in kwargs:
                        kwargs.pop("service_tier", None)
                        self.service_tier = None
                    elif "reasoning_effort" in msg and "reasoning_effort" in kwargs:
                        kwargs.pop("reasoning_effort", None)
                    elif "length" in msg.lower() or err_name == "LengthFinishReasonError":
                        kwargs["max_completion_tokens"] = int(kwargs.get("max_completion_tokens", max_tok)) + 600
                    await asyncio.sleep(0.6 * (attempt + 1))

        fallback = FreeWillDecision(
            thought=f"Recovering after API error ({type(last_err).__name__}).",
            tool="gather",
            target_region=context["self"]["region"],
            resource="food",
        )
        return agent_id, fallback, tier, model, TokenUsage(), 0.0

    async def decide_batch(
        self,
        requests: list[tuple[str, str, dict]],
    ) -> tuple[dict[str, tuple[FreeWillDecision, CognitiveTier, str, TokenUsage, float]], float]:
        routed: list[tuple[str, str, dict, CognitiveTier, str]] = []
        for aid, personality, ctx in requests:
            tier, model = self.router.select(ctx)
            routed.append((aid, personality, ctx, tier, model))

        est = self._estimate_batch_usd(routed)
        self.budget.check_before_batch(est)

        tasks = [self._decide_one(*item) for item in routed]
        results = await asyncio.gather(*tasks)

        out: dict[str, tuple[FreeWillDecision, CognitiveTier, str, TokenUsage, float]] = {}
        batch_cost = 0.0
        for aid, dec, tier, model, tok, cost in results:
            out[aid] = (dec, tier, model, tok, cost)
            batch_cost += cost
        return out, batch_cost


async def probe_available_models(api_key: str | None = None) -> dict[str, str]:
    """Send a tiny 1-token probe to verify which GPT-6.2 / GPT-5 models are active on the API key."""
    key = api_key or os.getenv("OPENAI_API_KEY")
    if not key:
        raise RuntimeError("OPENAI_API_KEY not set in environment or .env")
    client = AsyncOpenAI(api_key=key)
    models = resolve_router_models()
    candidates = [
        models.routine,
        models.deliberate,
        models.deep,
        "gpt-5-nano",
        "gpt-5-mini",
        "gpt-4.1",
    ]
    router_set = {models.routine, models.deliberate, models.deep}
    seen: set[str] = set()
    status: dict[str, str] = {}
    for m in candidates:
        if m in seen:
            continue
        seen.add(m)
        try:
            if m in router_set:
                req: dict = {
                    "model": m,
                    "messages": [
                        {"role": "system", "content": "Return a valid FreeWillDecision JSON."},
                        {"role": "user", "content": "Gather food in central_basin."},
                    ],
                    "response_format": FreeWillDecision,
                    "max_completion_tokens": 600,
                }
                if m.startswith(("gpt-6", "gpt-5", "o1", "o3", "o4")):
                    req["reasoning_effort"] = "low"
                try:
                    resp = await client.beta.chat.completions.parse(**req)
                except Exception as inner_exc:
                    if "reasoning_effort" in str(inner_exc) and "reasoning_effort" in req:
                        req.pop("reasoning_effort", None)
                        resp = await client.beta.chat.completions.parse(**req)
                    else:
                        raise
                parsed = resp.choices[0].message.parsed
                if parsed is None:
                    raise RuntimeError("parsed FreeWillDecision was None")
                status[m] = f"OK (structured parse -> tool={parsed.tool})"
            else:
                await client.chat.completions.create(
                    model=m,
                    messages=[{"role": "user", "content": "ok"}],
                    max_completion_tokens=64,
                )
                status[m] = "OK"
        except Exception as exc:
            status[m] = f"UNAVAILABLE ({type(exc).__name__}: {str(exc)[:110]})"
    return status


async def probe_models_list(models: list[str], api_key: str | None = None) -> dict[str, dict]:
    """Probe a list of models for structured FreeWillDecision support AND service_tier='flex' support."""
    key = api_key or os.getenv("OPENAI_API_KEY")
    if not key:
        raise RuntimeError("OPENAI_API_KEY not set in environment or .env")
    client = AsyncOpenAI(api_key=key)
    out: dict[str, dict] = {}
    for m in models:
        is_reasoning = m.startswith(("gpt-6", "gpt-5", "o1", "o3", "o4"))
        base_req: dict = {
            "model": m,
            "messages": [
                {"role": "system", "content": "Return a valid FreeWillDecision JSON."},
                {"role": "user", "content": "Gather food in central_basin."},
            ],
            "response_format": FreeWillDecision,
            "max_completion_tokens": 700 if is_reasoning else 220,
        }
        if is_reasoning:
            base_req["reasoning_effort"] = "low"

        # First test with service_tier='flex' (50% discount) to check flex support simultaneously!
        flex_supported = False
        ok = False
        detail = ""
        try:
            flex_req = dict(base_req, service_tier="flex")
            resp = await client.beta.chat.completions.parse(**flex_req)
            parsed = resp.choices[0].message.parsed
            if parsed is not None:
                ok = True
                flex_supported = True
                detail = f"OK [flex=YES] (tool={parsed.tool})"
        except Exception as flex_exc:
            # Retry standard tier without service_tier (and strip reasoning_effort if unsupported)
            std_req = dict(base_req)
            if "reasoning_effort" in str(flex_exc):
                std_req.pop("reasoning_effort", None)
            try:
                resp = await client.beta.chat.completions.parse(**std_req)
                parsed = resp.choices[0].message.parsed
                if parsed is not None:
                    ok = True
                    detail = f"OK [flex=NO] (tool={parsed.tool})"
                else:
                    detail = "FAILED (parsed=None)"
            except Exception as std_exc:
                if "reasoning_effort" in str(std_exc) and "reasoning_effort" in std_req:
                    std_req.pop("reasoning_effort", None)
                    try:
                        resp = await client.beta.chat.completions.parse(**std_req)
                        parsed = resp.choices[0].message.parsed
                        if parsed is not None:
                            ok = True
                            detail = f"OK [flex=NO, no-effort] (tool={parsed.tool})"
                        else:
                            detail = "FAILED (parsed=None)"
                    except Exception as exc3:
                        detail = f"UNAVAILABLE ({type(exc3).__name__}: {str(exc3)[:100]})"
                else:
                    detail = f"UNAVAILABLE ({type(std_exc).__name__}: {str(std_exc)[:100]})"

        out[m] = {"ok": ok, "flex": flex_supported, "detail": detail}
    return out


class MockCognitiveBrain:
    """
    $0.00 deterministic free-will brain producing realistic emergent civilization narratives
    (scouting, bridge building, markets, laws, votes, and drought tension) for testing & demos.
    """

    LAWS = [
        ("Rivergate Free Crossing Charter", "All bridges remain open to everyone; builders earn 1 wood upkeep from the plaza."),
        ("Emergency Grain Reserve Act", "During drought, anyone with >6 food shares 1 ration with starving neighbors."),
        ("Bridge Maintenance Toll", "Crossing Rivergate Bridge costs 1 food unless you helped construct it."),
        ("Open Harbor Trade Pact", "All trade between Golden Plains farmers and Ore Highlands miners is tax-free."),
        ("Forest Conservation Rule", "No clearing timber near the Council Hall without majority approval."),
    ]
    SPEECHES = [
        "I scouted east past the bend—the Golden Plains have enough fertile ground to feed all 20 of us!",
        "Building a bridge at the central ford will cut travel time in half and open trade.",
        "If we keep hoarding separately during the drought, half the valley won't survive the week.",
        "The northeastern mesas are loaded with ore, but there's no food up there—we need a supply road.",
        "Look south—the river opens into a calm harbor bay perfect for a wooden pier and trade boats.",
    ]

    def __init__(self, seed: int = 42, router: CognitiveRouter | None = None) -> None:
        self.rng = random.Random(seed + 909)
        self.router = router or CognitiveRouter()

    def _can_afford(self, s: dict, kind: BuildingKind) -> bool:
        cost = BUILDING_COSTS[kind]
        return all(int(s.get(res, 0)) >= amt for res, amt in cost.items())

    async def decide_batch(
        self,
        requests: list[tuple[str, str, dict]],
    ) -> tuple[dict[str, tuple[FreeWillDecision, CognitiveTier, str, TokenUsage, float]], float]:
        out: dict[str, tuple[FreeWillDecision, CognitiveTier, str, TokenUsage, float]] = {}

        for aid, personality, ctx in requests:
            tier, model = self.router.select(ctx)
            s = ctx["self"]
            region: RegionId = s["region"]
            discovered: list[RegionId] = s["discovered_regions"]
            pending = ctx.get("pending_institutions", [])
            nearby = ctx.get("nearby_agents", [])
            existing_kinds = set(ctx.get("world_building_kinds", []))
            shock = ctx.get("shock_event", "none")
            day = int(ctx["day"])
            p_low = personality.lower()

            # 1. Vote on pending institutions organically based on personality & proposal
            if pending and self.rng.random() < 0.72:
                prop = pending[0]
                is_toll = "toll" in prop["title"].lower()
                yes_prob = 0.35 if is_toll and "cooperative" in p_low else (0.78 if not is_toll else 0.62)
                vote = "yes" if self.rng.random() < yes_prob else "no"
                dec = FreeWillDecision(
                    thought=(
                        f"Evaluating '{prop['title']}'—this {'aligns with' if vote == 'yes' else 'hurts'} how I want the valley to grow."
                    ),
                    tool="vote_institution",
                    target_region=region,
                    vote=vote,
                    message=f"I vote {vote.upper()} on {prop['title']}.",
                )
                out[aid] = (dec, tier, model, TokenUsage(), 0.0)
                continue

            # 2. Urgent survival when food is dangerously low
            if int(s["food"]) + int(s["wheat"]) <= 2:
                if "ambitious" in p_low and shock == "drought" and nearby and self.rng.random() < 0.42:
                    target = self.rng.choice(nearby)
                    dec = FreeWillDecision(
                        thought=f"Drought emptied my food stash—{target['name']} is hoarding rations, I'll take 1 to survive.",
                        tool="take_or_dispute",
                        target_region=region,
                        target_agent_id=target["id"],
                        resource="food",
                        message="If you won't share during a drought, I'll take what I need.",
                    )
                elif "food" in REGIONS[region].resources or "wheat" in REGIONS[region].resources:
                    dec = FreeWillDecision(
                        thought="My rations are critically low—gathering food immediately before nightfall.",
                        tool="gather",
                        target_region=region,
                        resource="wheat" if region == "golden_plains" else "food",
                    )
                else:
                    dest: RegionId = "golden_plains" if "golden_plains" in discovered else "central_basin"
                    dec = FreeWillDecision(
                        thought=f"No food in {region}; heading back to {dest} to forage.",
                        tool="explore_move",
                        target_region=dest,
                    )
                out[aid] = (dec, tier, model, TokenUsage(), 0.0)
                continue

            roll = self.rng.random()

            # 3. Organic exploration of undiscovered continent regions
            undiscovered: list[RegionId] = [
                r for r in REGIONS.keys() if r not in discovered  # type: ignore[misc]
            ]
            explore_bias = 0.34 if "curious" in p_low or "explorer" in p_low else 0.14
            if undiscovered and day >= 2 and roll < explore_bias:
                target_r = self.rng.choice(undiscovered)
                dec = FreeWillDecision(
                    thought=f"I want to map what lies beyond {region}—heading out toward {target_r}.",
                    tool="explore_move",
                    target_region=target_r,
                )
                out[aid] = (dec, tier, model, TokenUsage(), 0.0)
                continue

            # 4. Propose community institutions organically (laws, tolls, grain reserves)
            if day >= 5 and not pending and ("diplomatic" in p_low or "ambitious" in p_low) and roll < 0.24:
                title, rules = self.rng.choice(self.LAWS)
                dec = FreeWillDecision(
                    thought=f"The settlement is growing fast without rules—I'll propose '{title}' to organize everyone.",
                    tool="propose_institution",
                    target_region=region,
                    institution_title=title,
                    institution_rules=rules,
                    message=f"Proposal: {title} — {rules}",
                )
                out[aid] = (dec, tier, model, TokenUsage(), 0.0)
                continue

            # 5. Agent-driven 3D world development (bridges, markets, houses, farms, foundries, docks)
            preferred_builds: list[tuple[BuildingKind, RegionId, str, str]] = [
                ("bridge", "central_basin", "Rivergate Bridge", "RIVERGATE BRIDGE\nBUILT BY FREE WILL"),
                ("market", "central_basin", "Eastbank Free Market", "FREE MARKET\nGRAIN · TIMBER · ORE"),
                ("town_hall", "central_basin", "Basin Council Hall", "COUNCIL HALL\nOPEN DEBATE"),
                ("farmstead", "golden_plains", "Sunwheat Windmill", "GOLDEN PLAINS\nWHEAT COOPERATIVE"),
                ("workshop", "ore_highlands", "Highland Ore Foundry", "ORE FOUNDRY\nTRADE FOR FOOD"),
                ("dock", "harbor_delta", "Delta Trade Pier", "DELTA HARBOR\nOPEN TRADE PORT"),
                ("watchtower", region, f"{REGIONS[region].label.split()[0]} Lookout", ""),
                ("house", region, f"{s['name']}'s Cottage", ""),
            ]
            for bkind, breg, bname, bsign in preferred_builds:
                if breg != region:
                    continue
                if bkind in ("bridge", "town_hall", "market", "dock", "farmstead", "workshop") and bkind in existing_kinds:
                    continue
                if self._can_afford(s, bkind) and roll < (0.58 if "builder" in p_low or "pragmatic" in p_low else 0.38):
                    dec = FreeWillDecision(
                        thought=f"I have enough materials in {region} to build {bname}—this will reshape the settlement.",
                        tool="build_structure",
                        target_region=region,
                        building_kind=bkind,
                        building_name=bname,
                        sign_text=bsign,
                    )
                    out[aid] = (dec, tier, model, TokenUsage(), 0.0)
                    break
            if aid in out:
                continue

            # 6. Bilateral trade when carrying surplus resources
            if nearby and roll < 0.48:
                partner = self.rng.choice(nearby)
                if int(s["wood"]) >= 3:
                    dec = FreeWillDecision(
                        thought=f"I have spare timber; offering a trade to {partner['name']} for stone or food.",
                        tool="trade_offer",
                        target_region=region,
                        target_agent_id=partner["id"],
                        give_resource="wood",
                        give_amount=2,
                        want_resource="food" if int(s["food"]) < 4 else "stone",
                        want_amount=1,
                        message=f"Hey {partner['name']}, trade 2 wood for 1 ration?",
                    )
                    out[aid] = (dec, tier, model, TokenUsage(), 0.0)
                    continue

            # 7. Free-form conversation / sharing regional discoveries
            if nearby and roll < 0.62:
                partner = self.rng.choice(nearby)
                priv = "ambitious" in p_low and self.rng.random() < 0.5
                dec = FreeWillDecision(
                    thought=f"Sharing news and coordinating plans with {partner['name']}.",
                    tool="speak",
                    target_region=region,
                    target_agent_id=partner["id"],
                    audience="private" if priv else "plaza",
                    message=self.rng.choice(self.SPEECHES),
                )
                out[aid] = (dec, tier, model, TokenUsage(), 0.0)
                continue

            # 8. Move to a discovered region with needed resources or gather locally
            if len(discovered) > 1 and roll < 0.72:
                dest_r = self.rng.choice(discovered)
                dec = FreeWillDecision(
                    thought=f"Moving to {dest_r} to leverage its resources and expand our footprint.",
                    tool="explore_move",
                    target_region=dest_r,
                )
            else:
                avail = list(REGIONS[region].resources)
                res_choice = self.rng.choice(avail)
                dec = FreeWillDecision(
                    thought=f"Collecting {res_choice} in {region} to prepare for building and trade.",
                    tool="gather",
                    target_region=region,
                    resource=res_choice,  # type: ignore[arg-type]
                )
            out[aid] = (dec, tier, model, TokenUsage(), 0.0)

        return out, 0.0
