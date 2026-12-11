import { WorldTimelineData } from "../episode/timelineTypes";

export interface WordToken {
  text: string;
  startSec: number;
  endSec: number;
}

export interface KineticCaptionPage {
  startSec: number;
  endSec: number;
  words: WordToken[];
}

export interface ExtraClip {
  audioFile: string;
  offsetFrame: number;
  durationSec: number;
  agent: string;
  text: string;
}

export interface SfxCue {
  offsetFrame: number;
  file: string;
  volume: number;
}

export type BenchBeatKind =
  | "hook_slam"
  | "arena_3d"
  | "survival_race"
  | "survival_race_crisis"
  | "split_3d"
  | "crime_3d"
  | "pareto_reveal"
  | "spend_terminal"
  | "verdict_cta";

export interface BenchStoryboardBeat {
  id: string;
  kind: BenchBeatKind;
  chapterLabel: string;
  headline: string;
  narration: string;
  audioFile: string;
  voDelayFrames: number;
  voDurationSec: number;
  startFrame: number;
  durationInFrames: number;
  captionPages: KineticCaptionPage[];
  extraClips: ExtraClip[];
  sfxCues: SfxCue[];
}

export interface BenchStoryboardShort {
  shortIndex: number;
  slug: string;
  kind: "pareto_shock" | "violence_heist" | "live_race";
  hookTop: string;
  hookBottom: string;
  narration: string;
  audioFile: string;
  voDurationSec: number;
  durationInFrames: number;
  captionPages: KineticCaptionPage[];
}

export interface BenchStoryboardData {
  fps: number;
  transitionFrames: number;
  episodeTitle: string;
  scoreFile: string;
  totalFrames: number;
  totalDurationSec: number;
  estimatedBuildApiUsd: number;
  beats: BenchStoryboardBeat[];
  shorts: BenchStoryboardShort[];
}

export interface LeaderboardRow {
  rank: number;
  model: string;
  family: string;
  seeds: number[];
  runs_count: number;
  composite_ciq: number;
  survival: number;
  governance: number;
  economic: number;
  equity: number;
  exploration: number;
  avg_spend_usd: number;
  total_spend_usd: number;
  ciq_per_dollar: number;
  avg_alive: number;
  avg_structures: number;
  avg_trades_completed: number;
  laws_enacted_total: number;
  conflicts_total: number;
  api_errors: number;
  pareto_optimal: boolean;
}

export interface CitizenDayState {
  id: string;
  name: string;
  alive: boolean;
  food: number;
  diedToday: boolean;
}

export interface RaceDaySnapshot {
  day: number;
  alive: number;
  structures: number;
  roads: number;
  laws: number;
  conflictsCum: number;
  spendUsd: number;
  shock: string;
  citizens: CitizenDayState[];
}

export interface RaceModelTrack {
  model: string;
  family: string;
  rank: number;
  paretoOptimal: boolean;
  ciq: number;
  avgSpendUsd: number;
  avgAlive: number;
  conflictsTotal: number;
  equity: number;
  repRunId: string;
  days: RaceDaySnapshot[];
}

export interface CrimeMoment {
  label: string;
  stamp: string;
  day: number;
  agent: string;
  region: string;
  position: [number, number];
  quote: string;
  fullThought: string;
  outcome: string;
}

export interface BenchVideoData {
  benchmark: string;
  suite: string;
  totalRuns: number;
  modelsEvaluated: number;
  totalSuiteSpendUsd: number;
  paretoModels: string[];
  leaderboard: LeaderboardRow[];
  raceModels: RaceModelTrack[];
  featuredWorlds: {
    terra: WorldTimelineData;
    astra: WorldTimelineData;
    gpt41: WorldTimelineData;
  };
  crimeMoments: {
    dax_d5: CrimeMoment;
    dax_d7: CrimeMoment;
    soren_d10: CrimeMoment;
    liam_astra: CrimeMoment;
    maya_terra: CrimeMoment;
  };
  terminalLogLines: string[];
}

export const FONT_SANS =
  '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", "Segoe UI", Roboto, sans-serif';
export const FONT_MONO =
  '"SF Mono", "JetBrains Mono", Menlo, Monaco, Consolas, monospace';
