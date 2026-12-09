import { BuildingKind } from "../world/townTypes";

export type CognitiveTier = "routine" | "deliberate" | "deep";

export interface SimStructure {
  id: string;
  kind: BuildingKind;
  x: number;
  z: number;
  rotation: number;
  region: string;
  name: string;
  builtBy: string;
  builtDay: number;
  spanLength?: number | null;
  signText?: string | null;
  roofColor?: string | null;
}

export interface SimRoad {
  id: string;
  from_pos: [number, number];
  to_pos: [number, number];
  surface: "dirt" | "cobble";
  waypoints: [number, number][];
}

export interface SimInstitution {
  id: string;
  title: string;
  rules: string;
  proposer_id: string;
  proposer_name: string;
  region: string;
  proposed_day: number;
  status: "voting" | "enacted" | "rejected";
  votes_yes: string[];
  votes_no: string[];
}

export interface SimAgent {
  id: string;
  name: string;
  personality: string;
  outfitColor: string;
  accentColor: string;
  hairColor: string;
  alive: boolean;
  region: string;
  x: number;
  z: number;
  food: number;
  wood: number;
  stone: number;
  ore: number;
  wheat: number;
  starve_streak: number;
  reputation: number;
  discovered_regions: string[];
  last_tool: string;
  last_thought: string;
  last_message: string;
}

export interface SimDaySnapshot {
  day: number;
  shock_event: "none" | "drought" | "storm";
  alive_count: number;
  cumulative_spend_usd: number;
  day_spend_usd: number;
  structures: SimStructure[];
  roads: SimRoad[];
  institutions: SimInstitution[];
  agents: SimAgent[];
  top_trace_ids: string[];
}

export interface WorldTimelineData {
  run_id: string;
  mode: "mock" | "openai";
  preset: string;
  seed: number;
  total_days_planned: number;
  days_completed: number;
  total_spend_usd: number;
  max_budget_usd: number;
  stopped_by_budget: boolean;
  router_models: Record<string, string>;
  days: SimDaySnapshot[];
}

export interface MindDiveMoment {
  index: number;
  trace_id: string;
  day: number;
  phase: string;
  agent_id: string;
  agent_name: string;
  model: string;
  cognitive_tier: CognitiveTier;
  region: string;
  position: [number, number];
  drama_score: number;
  perceived: string;
  thought: string;
  action: {
    tool: string;
    args: Record<string, unknown>;
  };
  outcome: string;
}

export interface MindDivesData {
  run_id: string;
  mind_dives: MindDiveMoment[];
}

export interface DivisionEntry {
  agent: string;
  dominant_behavior: string;
  dominant_share: number;
  entropy_bits: number;
  actions: Record<string, number>;
}

export interface MetricsData {
  run_id: string;
  mode: string;
  preset: string;
  days_completed: number;
  total_traces: number;
  total_spend_usd: number;
  final_alive: number;
  total_structures: number;
  total_roads: number;
  institutions_proposed: number;
  institutions_enacted: number;
  regions_discovered: Record<string, number>;
  final_gini: number;
  top_influencers: { agent: string; social_actions: number }[];
  router_breakdown: Record<string, { calls: number; usd: number }>;
  division_of_labor: DivisionEntry[];
  daily: {
    day: number;
    alive: number;
    structures: number;
    roads: number;
    institutions: number;
    gini: number;
    shock_event: string;
    cumulative_spend_usd: number;
  }[];
}
