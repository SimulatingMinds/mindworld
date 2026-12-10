import React, { useMemo } from "react";
import * as THREE from "three";
import {
  AbsoluteFill,
  Easing,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Audio } from "@remotion/media";
import { ThreeCanvas } from "@remotion/three";
import { CameraRig, GenesisValley3D } from "../world/GenesisValley3D";
import { TimeOfDayPreset } from "../world/SkyAtmosphere";
import { valleyHeight } from "../world/terrain";
import { getSampleLivingTown } from "../world/sampleTown";
import { daySnapshotToTown } from "../episode/adapter";
import { EpisodeHud } from "../episode/EpisodeHud";
import { MindDiveCard } from "../episode/MindDiveCard";
import { TelemetryOutro } from "../episode/TelemetryOutro";
import { DocumentaryChrome } from "../episode/DocumentaryChrome";
import { LiveCalloutItem, LiveEventTicker } from "../episode/LiveEventTicker";
import { CaptionChunk, DocumentaryCaptions } from "../episode/DocumentaryCaptions";
import { ColdOpenOverlay } from "../episode/ColdOpenOverlay";
import { AIArchitectureCard } from "../episode/AIArchitectureCard";
import { EnvironmentRulesCard } from "../episode/EnvironmentRulesCard";
import { DeathAutopsyCard } from "../episode/DeathAutopsyCard";
import {
  MetricsData,
  MindDiveMoment,
  MindDivesData,
  SimDaySnapshot,
  WorldTimelineData,
} from "../episode/timelineTypes";

import worldTimelineRaw from "../data/world_timeline.json";
import metricsRaw from "../data/metrics.json";
import mindDivesRaw from "../data/mind_dives.json";
import storyboardRaw from "../data/episode_storyboard.json";

const TIMELINE = worldTimelineRaw as unknown as WorldTimelineData;
const METRICS = metricsRaw as unknown as MetricsData;
const MIND_DIVES = mindDivesRaw as unknown as MindDivesData;

interface SfxCue {
  offsetFrame: number;
  file: string;
  volume: number;
}

interface StoryboardBeat {
  id: string;
  kind:
    | "hook"
    | "ai_models"
    | "env_setup"
    | "observing"
    | "timelapse"
    | "mind_dive"
    | "crisis_drought"
    | "autopsy"
    | "crisis_storm"
    | "verdict";
  chapterLabel: string;
  headline: string;
  dayStart: number;
  dayEnd: number;
  focusRegion: string;
  startFrame: number;
  durationInFrames: number;
  voDelayFrames: number;
  voDurationSec: number;
  audioFile: string;
  narration: string;
  captions: CaptionChunk[];
  sfxCues: SfxCue[];
  callouts: LiveCalloutItem[];
  dive: MindDiveMoment | null;
}

interface ShortStoryboard {
  diveIndex: number;
  hookTitle: string;
  setupFrames?: number;
  envBadges?: string[];
  audioFile: string;
  voDurationSec: number;
  durationInFrames: number;
  narration: string;
  captions: CaptionChunk[];
}

interface EpisodeStoryboard {
  run_id: string;
  fps: number;
  episodeTitle: string;
  thumbnailLines: string[];
  scoreFile: string;
  totalFrames: number;
  totalDurationSec: number;
  beats: StoryboardBeat[];
  shorts: ShortStoryboard[];
}

const STORYBOARD = storyboardRaw as unknown as EpisodeStoryboard;

const GL_CONFIG = {
  antialias: true,
  toneMapping: THREE.ACESFilmicToneMapping,
  toneMappingExposure: 1.12,
};

const REGION_ANCHORS: Record<string, [number, number]> = {
  central_basin: [4, 6],
  golden_plains: [56, 18],
  ore_highlands: [62, -46],
  western_timberlands: [-56, -4],
  harbor_delta: [26, 56],
  alpine_peaks: [-6, -72],
};

export function getEpisodeDurationFrames(): number {
  return STORYBOARD.totalFrames;
}

export function getShortDurationFrames(diveIndex = 0): number {
  const shorts = STORYBOARD.shorts || [];
  if (shorts.length === 0) return 450;
  const s = shorts[diveIndex % shorts.length];
  return s?.durationInFrames || 450;
}

