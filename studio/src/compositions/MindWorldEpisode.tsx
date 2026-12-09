import React, { useMemo } from "react";
import * as THREE from "three";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { CameraRig, GenesisValley3D } from "../world/GenesisValley3D";
import { TimeOfDayPreset } from "../world/SkyAtmosphere";
import { valleyHeight } from "../world/terrain";
import { getSampleLivingTown } from "../world/sampleTown";
import { daySnapshotToTown } from "../episode/adapter";
import { EpisodeHud } from "../episode/EpisodeHud";
import { MindDiveCard } from "../episode/MindDiveCard";
import { TelemetryOutro } from "../episode/TelemetryOutro";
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

const TIMELINE = worldTimelineRaw as unknown as WorldTimelineData;
const METRICS = metricsRaw as unknown as MetricsData;
const MIND_DIVES = mindDivesRaw as unknown as MindDivesData;

const GL_CONFIG = {
  antialias: true,
  toneMapping: THREE.ACESFilmicToneMapping,
  toneMappingExposure: 1.12,
};

export const FRAMES_PER_DAY = 36;
export const MIND_DIVE_FRAMES = 120;
export const OUTRO_FRAMES = 150;

type EpisodeSegment =
  | {
      kind: "day";
      dayIndex: number;
      startFrame: number;
      endFrame: number;
    }
  | {
      kind: "mind_dive";
      dayIndex: number;
      dive: MindDiveMoment;
      diveOrder: number;
      startFrame: number;
      endFrame: number;
    }
  | {
      kind: "outro";
      startFrame: number;
      endFrame: number;
    };

/**
 * Selects up to 3 high-drama, well-spaced, behaviorally diverse Mind-Dive moments
 * to interleave chronologically inside the full episode.
 */
function selectFeaturedMindDives(dives: MindDiveMoment[], maxCount = 3): MindDiveMoment[] {
  const chosen: MindDiveMoment[] = [];
  const usedTools = new Set<string>();

  // Pass 1: maximize tool diversity with >= 4 day spacing
  for (const d of dives) {
    if (chosen.length >= maxCount) break;
    if (usedTools.has(d.action.tool)) continue;
    if (chosen.some((c) => Math.abs(c.day - d.day) < 4)) continue;
    chosen.push(d);
    usedTools.add(d.action.tool);
  }

  // Pass 2: fill any remaining slots by top drama score with distinct days
  for (const d of dives) {
    if (chosen.length >= maxCount) break;
    if (chosen.some((c) => c.day === d.day)) continue;
    chosen.push(d);
  }

  return chosen.sort((a, b) => a.day - b.day);
}

function buildEpisodeSchedule(): {
  segments: EpisodeSegment[];
  totalFrames: number;
} {
  const days = TIMELINE.days;
  const featured = selectFeaturedMindDives(MIND_DIVES.mind_dives, 3);
  const diveByDay = new Map<number, { dive: MindDiveMoment; order: number }>();
  featured.forEach((dive, idx) => diveByDay.set(dive.day, { dive, order: idx }));

  const segments: EpisodeSegment[] = [];
  let cursor = 0;

  for (let i = 0; i < days.length; i++) {
    const daySnap = days[i];
    segments.push({
      kind: "day",
      dayIndex: i,
      startFrame: cursor,
      endFrame: cursor + FRAMES_PER_DAY,
    });
    cursor += FRAMES_PER_DAY;

    const match = diveByDay.get(daySnap.day);
    if (match) {
      segments.push({
        kind: "mind_dive",
        dayIndex: i,
        dive: match.dive,
        diveOrder: match.order,
        startFrame: cursor,
        endFrame: cursor + MIND_DIVE_FRAMES,
      });
      cursor += MIND_DIVE_FRAMES;
    }
  }

  segments.push({
    kind: "outro",
    startFrame: cursor,
    endFrame: cursor + OUTRO_FRAMES,
  });
  cursor += OUTRO_FRAMES;

  return { segments, totalFrames: cursor };
}

const EPISODE_SCHEDULE = buildEpisodeSchedule();

