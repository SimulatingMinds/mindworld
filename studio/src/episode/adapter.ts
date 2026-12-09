import {
  AgentActivity,
  AgentRenderSpec,
  CarryItem,
  ClearingZone,
  RoadSpec,
  StructureSpec,
  TownSnapshot,
} from "../world/townTypes";
import { findPathAStar } from "../world/pathfinding";
import { SimDaySnapshot } from "./timelineTypes";

function toolToActivity(tool: string): AgentActivity {
  if (tool === "build_structure") return "building";
  if (tool === "speak" || tool === "propose_institution" || tool === "vote_institution") {
    return "talking";
  }
  if (tool === "gather") return "gathering";
  if (tool === "explore_move") return "walking";
  return "walking";
}

function toolToCarry(tool: string, food: number, ore: number): CarryItem {
  if (tool === "build_structure") return "wood";
  if (tool === "gather" && ore > 0) return "ore";
  if (tool === "gather" && food > 2) return "wheat";
  return "none";
}

/**
 * Converts a real simulation DaySnapshot (and previous day) into the exact 3D TownSnapshot
 * consumed by GenesisValley3D, with smooth cross-day agent paths and tree clearings.
 */
export function daySnapshotToTown(
  prevDay: SimDaySnapshot,
  currDay: SimDaySnapshot,
  dayFraction: number,
  useAStarRoads = true
): TownSnapshot {
  const structures: StructureSpec[] = currDay.structures.map((s) => ({
    id: s.id,
    kind: s.kind,
    x: s.x,
    z: s.z,
    rotation: s.rotation,
    name: s.name,
    builtBy: s.builtBy,
    builtDay: s.builtDay,
    spanLength: s.spanLength ?? undefined,
    signText: s.signText ?? undefined,
    roofColor: s.roofColor ?? undefined,
  }));

  const roads: RoadSpec[] = [];
  for (const r of currDay.roads) {
    const waypoints = useAStarRoads
      ? findPathAStar(r.from_pos, r.to_pos, structures, roads)
      : r.waypoints;
    roads.push({
      id: r.id,
      from: r.from_pos,
      to: r.to_pos,
      surface: r.surface,
      waypoints,
    });
  }

  const clearings: ClearingZone[] = [];
  for (const s of structures) {
    const radius =
      s.kind === "farmstead"
        ? 8.5
        : s.kind === "bridge"
          ? 9.0
          : s.kind === "town_hall"
            ? 7.2
            : s.kind === "market"
              ? 6.5
              : 4.6;
    clearings.push({ x: s.x, z: s.z, radius });
  }
  for (const r of roads) {
    for (let i = 0; i < r.waypoints.length; i += 2) {
      clearings.push({ x: r.waypoints[i][0], z: r.waypoints[i][1], radius: 2.3 });
    }
  }

  const prevMap = new Map(prevDay.agents.map((a) => [a.id, a]));
  const smoothT = dayFraction * dayFraction * (3 - 2 * dayFraction);

  const agents: AgentRenderSpec[] = currDay.agents
    .filter((a) => a.alive)
    .map((a) => {
      const prev = prevMap.get(a.id) || a;
      const dist = Math.hypot(a.x - prev.x, a.z - prev.z);
      // Smoothly interpolate within the same region, or step directly on long region jumps
      const x = dist < 45 ? prev.x + (a.x - prev.x) * smoothT : a.x;
      const z = dist < 45 ? prev.z + (a.z - prev.z) * smoothT : a.z;
      const activity = toolToActivity(a.last_tool);

      return {
        id: a.id,
        name: a.name,
        outfitColor: a.outfitColor,
        accentColor: a.accentColor,
        hairColor: a.hairColor,
        path:
          dist > 0.6 && dist < 45
            ? [
                [x, z],
                [a.x, a.z],
              ]
            : [[x, z]],
        cycleOffset: 0,
        speed: dist > 0.6 && dist < 45 ? 0.01 : 0,
        activity,
        carryItem: toolToCarry(a.last_tool, a.food + a.wheat, a.ore),
        facingTarget: [a.x + 0.1, a.z + 0.1],
      };
    });

  return {
    day: currDay.day,
    structures,
    roads,
    agents,
    clearings,
  };
}