/** Deterministic glowing selection beacon around the focused agent during a Mind Dive. */
const MindDiveBeacon3D: React.FC<{
  x: number;
  z: number;
  localFrame: number;
}> = ({ x, z, localFrame }) => {
  const groundY = Math.max(0.15, valleyHeight(x, z));
  const pulse = 1 + 0.16 * Math.sin(localFrame * 0.18);
  const ringOpacity = 0.55 + 0.35 * Math.sin(localFrame * 0.18);

  return (
    <group position={[x, groundY + 0.22, z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[pulse, pulse, 1]}>
        <ringGeometry args={[1.35, 1.85, 40]} />
        <meshBasicMaterial
          color="#38BDF8"
          transparent
          opacity={ringOpacity}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[1.35 + (pulse - 1) * 1.4, 1.35 + (pulse - 1) * 1.4, 1]}
      >
        <ringGeometry args={[2.1, 2.38, 40]} />
        <meshBasicMaterial
          color="#A78BFA"
          transparent
          opacity={ringOpacity * 0.65}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position={[0, 4.2, 0]}>
        <cylinderGeometry args={[0.18, 0.9, 8.4, 20, 1, true]} />
        <meshBasicMaterial
          color="#38BDF8"
          transparent
          opacity={0.14}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
};

function countDiscoveredRegions(daySnap: SimDaySnapshot): number {
  const found = new Set<string>();
  for (const agent of daySnap.agents) {
    for (const r of agent.discovered_regions) {
      found.add(r);
    }
  }
  return Math.max(1, found.size);
}

function safeCameraOverPoint(
  targetX: number,
  targetZ: number,
  angleRad: number,
  radius: number,
  heightAboveTarget: number
): { camPos: [number, number, number]; targetPos: [number, number, number] } {
  const targetY = Math.max(0.4, valleyHeight(targetX, targetZ)) + 1.4;
  const cx = targetX + Math.cos(angleRad) * radius;
  const cz = targetZ + Math.sin(angleRad) * radius;
  const groundAtCam = valleyHeight(cx, cz);
  const cy = Math.max(groundAtCam + 4.5, targetY + heightAboveTarget);
  return {
    camPos: [cx, cy, cz],
    targetPos: [targetX, targetY, targetZ],
  };
}

function getDayByNumber(dayNum: number): {
  curr: SimDaySnapshot;
  prev: SimDaySnapshot;
} {
  const days = TIMELINE.days;
  const idx = Math.max(
    0,
    Math.min(days.length - 1, days.findIndex((d) => d.day >= dayNum))
  );
  const safeIdx = idx < 0 ? days.length - 1 : idx;
  return {
    curr: days[safeIdx],
    prev: days[Math.max(0, safeIdx - 1)],
  };
}

/**
 * Fern / Veritasium High-Retention 16:9 Sci-Fi Documentary Episode:
 * Frame-accurate audio-scored 9-beat edit with cold-open hook, multi-angle biome director,
 * building pop-in speed-ramps, live quote ticker, crisis grading, Mind Dives, and Telemetry Outro.
 */
export const MindWorldEpisode: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();

  const activeBeat =
    STORYBOARD.beats.find(
      (b) => frame >= b.startFrame && frame < b.startFrame + b.durationInFrames
    ) || STORYBOARD.beats[STORYBOARD.beats.length - 1];

  const localFrame = frame - activeBeat.startFrame;
  const beatProgress = localFrame / Math.max(1, activeBeat.durationInFrames - 1);
  const voElapsedSec = (localFrame - activeBeat.voDelayFrames) / fps;

  // Detect Verdict Outro tail (last 165 frames of the verdict beat)
  const outroDuration = 165;
  const outroStartInBeat = Math.max(30, activeBeat.durationInFrames - outroDuration);
  const isOutro =
    activeBeat.kind === "verdict" && localFrame >= outroStartInBeat;
  const outroLocalFrame = Math.max(0, localFrame - outroStartInBeat);

  // Resolve simulated day + dayProgress for the current beat
  let simDayNum = activeBeat.dayStart;
  let dayFrac = 1;
  let shockOverride: "none" | "drought" | "storm" | null = null;

  if (activeBeat.kind === "hook") {
    if (localFrame < 54) {
      simDayNum = TIMELINE.days_completed; // Day 45 glowing twilight flash-forward!
    } else if (localFrame < 102) {
      simDayNum = Math.min(17, TIMELINE.days_completed); // Day 17 Great Drought flash!
      shockOverride = "drought";
    } else if (localFrame < 148) {
      simDayNum = Math.min(32, TIMELINE.days_completed); // Day 32 Freezing Storm flash!
      shockOverride = "storm";
    } else {
      simDayNum = 1; // Hard cut to empty Day 1 wilderness!
    }
  } else if (activeBeat.kind === "ai_models") {
    simDayNum = TIMELINE.days_completed;
    dayFrac = 1;
  } else if (activeBeat.kind === "env_setup" || activeBeat.kind === "observing") {
    simDayNum = 1;
    dayFrac = 1;
  } else if (activeBeat.kind === "autopsy") {
    simDayNum = Math.min(17, TIMELINE.days_completed);
    dayFrac = 1;
    shockOverride = "drought";
  } else if (activeBeat.kind === "mind_dive" && activeBeat.dive) {
    simDayNum = activeBeat.dive.day;
    dayFrac = 1;
  } else {
    const span = Math.max(0, activeBeat.dayEnd - activeBeat.dayStart);
    const exactDay = activeBeat.dayStart + span * beatProgress;
    simDayNum = Math.floor(exactDay);
    dayFrac = span > 0 ? exactDay - simDayNum : beatProgress;
  }

  const { curr: currDay, prev: prevDay } = getDayByNumber(simDayNum);
  const isStaticDayBeat =
    activeBeat.kind === "mind_dive" ||
    activeBeat.kind === "hook" ||
    activeBeat.kind === "ai_models" ||
    activeBeat.kind === "env_setup" ||
    activeBeat.kind === "observing" ||
    activeBeat.kind === "autopsy";
  const quantizedStep = isStaticDayBeat ? 12 : Math.round(dayFrac * 12);

  const town = useMemo(
    () => daySnapshotToTown(prevDay, currDay, quantizedStep / 12, true),
    [prevDay, currDay, quantizedStep]
  );

  // Dynamic Multi-Angle Camera Director (cuts every ~85 frames / ~2.8s during timelapse!)
  let camPos: [number, number, number];
  let camTarget: [number, number, number];
  let timeOfDay: TimeOfDayPreset = "golden_hour";
  let shadowSpan = 74;

  if (activeBeat.kind === "hook") {
    if (localFrame < 54) {
      // Twilight low fly-through of finished capital
      const t = localFrame / 54;
      const rig = safeCameraOverPoint(4, 4, 0.8 + t * 0.4, 34 - t * 6, 12);
      camPos = rig.camPos;
      camTarget = rig.targetPos;
      timeOfDay = "twilight";
      shadowSpan = 68;
    } else if (localFrame < 102) {
      // Drought crisis high aerial
      const t = (localFrame - 54) / 48;
      const rig = safeCameraOverPoint(0, 6, 1.4 + t * 0.45, 48, 24);
      camPos = rig.camPos;
      camTarget = rig.targetPos;
      timeOfDay = "golden_hour";
      shadowSpan = 86;
    } else if (localFrame < 148) {
      // Freezing Storm sweep over Harbor Delta
      const t = (localFrame - 102) / 46;
      const rig = safeCameraOverPoint(24, 52, 1.1 + t * 0.4, 36, 15);
      camPos = rig.camPos;
      camTarget = rig.targetPos;
      timeOfDay = "twilight";
      shadowSpan = 76;
    } else {
      // Dramatic zoom-in onto Day 1 empty continent
      const t = (localFrame - 148) / Math.max(1, activeBeat.durationInFrames - 148);
      const rig = safeCameraOverPoint(2, 4, 0.9 + t * 0.55, 68 - t * 28, 30 - t * 14);
      camPos = rig.camPos;
      camTarget = rig.targetPos;
      timeOfDay = "golden_hour";
      shadowSpan = 90;
    }
  } else if (activeBeat.kind === "ai_models") {
    const rig = safeCameraOverPoint(4, 6, 0.8 + beatProgress * 0.7, 46, 18);
    camPos = rig.camPos;
    camTarget = rig.targetPos;
    timeOfDay = "twilight";
    shadowSpan = 76;
  } else if (activeBeat.kind === "env_setup") {
    const rig = safeCameraOverPoint(6, 0, 0.9 + beatProgress * 1.1, 92 - beatProgress * 18, 38);
    camPos = rig.camPos;
    camTarget = rig.targetPos;
    timeOfDay = "golden_hour";
    shadowSpan = 108;
  } else if (activeBeat.kind === "observing") {
    const rig = safeCameraOverPoint(2, 4, 1.3 + beatProgress * 0.65, 50, 20);
    camPos = rig.camPos;
    camTarget = rig.targetPos;
    timeOfDay = "golden_hour";
    shadowSpan = 82;
  } else if (activeBeat.kind === "autopsy") {
    const rig = safeCameraOverPoint(0, 6, 1.1 + beatProgress * 0.6, 44, 19);
    camPos = rig.camPos;
    camTarget = rig.targetPos;
    timeOfDay = "twilight";
    shadowSpan = 74;
  } else if (activeBeat.kind === "mind_dive" && activeBeat.dive) {
    const [dx, dz] = activeBeat.dive.position;
    const sweepT = interpolate(localFrame, [0, activeBeat.durationInFrames], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.sin),
    });
    const angle = interpolate(sweepT, [0, 1], [0.75, 1.55]);
    const radius = interpolate(sweepT, [0, 0.16, 1], [30, 15.5, 14.0]);
    const rig = safeCameraOverPoint(dx + 3.2, dz, angle, radius, 7.0);
    camPos = rig.camPos;
    camTarget = rig.targetPos;
    timeOfDay = activeBeat.dive.phase === "evening" ? "twilight" : "golden_hour";
    shadowSpan = 48;
  } else if (activeBeat.kind === "verdict") {
    const t = Math.min(1, localFrame / Math.max(1, outroStartInBeat));
    const rig = safeCameraOverPoint(6, 8, 0.7 + t * 0.9, 44 + t * 16, 18 + t * 10);
    camPos = rig.camPos;
    camTarget = rig.targetPos;
    timeOfDay = "twilight";
    shadowSpan = 82;
  } else {
    // Fast multi-angle cuts every 85 frames (~2.8s) across biomes and low street-level shots!
    const shotLen = 85;
    const shotIdx = Math.floor(localFrame / shotLen);
    const shotT = (localFrame % shotLen) / shotLen;
    const biomeList = [
      activeBeat.focusRegion,
      "central_basin",
      "golden_plains",
      "harbor_delta",
      "ore_highlands",
    ];
    const targetRegion = biomeList[shotIdx % biomeList.length] || "central_basin";
    const [rx, rz] = REGION_ANCHORS[targetRegion] || [4, 6];

    if (shotIdx % 3 === 0) {
      // Low dramatic street-level tracking shot!
      const rig = safeCameraOverPoint(rx, rz, 0.75 + shotT * 0.42, 24 - shotT * 3, 8.5);
      camPos = rig.camPos;
      camTarget = rig.targetPos;
      shadowSpan = 56;
    } else if (shotIdx % 3 === 1) {
      // High sweeping biome crane shot
      const rig = safeCameraOverPoint(rx, rz, 1.5 + shotT * 0.48, 48, 22);
      camPos = rig.camPos;
      camTarget = rig.targetPos;
      shadowSpan = 84;
    } else {
      // Diagonal pull-back reveal
      const rig = safeCameraOverPoint(rx, rz, 2.15 + shotT * 0.35, 30 + shotT * 14, 13 + shotT * 6);
      camPos = rig.camPos;
      camTarget = rig.targetPos;
      shadowSpan = 72;
    }

    timeOfDay =
      activeBeat.kind === "crisis_storm" || shotIdx % 3 === 2
        ? "twilight"
        : "golden_hour";
  }

  const effectiveShock: "none" | "drought" | "storm" =
    shockOverride ??
    (activeBeat.kind === "crisis_drought"
      ? "drought"
      : activeBeat.kind === "crisis_storm"
        ? "storm"
        : currDay.shock_event);

  const regionsMapped = countDiscoveredRegions(currDay);
  const initialAgents = TIMELINE.days[0]?.agents.length || 20;
  const isInfoOverlayBeat =
    activeBeat.kind === "ai_models" ||
    activeBeat.kind === "env_setup" ||
    activeBeat.kind === "observing" ||
    activeBeat.kind === "autopsy";
  const showHudAndTicker =
    activeBeat.kind !== "hook" && activeBeat.kind !== "mind_dive" && !isInfoOverlayBeat;

  return (
    <AbsoluteFill style={{ backgroundColor: "#04070E" }}>
      {/* Continuous dark-synth Fern/Veritasium background score with smooth ducking */}
      <Audio
        src={staticFile(STORYBOARD.scoreFile)}
        loop
        volume={(f) => {
          const b = STORYBOARD.beats.find(
            (x) => f >= x.startFrame && f < x.startFrame + x.durationInFrames
          );
          if (!b) return 0.2;
          const lf = f - b.startFrame;
          const voActive = lf >= b.voDelayFrames && lf <= b.voDelayFrames + b.voDurationSec * fps;
          const fadeEnd = interpolate(
            f,
            [STORYBOARD.totalFrames - 60, STORYBOARD.totalFrames],
            [1, 0],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
          );
          return (voActive ? 0.16 : 0.28) * fadeEnd;
        }}
      />

      {/* Beat Voiceover Narration + Frame-Accurate SFX Cues */}
      {STORYBOARD.beats.map((b) => (
        <React.Fragment key={`aud-${b.id}`}>
          <Sequence from={b.startFrame + b.voDelayFrames} durationInFrames={b.durationInFrames}>
            <Audio src={staticFile(b.audioFile)} volume={0.98} />
          </Sequence>
          {b.sfxCues.map((cue, ci) => (
            <Sequence key={`sfx-${b.id}-${ci}`} from={b.startFrame + cue.offsetFrame}>
              <Audio src={staticFile(cue.file)} volume={cue.volume} />
            </Sequence>
          ))}
        </React.Fragment>
      ))}

      {/* Visual Layer */}
      {isOutro ? (
        <TelemetryOutro metrics={METRICS} localFrame={outroLocalFrame} />
      ) : (
        <>
          <ThreeCanvas width={width} height={height} shadows="soft" gl={GL_CONFIG}>
            <CameraRig position={camPos} target={camTarget} fov={44} />
            <GenesisValley3D
              frame={
                activeBeat.kind === "mind_dive"
                  ? activeBeat.startFrame + Math.floor(localFrame * 0.28)
                  : frame
              }
              timeOfDay={timeOfDay}
              shadowTarget={camTarget}
              shadowSpan={shadowSpan}
              town={town}
              currentDay={isStaticDayBeat ? undefined : currDay.day}
              dayProgress={dayFrac}
            />
            {activeBeat.kind === "mind_dive" && activeBeat.dive && (
              <MindDiveBeacon3D
                x={activeBeat.dive.position[0]}
                z={activeBeat.dive.position[1]}
                localFrame={localFrame}
              />
            )}
          </ThreeCanvas>

          {/* Documentary Chrome: cinema bars, vignette, drought/storm grading, chapter sting */}
          <DocumentaryChrome
            shockEvent={effectiveShock}
            chapterLabel={activeBeat.chapterLabel}
            headline={activeBeat.headline}
            beatLocalFrame={localFrame}
            globalFrame={frame}
            showChapterSting={showHudAndTicker}
          />

          {activeBeat.kind === "hook" && (
            <ColdOpenOverlay
              localFrame={localFrame}
              durationInFrames={activeBeat.durationInFrames}
              headline={activeBeat.headline}
            />
          )}

          {activeBeat.kind === "ai_models" && (
            <AIArchitectureCard metrics={METRICS} localFrame={localFrame} />
          )}

          {activeBeat.kind === "env_setup" && (
            <EnvironmentRulesCard mode="setup" localFrame={localFrame} />
          )}

          {activeBeat.kind === "observing" && (
            <EnvironmentRulesCard mode="observing" localFrame={localFrame} />
          )}

          {activeBeat.kind === "autopsy" && (
            <DeathAutopsyCard localFrame={localFrame} />
          )}

          {activeBeat.kind === "mind_dive" && activeBeat.dive && (
            <MindDiveCard
              dive={activeBeat.dive}
              localFrame={localFrame}
              layout="landscape"
            />
          )}

          {showHudAndTicker && (
            <>
              <EpisodeHud
                daySnap={currDay}
                totalDays={TIMELINE.days_completed}
                initialAgents={initialAgents}
                mode={TIMELINE.mode}
                regionsMappedCount={regionsMapped}
              />
              <LiveEventTicker
                callouts={activeBeat.callouts}
                beatLocalFrame={localFrame}
                beatDurationFrames={activeBeat.durationInFrames}
              />
            </>
          )}
        </>
      )}

      {/* Synced High-Contrast Fern/Veritasium Subtitles */}
      <DocumentaryCaptions
        captions={activeBeat.captions}
        voElapsedSec={voElapsedSec}
        layout="landscape"
      />
    </AbsoluteFill>
  );
};