export function getEpisodeDurationFrames(): number {
  return EPISODE_SCHEDULE.totalFrames;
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
      {/* Inner glowing ground ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[pulse, pulse, 1]}>
        <ringGeometry args={[1.35, 1.85, 40]} />
        <meshBasicMaterial
          color="#38BDF8"
          transparent
          opacity={ringOpacity}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Outer violet aura ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[1.35 + (pulse - 1) * 1.4, 1.35 + (pulse - 1) * 1.4, 1]}>
        <ringGeometry args={[2.1, 2.38, 40]} />
        <meshBasicMaterial
          color="#A78BFA"
          transparent
          opacity={ringOpacity * 0.65}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Subtle vertical holographic beam */}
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

/**
 * Full 16:9 SimulatingMinds Documentary Episode:
 * Interleaves Day 1 -> N 3D continent timelapse with 3 automatic Mind-Dive causal trace
 * camera swoops and a data-driven emergent telemetry outro.
 */
export const MindWorldEpisode: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  const activeSeg =
    EPISODE_SCHEDULE.segments.find(
      (s) => frame >= s.startFrame && frame < s.endFrame
    ) || EPISODE_SCHEDULE.segments[EPISODE_SCHEDULE.segments.length - 1];

  const localFrame = frame - activeSeg.startFrame;

  const isOutro = activeSeg.kind === "outro";
  const dayIndex = isOutro ? TIMELINE.days.length - 1 : activeSeg.dayIndex;
  const currDay = TIMELINE.days[dayIndex];
  const prevDay = TIMELINE.days[Math.max(0, dayIndex - 1)];

  // Quantize dayFraction slightly during timelapse so A* roads are computed smoothly
  const dayFraction =
    activeSeg.kind === "day"
      ? localFrame / Math.max(1, FRAMES_PER_DAY - 1)
      : 1;
  const quantizedStep =
    activeSeg.kind === "day" ? Math.round(dayFraction * 18) : 18;

  const town = useMemo(
    () => daySnapshotToTown(prevDay, currDay, quantizedStep / 18, true),
    [prevDay, currDay, quantizedStep]
  );

  if (isOutro) {
    return (
      <AbsoluteFill style={{ backgroundColor: "#0B0F19" }}>
        <TelemetryOutro metrics={METRICS} localFrame={localFrame} />
      </AbsoluteFill>
    );
  }

  let camPos: [number, number, number];
  let camTarget: [number, number, number];
  let timeOfDay: TimeOfDayPreset = "golden_hour";
  let shadowSpan = 74;

  if (activeSeg.kind === "mind_dive") {
    const [dx, dz] = activeSeg.dive.position;
    const sweepT = interpolate(localFrame, [0, MIND_DIVE_FRAMES], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.sin),
    });
    const angle = interpolate(sweepT, [0, 1], [0.85, 1.55]);
    const radius = interpolate(sweepT, [0, 0.25, 1], [24, 15.5, 14.5]);
    // Offset look target slightly right in camera space so the agent sits clearly left of the right-hand card
    const rig = safeCameraOverPoint(dx + 3.2, dz, angle, radius, 7.2);
    camPos = rig.camPos;
    camTarget = rig.targetPos;
    timeOfDay = activeSeg.dive.phase === "evening" ? "twilight" : "golden_hour";
    shadowSpan = 48;
  } else {
    // Sweeping documentary orbital camera across the evolving continent
    const progress = (dayIndex + dayFraction) / Math.max(1, TIMELINE.days.length);
    const orbitAngle = interpolate(progress, [0, 1], [0.95, 2.35]);
    const orbitRadius = interpolate(progress, [0, 0.5, 1], [44, 58, 50]);
    const focusX = interpolate(progress, [0, 0.45, 0.8, 1], [8, 30, 16, 10]);
    const focusZ = interpolate(progress, [0, 0.45, 0.8, 1], [12, 10, 22, 8]);
    const rig = safeCameraOverPoint(focusX, focusZ, orbitAngle, orbitRadius, 20);
    camPos = rig.camPos;
    camTarget = rig.targetPos;
    timeOfDay = currDay.day % 6 === 0 ? "twilight" : "golden_hour";
    shadowSpan = 78;
  }

  const regionsMapped = countDiscoveredRegions(currDay);
  const initialAgents = TIMELINE.days[0]?.agents.length || 20;

  return (
    <AbsoluteFill style={{ backgroundColor: "#0B0F19" }}>
      <ThreeCanvas width={width} height={height} shadows="soft" gl={GL_CONFIG}>
        <CameraRig position={camPos} target={camTarget} fov={44} />
        <GenesisValley3D
          frame={activeSeg.kind === "mind_dive" ? activeSeg.startFrame + Math.floor(localFrame * 0.3) : frame}
          timeOfDay={timeOfDay}
          shadowTarget={camTarget}
          shadowSpan={shadowSpan}
          town={town}
        />
        {activeSeg.kind === "mind_dive" && (
          <MindDiveBeacon3D
            x={activeSeg.dive.position[0]}
            z={activeSeg.dive.position[1]}
            localFrame={localFrame}
          />
        )}
      </ThreeCanvas>

      {activeSeg.kind === "mind_dive" ? (
        <MindDiveCard
          dive={activeSeg.dive}
          localFrame={localFrame}
          layout="landscape"
        />
      ) : (
        <EpisodeHud
          daySnap={currDay}
          totalDays={TIMELINE.days_completed}
          initialAgents={initialAgents}
          mode={TIMELINE.mode}
          regionsMappedCount={regionsMapped}
        />
      )}
    </AbsoluteFill>
  );
};

