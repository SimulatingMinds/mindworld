/**
 * Deterministic multi-region living settlement showcase built via real A* pathfinding.
 * All riverfront coordinates are anchored relative to exact riverCenterX(z) & riverHalfWidth(z)
 * so every building, bridgehead, market stall, and harbor dock sits cleanly on dry ground/water.
 */

import { riverCenterX, riverHalfWidth } from "./terrain";
import { findPathAStar } from "./pathfinding";
import {
  AgentRenderSpec,
  ClearingZone,
  RoadSpec,
  StructureSpec,
  TownSnapshot,
} from "./townTypes";

let cachedTown: TownSnapshot | null = null;

export function getSampleLivingTown(): TownSnapshot {
  if (cachedTown) return cachedTown;

  // Exact Rivergate Bridge alignment across Central Basin river at z = 10
  // At z = 10, riverCenterX(10) ≈ +10.1 and riverHalfWidth(10) ≈ 5.5
  const bridgeZ = 10.0;
  const bridgeX = riverCenterX(bridgeZ);
  const dxDz = (riverCenterX(bridgeZ + 1.0) - riverCenterX(bridgeZ - 1.0)) / 2.0;
  const bridgeRot = -Math.atan(dxDz);
  const bridgeSpan = riverHalfWidth(bridgeZ) * 2 + 7.4;

  const westBankX = bridgeX - riverHalfWidth(bridgeZ) - 5.2; // dry west terrace (~ -0.6)
  const eastBankX = bridgeX + riverHalfWidth(bridgeZ) + 5.2; // dry east terrace (~ +20.8)

  const structures: StructureSpec[] = [
    // === REGION 1: CENTRAL RIVERFRONT CAPITAL ===
    {
      id: "bridge_rivergate",
      kind: "bridge",
      x: bridgeX,
      z: bridgeZ,
      rotation: bridgeRot,
      spanLength: bridgeSpan,
      name: "Rivergate Bridge",
      builtBy: "Maya",
      builtDay: 4,
      signText: "RIVERGATE BRIDGE\nBUILT DAY 4 · FREE PASS",
    },
    {
      id: "hall_council",
      kind: "town_hall",
      x: westBankX - 7.5,
      z: 7.5,
      rotation: 1.28,
      name: "Basin Council Hall",
      builtBy: "Aria",
      builtDay: 8,
    },
    {
      id: "market_east",
      kind: "market",
      x: eastBankX + 5.5,
      z: 10.5,
      rotation: -1.25,
      name: "Eastbank Free Market",
      builtBy: "Soren",
      builtDay: 7,
      signText: "EASTBANK MARKET\nGRAIN · TIMBER · ORE",
    },
    {
      id: "house_w1",
      kind: "house",
      x: westBankX - 6.0,
      z: 16.5,
      rotation: 0.78,
      name: "Westbank Cottage",
      builtBy: "Liam",
      builtDay: 5,
      roofColor: "terra",
    },
    {
      id: "house_w2",
      kind: "house",
      x: westBankX - 13.5,
      z: 12.5,
      rotation: 1.4,
      name: "Timber Lodge",
      builtBy: "Kira",
      builtDay: 6,
      roofColor: "slate",
    },
    {
      id: "house_w3",
      kind: "house",
      x: westBankX - 9.0,
      z: -1.5,
      rotation: 1.1,
      name: "Northbend Home",
      builtBy: "Niko",
      builtDay: 9,
      roofColor: "terra",
    },
    {
      id: "house_e1",
      kind: "house",
      x: eastBankX + 5.5,
      z: 1.5,
      rotation: -1.3,
      name: "Merchant House",
      builtBy: "Elena",
      builtDay: 6,
      roofColor: "slate",
    },
    {
      id: "house_e2",
      kind: "house",
      x: eastBankX + 12.0,
      z: 14.5,
      rotation: -1.75,
      name: "Plainsgate Cottage",
      builtBy: "Dax",
      builtDay: 10,
      roofColor: "terra",
    },
    {
      id: "house_e3",
      kind: "house",
      x: eastBankX + 4.5,
      z: 20.5,
      rotation: -0.75,
      name: "Southbend House",
      builtBy: "Tessa",
      builtDay: 11,
      roofColor: "terra",
    },
    {
      id: "tower_basin",
      kind: "watchtower",
      x: westBankX - 3.5,
      z: -6.5,
      rotation: 0.4,
      name: "Northwatch Spire",
      builtBy: "Gideon",
      builtDay: 12,
    },

    // === REGION 2: GOLDEN PLAINS AGRICULTURAL OUTPOST ===
    {
      id: "farm_golden",
      kind: "farmstead",
      x: 52.0,
      z: 16.0,
      rotation: -0.35,
      name: "Sunwheat Windmill Estate",
      builtBy: "Cora",
      builtDay: 13,
    },
    {
      id: "house_plains1",
      kind: "house",
      x: 44.0,
      z: 22.0,
      rotation: 0.85,
      name: "Miller's Cottage",
      builtBy: "Finn",
      builtDay: 14,
      roofColor: "terra",
    },
    {
      id: "house_plains2",
      kind: "house",
      x: 61.5,
      z: 22.5,
      rotation: -0.95,
      name: "Harvest Barnhouse",
      builtBy: "Orla",
      builtDay: 15,
      roofColor: "slate",
    },
    {
      id: "sign_plains",
      kind: "signpost",
      x: 41.5,
      z: 15.0,
      rotation: -0.65,
      name: "Plains Sign",
      builtBy: "Cora",
      builtDay: 14,
      signText: "GOLDEN PLAINS\nWHEAT COOPERATIVE",
    },

    // === REGION 3: EASTERN ORE HIGHLANDS FOUNDRY ===
    {
      id: "workshop_ore",
      kind: "workshop",
      x: 56.0,
      z: -32.0,
      rotation: 0.4,
      name: "Highland Ore Foundry",
      builtBy: "Vance",
      builtDay: 16,
    },
    {
      id: "tower_ore",
      kind: "watchtower",
      x: 48.0,
      z: -26.5,
      rotation: -0.5,
      name: "Ridge Lookout",
      builtBy: "Vance",
      builtDay: 17,
    },

    // === REGION 5: SOUTHERN HARBOR DELTA PORT ===
    {
      id: "dock_harbor",
      kind: "dock",
      x: 24.5,
      z: 60.2,
      rotation: -0.92,
      name: "Delta Trade Pier",
      builtBy: "Quinn",
      builtDay: 18,
    },
    {
      id: "house_harbor1",
      kind: "house",
      x: 34.5,
      z: 52.0,
      rotation: -0.75,
      name: "Harbormaster House",
      builtBy: "Quinn",
      builtDay: 18,
      roofColor: "slate",
    },
    {
      id: "house_harbor2",
      kind: "house",
      x: 39.0,
      z: 58.5,
      rotation: -1.15,
      name: "Sailmaker Cottage",
      builtBy: "Rhea",
      builtDay: 19,
      roofColor: "terra",
    },
    {
      id: "sign_harbor",
      kind: "signpost",
      x: 30.5,
      z: 52.5,
      rotation: -0.85,
      name: "Harbor Sign",
      builtBy: "Quinn",
      builtDay: 19,
      signText: "DELTA HARBOR\nOPEN TRADE PORT",
    },
  ];

  // Build real A* road network incrementally so later routes reuse earlier paved roads
  const roads: RoadSpec[] = [];
  const addRoad = (
    id: string,
    from: [number, number],
    to: [number, number],
    surface: "dirt" | "cobble"
  ) => {
    const waypoints = findPathAStar(from, to, structures, roads);
    roads.push({ id, from, to, surface, waypoints });
  };

  const hallFront: [number, number] = [westBankX - 3.0, 9.2];
  const marketWest: [number, number] = [eastBankX + 2.5, 10.5];
  const marketEast: [number, number] = [eastBankX + 9.0, 11.5];

  // 1. Main cobblestone avenue from Council Hall across Rivergate Bridge to Eastbank Market
  addRoad("road_main_bridge", hallFront, marketWest, "cobble");
  // 2. Westbank residential lanes connecting cottages & watchtower to Council Hall
  addRoad("road_west_south", [westBankX - 5.5, 15.0], hallFront, "cobble");
  addRoad("road_west_north", [westBankX - 6.0, -1.0], hallFront, "cobble");
  // 3. Eastbank trade road to Golden Plains Windmill Estate
  addRoad("road_to_plains", marketEast, [47.5, 17.5], "dirt");
  // 4. Highland mining trail from Golden Plains up to Eastern Ore Foundry
  addRoad("road_to_highlands", [50.0, 13.5], [54.0, -29.0], "dirt");
  // 5. Southern coastal road from Eastbank Market down to Delta Harbor Port
  addRoad("road_to_harbor", [eastBankX + 6.5, 15.0], [32.0, 53.5], "dirt");

  // Compute clean tree/rock clearing zones around all structures & road waypoints
  const clearings: ClearingZone[] = [];
  for (const s of structures) {
    const radius =
      s.kind === "farmstead"
        ? 8.8
        : s.kind === "bridge"
          ? 9.2
          : s.kind === "town_hall"
            ? 7.5
            : s.kind === "market"
              ? 6.8
              : s.kind === "dock"
                ? 5.5
                : s.kind === "signpost"
                  ? 2.2
                  : 4.8;
    clearings.push({ x: s.x, z: s.z, radius });
  }
  for (const r of roads) {
    for (let i = 0; i < r.waypoints.length; i++) {
      clearings.push({ x: r.waypoints[i][0], z: r.waypoints[i][1], radius: 2.5 });
    }
  }

  const mkPath = (a: [number, number], b: [number, number]) =>
    findPathAStar(a, b, structures, roads);

  const agents: AgentRenderSpec[] = [
    // Walking commuters crossing Rivergate Bridge between Council Hall & Market
    {
      id: "maya",
      name: "Maya",
      outfitColor: "#0284C7",
      accentColor: "#BAE6FD",
      hairColor: "#1E1B18",
      path: mkPath(hallFront, marketWest),
      cycleOffset: 11.5,
      speed: 2.4,
      activity: "walking",
      carryItem: "wood",
    },
    {
      id: "soren",
      name: "Soren",
      outfitColor: "#B45309",
      accentColor: "#FDE68A",
      hairColor: "#4A2E1B",
      path: mkPath(marketWest, [westBankX - 5.5, 15.0]),
      cycleOffset: 17.5,
      speed: 2.2,
      activity: "walking",
      carryItem: "wheat",
    },
    {
      id: "elena",
      name: "Elena",
      outfitColor: "#7C3AED",
      accentColor: "#DDD6FE",
      hairColor: "#2E1A12",
      path: mkPath([eastBankX + 5.5, 3.5], hallFront),
      cycleOffset: 14.0,
      speed: 2.3,
      activity: "walking",
      carryItem: "lantern",
    },
    {
      id: "liam",
      name: "Liam",
      outfitColor: "#15803D",
      accentColor: "#BBF7D0",
      hairColor: "#5C3A21",
      path: mkPath([westBankX - 5.5, 15.0], [eastBankX + 5.5, 18.5]),
      cycleOffset: 22.0,
      speed: 2.1,
      activity: "walking",
      carryItem: "wood",
    },
    // Conversing pair outside Basin Council Hall
    {
      id: "aria",
      name: "Aria",
      outfitColor: "#0F766E",
      accentColor: "#99F6E4",
      hairColor: "#18181B",
      path: [[westBankX - 2.6, 8.8]],
      cycleOffset: 0,
      speed: 0,
      activity: "talking",
      facingTarget: [westBankX - 1.1, 9.4],
      talkPartnerId: "kira",
    },
    {
      id: "kira",
      name: "Kira",
      outfitColor: "#BE123C",
      accentColor: "#FECDD3",
      hairColor: "#3F2316",
      path: [[westBankX - 1.1, 9.4]],
      cycleOffset: 0,
      speed: 0,
      activity: "talking",
      facingTarget: [westBankX - 2.6, 8.8],
      talkPartnerId: "aria",
    },
    // Conversing traders inside Eastbank Market
    {
      id: "dax",
      name: "Dax",
      outfitColor: "#C2410C",
      accentColor: "#FED7AA",
      hairColor: "#27272A",
      path: [[eastBankX + 4.4, 9.8]],
      cycleOffset: 0,
      speed: 0,
      activity: "talking",
      facingTarget: [eastBankX + 6.0, 10.4],
      talkPartnerId: "tessa",
    },
    {
      id: "tessa",
      name: "Tessa",
      outfitColor: "#1D4ED8",
      accentColor: "#BFDBFE",
      hairColor: "#78350F",
      path: [[eastBankX + 6.0, 10.4]],
      cycleOffset: 0,
      speed: 0,
      activity: "talking",
      facingTarget: [eastBankX + 4.4, 9.8],
      talkPartnerId: "dax",
    },
    // Westbank builder & scout
    {
      id: "niko",
      name: "Niko",
      outfitColor: "#4D7C0F",
      accentColor: "#D9F99D",
      hairColor: "#292524",
      path: mkPath([westBankX - 7.0, 0.5], hallFront),
      cycleOffset: 3.5,
      speed: 2.0,
      activity: "walking",
      carryItem: "wood",
    },
    {
      id: "gideon",
      name: "Gideon",
      outfitColor: "#334155",
      accentColor: "#94A3B8",
      hairColor: "#1F2937",
      path: mkPath([westBankX - 3.5, -4.5], hallFront),
      cycleOffset: 7.0,
      speed: 2.3,
      activity: "walking",
      carryItem: "lantern",
    },
    // Golden Plains farmers & long-distance grain caravan
    {
      id: "cora",
      name: "Cora",
      outfitColor: "#CA8A04",
      accentColor: "#FEF08A",
      hairColor: "#451A03",
      path: mkPath([46.0, 18.0], [56.5, 19.5]),
      cycleOffset: 4.0,
      speed: 1.9,
      activity: "walking",
      carryItem: "wheat",
    },
    {
      id: "finn",
      name: "Finn",
      outfitColor: "#166534",
      accentColor: "#86EFAC",
      hairColor: "#713F12",
      path: mkPath([45.0, 21.0], marketEast),
      cycleOffset: 12.0,
      speed: 2.5,
      activity: "walking",
      carryItem: "wheat",
    },
    {
      id: "orla",
      name: "Orla",
      outfitColor: "#9A3412",
      accentColor: "#FDBA74",
      hairColor: "#27201C",
      path: [[53.5, 19.8]],
      cycleOffset: 0,
      speed: 0,
      activity: "building",
      facingTarget: [51.0, 17.0],
    },
    {
      id: "bram",
      name: "Bram",
      outfitColor: "#0369A1",
      accentColor: "#7DD3FC",
      hairColor: "#3E2723",
      path: mkPath([50.0, 14.0], [54.0, -28.0]),
      cycleOffset: 15.0,
      speed: 2.6,
      activity: "walking",
      carryItem: "ore",
    },
    // Eastern Ore Highlands miners
    {
      id: "vance",
      name: "Vance",
      outfitColor: "#991B1B",
      accentColor: "#FCA5A5",
      hairColor: "#18181B",
      path: [[55.5, -28.8]],
      cycleOffset: 0,
      speed: 0,
      activity: "building",
      facingTarget: [56.0, -32.0],
    },
    {
      id: "jude",
      name: "Jude",
      outfitColor: "#57534E",
      accentColor: "#FBBF24",
      hairColor: "#292524",
      path: mkPath([54.5, -28.0], [64.0, -38.0]),
      cycleOffset: 5.0,
      speed: 2.0,
      activity: "walking",
      carryItem: "ore",
    },
    // Southern Harbor Port sailors & coastal traders
    {
      id: "quinn",
      name: "Quinn",
      outfitColor: "#0E7490",
      accentColor: "#A5F3FC",
      hairColor: "#1C1917",
      path: mkPath([32.5, 53.5], [29.0, 56.0]),
      cycleOffset: 1.5,
      speed: 1.8,
      activity: "walking",
      carryItem: "wood",
    },
    {
      id: "rhea",
      name: "Rhea",
      outfitColor: "#6D28D9",
      accentColor: "#C4B5FD",
      hairColor: "#431407",
      path: [[33.2, 54.8]],
      cycleOffset: 0,
      speed: 0,
      activity: "talking",
      facingTarget: [34.8, 55.6],
      talkPartnerId: "hugo",
    },
    {
      id: "hugo",
      name: "Hugo",
      outfitColor: "#047857",
      accentColor: "#6EE7B7",
      hairColor: "#27272A",
      path: [[34.8, 55.6]],
      cycleOffset: 0,
      speed: 0,
      activity: "talking",
      facingTarget: [33.2, 54.8],
      talkPartnerId: "rhea",
    },
    {
      id: "yara",
      name: "Yara",
      outfitColor: "#A16207",
      accentColor: "#FDE047",
      hairColor: "#1E1B18",
      path: mkPath([32.0, 53.5], [eastBankX + 6.5, 15.0]),
      cycleOffset: 8.0,
      speed: 2.5,
      activity: "walking",
      carryItem: "lantern",
    },
  ];

  cachedTown = {
    day: 20,
    structures,
    roads,
    agents,
    clearings,
  };
  return cachedTown;
}