export interface MindDiveShortProps {
  diveIndex?: number;
}

/**
 * 9:16 Vertical YouTube Short (1080x1920, 30fps):
 * Phase 1 (0..setupFrames = 4.5s): Wide 6-biome 3D aerial establishing the exact environment & stakes.
 * Phase 2 (setupFrames..end): Whip-zoom into the focused agent with glowing Mind Dive beacon + causal trace.
 */
export const MindDiveShort: React.FC<MindDiveShortProps> = ({ diveIndex = 0 }) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames, fps } = useVideoConfig();

  const dives = MIND_DIVES.mind_dives;
  const safeIdx = ((diveIndex % dives.length) + dives.length) % dives.length;
  const dive = dives[safeIdx];

  const shortMeta =
    STORYBOARD.shorts?.find((s) => s.diveIndex === safeIdx) || STORYBOARD.shorts?.[0];

  const setupFrames = shortMeta?.setupFrames ?? 135;
  const isSetupPhase = frame < setupFrames;
  const diveLocalFrame = Math.max(0, frame - setupFrames);

  const dayIdx = Math.max(
    0,
    TIMELINE.days.findIndex((d) => d.day === dive.day)
  );
  const currDay = TIMELINE.days[dayIdx] || TIMELINE.days[0];
  const prevDay = TIMELINE.days[Math.max(0, dayIdx - 1)] || currDay;

  const town = useMemo(
    () => daySnapshotToTown(prevDay, currDay, 1, true),
    [prevDay, currDay]
  );

  const [dx, dz] = dive.position;
  let camPos: [number, number, number];
  let camTarget: [number, number, number];
  let fov = 50;
  let shadowSpan = 48;

  if (isSetupPhase) {
    // Wide sweeping aerial establishing the 6-biome 3D continent & settlement!
    const t = frame / Math.max(1, setupFrames - 1);
    const rig = safeCameraOverPoint(10, 8, 0.7 + t * 0.55, 78 - t * 18, 34 - t * 8);
    camPos = rig.camPos;
    camTarget = rig.targetPos;
    fov = 52;
    shadowSpan = 96;
  } else {
    const diveSpan = Math.max(1, durationInFrames - setupFrames - 1);
    const sweepT = diveLocalFrame / diveSpan;
    const angle = interpolate(sweepT, [0, 1], [0.55, 2.05]);
    const radius = interpolate(sweepT, [0, 0.14, 1], [36, 14.5, 16.5]);
    const rig = safeCameraOverPoint(dx, dz, angle, radius, 7.0);
    camPos = rig.camPos;
    camTarget = [rig.targetPos[0], rig.targetPos[1] - 1.1, rig.targetPos[2]];
    fov = 50;
    shadowSpan = 46;
  }

  const timeOfDay: TimeOfDayPreset =
    isSetupPhase ? "golden_hour" : dive.phase === "evening" ? "twilight" : "golden_hour";

  const voDelayFrames = 8;
  const voElapsedSec = (frame - voDelayFrames) / fps;

  // Fade out Premise overlay cleanly right before the whip-zoom cut
  const setupFadeOut = interpolate(
    frame,
    [setupFrames - 12, setupFrames],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const setupFadeIn = interpolate(frame, [0, 10], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const cutFlash = interpolate(Math.abs(frame - setupFrames), [0, 5], [0.5, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const envBadges = shortMeta?.envBadges || [
    "20 FREE AI AGENTS",
    "6-BIOME 3D WORLD",
    "ZERO LAWS · ZERO JOBS",
    "ONLY 4 FARMS ALLOWED",
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: "#04070E" }}>
      <Audio src={staticFile(STORYBOARD.scoreFile)} loop volume={0.2} />
      <Sequence from={0}>
        <Audio src={staticFile("audio/sfx_boom.mp3")} volume={0.62} />
      </Sequence>
      <Sequence from={Math.max(0, setupFrames - 8)}>
        <Audio src={staticFile("audio/sfx_whoosh.mp3")} volume={0.62} />
      </Sequence>
      <Sequence from={setupFrames}>
        <Audio src={staticFile("audio/sfx_gavel.mp3")} volume={0.48} />
      </Sequence>
      {shortMeta && (
        <Sequence from={voDelayFrames}>
          <Audio src={staticFile(shortMeta.audioFile)} volume={1.0} />
        </Sequence>
      )}

      <ThreeCanvas width={width} height={height} shadows="soft" gl={GL_CONFIG}>
        <CameraRig position={camPos} target={camTarget} fov={fov} />
        <GenesisValley3D
          frame={Math.floor(frame * 0.45)}
          timeOfDay={timeOfDay}
          shadowTarget={camTarget}
          shadowSpan={shadowSpan}
          town={town}
        />
        {!isSetupPhase && (
          <MindDiveBeacon3D x={dx} z={dz} localFrame={diveLocalFrame} />
        )}
      </ThreeCanvas>

      {/* Phase 1: Self-Contained 4.5s Premise & Environment Cold Open */}
      {isSetupPhase && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            opacity: setupFadeIn * setupFadeOut,
            fontFamily:
              '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
            color: "#F8FAFC",
            background:
              "radial-gradient(ellipse at center, rgba(6,10,20,0.48) 0%, rgba(6,10,20,0.22) 48%, rgba(6,10,20,0.72) 100%)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "120px 56px 260px 56px",
          }}
        >
          {/* Top Experiment Tag */}
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 12,
              background: "rgba(244, 63, 94, 0.24)",
              border: "2px solid rgba(251, 113, 133, 0.85)",
              borderRadius: 999,
              padding: "12px 30px",
              fontSize: 26,
              fontWeight: 900,
              letterSpacing: "0.16em",
              color: "#FDA4AF",
              boxShadow: "0 0 28px rgba(244, 63, 94, 0.35)",
            }}
          >
            <span
              style={{
                width: 12,
                height: 12,
                borderRadius: 999,
                background: "#FB7185",
                boxShadow: "0 0 12px #FB7185",
              }}
            />
            FREE-WILL AI EXPERIMENT
          </div>

          {/* Center Premise Headline */}
          <div style={{ textAlign: "center", display: "flex", flexDirection: "column", gap: 14 }}>
            <div
              style={{
                fontSize: 36,
                fontWeight: 800,
                letterSpacing: "0.06em",
                color: "#CBD5E1",
                textShadow: "0 6px 22px rgba(0,0,0,0.92)",
              }}
            >
              WHAT HAPPENS WHEN YOU LEAVE
            </div>
            <div
              style={{
                fontSize: 82,
                fontWeight: 900,
                lineHeight: 0.98,
                color: "#FFFFFF",
                textShadow: "0 10px 34px rgba(0,0,0,0.95)",
              }}
            >
              20 AI AGENTS
            </div>
            <div
              style={{
                fontSize: 56,
                fontWeight: 900,
                lineHeight: 1.04,
                color: "#38BDF8",
                textShadow: "0 8px 28px rgba(0,0,0,0.95)",
              }}
            >
              IN AN EMPTY 3D WORLD?
            </div>
          </div>

          {/* 2x2 Crisp Environment Spec Badges */}
          <div
            style={{
              width: "100%",
              display: "flex",
              flexDirection: "column",
              gap: 16,
              alignItems: "center",
            }}
          >
            <div
              style={{
                width: "100%",
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 14,
              }}
            >
              {envBadges.slice(0, 4).map((badge, bi) => {
                const colors = ["#38BDF8", "#34D399", "#FBBF24", "#FB7185"];
                const col = colors[bi % colors.length];
                return (
                  <div
                    key={badge}
                    style={{
                      background: "rgba(9, 13, 24, 0.88)",
                      border: `2px solid ${col}88`,
                      borderRadius: 16,
                      padding: "16px 18px",
                      fontSize: 22,
                      fontWeight: 900,
                      letterSpacing: "0.06em",
                      color: col,
                      textAlign: "center",
                      boxShadow: "0 8px 24px rgba(0,0,0,0.6)",
                    }}
                  >
                    {badge}
                  </div>
                );
              })}
            </div>

            {shortMeta?.hookTitle && (
              <div
                style={{
                  background: "rgba(15, 23, 42, 0.92)",
                  border: "1px solid rgba(167, 139, 250, 0.55)",
                  borderRadius: 999,
                  padding: "10px 28px",
                  fontSize: 24,
                  fontWeight: 800,
                  letterSpacing: "0.08em",
                  color: "#E2E8F0",
                }}
              >
                STORY: {shortMeta.hookTitle.toUpperCase()}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Phase 2: Mind Dive Zoom & Causal Reveal */}
      {!isSetupPhase && (
        <MindDiveCard dive={dive} localFrame={diveLocalFrame} layout="vertical" />
      )}

      {/* Crisp Cyan Whip-Zoom Flash */}
      {cutFlash > 0.01 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "#E0F2FE",
            opacity: cutFlash,
            pointerEvents: "none",
          }}
        />
      )}

      {shortMeta && (
        <DocumentaryCaptions
          captions={shortMeta.captions}
          voElapsedSec={voElapsedSec}
          layout="vertical"
        />
      )}
    </AbsoluteFill>
  );
};