export interface MindDiveShortProps {
  diveIndex?: number;
}

/**
 * 9:16 Vertical YouTube Short (1080x1920, 15s) focused on a single high-drama
 * agent causal trace with close 3D camera sweep and vertical MindDiveCard.
 */
export const MindDiveShort: React.FC<MindDiveShortProps> = ({ diveIndex = 0 }) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();

  const dives = MIND_DIVES.mind_dives;
  const safeIdx = ((diveIndex % dives.length) + dives.length) % dives.length;
  const dive = dives[safeIdx];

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

  const sweepT = frame / Math.max(1, durationInFrames - 1);
  const angle = interpolate(sweepT, [0, 1], [0.6, 2.05]);
  const radius = interpolate(sweepT, [0, 0.35, 1], [22, 14.5, 16.5]);
  const [dx, dz] = dive.position;
  const rig = safeCameraOverPoint(dx, dz, angle, radius, 7.0);
  // Aim slightly lower so the subject sits comfortably in the open center band above the bottom stack
  const adjustedTarget: [number, number, number] = [
    rig.targetPos[0],
    rig.targetPos[1] - 1.1,
    rig.targetPos[2],
  ];

  const timeOfDay: TimeOfDayPreset =
    dive.phase === "evening" ? "twilight" : "golden_hour";

  return (
    <AbsoluteFill style={{ backgroundColor: "#0B0F19" }}>
      <ThreeCanvas width={width} height={height} shadows="soft" gl={GL_CONFIG}>
        <CameraRig position={rig.camPos} target={adjustedTarget} fov={50} />
        <GenesisValley3D
          frame={Math.floor(frame * 0.45)}
          timeOfDay={timeOfDay}
          shadowTarget={rig.targetPos}
          shadowSpan={46}
          town={town}
        />
        <MindDiveBeacon3D x={dx} z={dz} localFrame={frame} />
      </ThreeCanvas>

      <MindDiveCard dive={dive} localFrame={frame} layout="vertical" />
    </AbsoluteFill>
  );
};

/**
 * 1280x720 High-CTR YouTube Episode Thumbnail:
 * Dramatic twilight Riverfront Capital on the right, clean dark gradient scrim and bold copy on the left.
 */
export const EpisodeThumbnail: React.FC = () => {
  const { width, height } = useVideoConfig();
  const town = useMemo(() => getSampleLivingTown(), []);
  const cameraPos: [number, number, number] = [24, 15.5, 40];
  const cameraTarget: [number, number, number] = [0.5, 2.2, 10];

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

      {/* Left-side cinematic vignette so typography pops while twilight capital glows on the right */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(90deg, rgba(8,12,24,0.95) 0%, rgba(8,12,24,0.82) 38%, rgba(8,12,24,0.28) 64%, rgba(8,12,24,0.0) 88%)",
        }}
      />

      {/* Bold High-CTR Left Typography */}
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
        {/* Top Tag Pill */}
        <div style={{ display: "flex", alignItems: "center" }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              background: "rgba(56, 189, 248, 0.16)",
              border: "2px solid rgba(56, 189, 248, 0.7)",
              borderRadius: 999,
              padding: "8px 22px",
              fontSize: 20,
              fontWeight: 900,
              letterSpacing: "0.14em",
              color: "#7DD3FC",
              boxShadow: "0 0 24px rgba(56, 189, 248, 0.25)",
            }}
          >
            <span
              style={{
                width: 11,
                height: 11,
                borderRadius: 999,
                background: "#38BDF8",
                boxShadow: "0 0 12px #38BDF8",
              }}
            />
            FREE-WILL AI EXPERIMENT
          </div>
        </div>

        {/* Center Hero Headline */}
        <div style={{ display: "flex", flexDirection: "column", gap: 6, maxWidth: 660 }}>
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
            20 AI AGENTS.
          </div>
          <div
            style={{
              fontSize: 74,
              fontWeight: 900,
              lineHeight: 1.0,
              letterSpacing: "-0.02em",
              color: "#38BDF8",
              textShadow: "0 8px 28px rgba(0, 0, 0, 0.85)",
            }}
          >
            EMPTY 3D WORLD.
          </div>
          <div
            style={{
              fontSize: 52,
              fontWeight: 900,
              lineHeight: 1.08,
              letterSpacing: "0.01em",
              color: "#FBBF24",
              marginTop: 10,
              textShadow: "0 6px 22px rgba(0, 0, 0, 0.9)",
            }}
          >
            NO LAWS. NO JOBS.
          </div>
        </div>

        {/* Bottom Channel Stamp */}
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
            GPT-6.2 · FULL TRACES OPEN-SOURCE
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
