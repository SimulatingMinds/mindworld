/**
 * Shared data contract between MindWorld's 3D studio renderer
 * and the autonomous free-will agent simulation engine.
 */

export type BuildingKind =
  | "bridge"
  | "house"
  | "town_hall"
  | "market"
  | "farmstead"
  | "workshop"
  | "dock"
  | "watchtower"
  | "signpost";

export interface StructureSpec {
  id: string;
  kind: BuildingKind;
  x: number;
  z: number;
  rotation: number;
  name: string;
  builtBy: string;
  builtDay: number;
  /** Optional custom bridge span length across riverbanks */
  spanLength?: number;
  /** Optional agent-authored text rendered onto a 3D wooden signpost */
  signText?: string;
  /** Optional accent roof color override */
  roofColor?: string;
}

export interface RoadSpec {
  id: string;
  from: [number, number];
  to: [number, number];
  surface: "dirt" | "cobble";
  waypoints: [number, number][];
}

export type AgentActivity =
  | "walking"
  | "building"
  | "talking"
  | "gathering"
  | "resting";

export type CarryItem = "none" | "wood" | "wheat" | "ore" | "lantern";

export interface AgentRenderSpec {
  id: string;
  name: string;
  outfitColor: string;
  accentColor: string;
  hairColor: string;
  skinColor?: string;
  path: [number, number][];
  cycleOffset: number;
  speed: number;
  activity: AgentActivity;
  carryItem?: CarryItem;
  speechText?: string;
  facingTarget?: [number, number];
  talkPartnerId?: string;
}

export interface ClearingZone {
  x: number;
  z: number;
  radius: number;
}

export interface TownSnapshot {
  day: number;
  structures: StructureSpec[];
  roads: RoadSpec[];
  agents: AgentRenderSpec[];
  clearings: ClearingZone[];
}