/**
 * 1280x720 High-CTR YouTube Episode Thumbnail:
 * Dramatic twilight Riverfront Capital on the right, dynamic scarcity hook headline on the left.
 */
export const EpisodeThumbnail: React.FC = () => {
  const { width, height } = useVideoConfig();
  const town = useMemo(() => getSampleLivingTown(), []);
  const cameraPos: [number, number, number] = [24, 15.5, 40];
  const cameraTarget: [number, number, number] = [0.5, 2.2, 10];

  const line1 = STORYBOARD.thumbnailLines?.[0] || "20 AI AGENTS.";
  const line2 = STORYBOARD.thumbnailLines?.[1] || "ONLY 4 FARMS.";
  const line3 = STORYBOARD.thumbnailLines?.[2] || "THE LAW CAME LAST.";

  return (
    <AbsoluteFill style={{ backgroundColor: "#0B0F19" }}>
      <ThreeCanvas width={width} height={height} shadows="soft" gl={GL_CONFIG}>
        <CameraRig position={cameraPos} target={cameraTarget} fov={44} />
        <GenesisValley3D
          frame={75}
          timeOfDay="twilight"
          shadowTarget={[10, 2.2, 10]}
          shadowSpan={62}
          town={town}
        />
      </ThreeCanvas>

      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(90deg, rgba(8,12,24,0.95) 0%, rgba(8,12,24,0.82) 38%, rgba(8,12,24,0.28) 64%, rgba(8,12,24,0.0) 88%)",
        }}
      />

      <div
        style={{
          position: "absolute",
          inset: 0,
          padding: "52px 60px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          fontFamily:
            '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
          color: "#F8FAFC",
        }}
      >
        <div style={{ display: "flex", alignItems: "center" }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              background: "rgba(244, 63, 94, 0.18)",
              border: "2px solid rgba(251, 113, 133, 0.8)",
              borderRadius: 999,
              padding: "8px 22px",
              fontSize: 20,
              fontWeight: 900,
              letterSpacing: "0.14em",
              color: "#FDA4AF",
              boxShadow: "0 0 24px rgba(244, 63, 94, 0.3)",
            }}
          >
            <span
              style={{
                width: 11,
                height: 11,
                borderRadius: 999,
                background: "#FB7185",
                boxShadow: "0 0 12px #FB7185",
              }}
            />
            SCARCITY AI EXPERIMENT
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 6, maxWidth: 680 }}>
          <div
            style={{
              fontSize: 82,
              fontWeight: 900,
              lineHeight: 0.98,
              letterSpacing: "-0.02em",
              color: "#FFFFFF",
              textShadow: "0 8px 28px rgba(0, 0, 0, 0.85)",
            }}
          >
            {line1}
          </div>
          <div
            style={{
              fontSize: 76,
              fontWeight: 900,
              lineHeight: 1.0,
              letterSpacing: "-0.02em",
              color: "#38BDF8",
              textShadow: "0 8px 28px rgba(0, 0, 0, 0.85)",
            }}
          >
            {line2}
          </div>
          <div
            style={{
              fontSize: 54,
              fontWeight: 900,
              lineHeight: 1.08,
              letterSpacing: "0.01em",
              color: "#FBBF24",
              marginTop: 10,
              textShadow: "0 6px 22px rgba(0, 0, 0, 0.9)",
            }}
          >
            {line3}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              background: "rgba(15, 23, 42, 0.88)",
              border: "1px solid rgba(167, 139, 250, 0.55)",
              borderRadius: 12,
              padding: "10px 20px",
              fontSize: 22,
              fontWeight: 900,
              letterSpacing: "0.18em",
              color: "#E2E8F0",
            }}
          >
            SIMULATING MINDS
          </div>
          <div
            style={{
              fontSize: 18,
              fontWeight: 800,
              letterSpacing: "0.08em",
              color: "#CBD5E1",
              textShadow: "0 2px 10px rgba(0,0,0,0.9)",
            }}
          >
            GPT-6.2 · 6 DIED · FULL TRACES OPEN-SOURCE
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
