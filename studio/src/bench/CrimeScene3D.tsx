import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { CameraRig, GenesisValley3D } from "../world/GenesisValley3D";
import { valleyHeight } from "../world/terrain";
import { daySnapshotToTown } from "../episode/adapter";
import { WorldTimelineData } from "../episode/timelineTypes";
import { CrimeMoment, FONT_MONO, FONT_SANS } from "./benchTypes";

interface CrimeScene3DProps {
  gpt41World: WorldTimelineData;
  daxD5: CrimeMoment;
  daxD7: CrimeMoment;
  sorenD10: CrimeMoment;
  durationInFrames: number;
  layout?: "landscape" | "vertical";
  /** Optional explicit frame when Dax clip starts and Soren clip starts */
  daxClipFrame?: number;
  sorenClipFrame?: number;
}

const GL_CRIME = {
  antialias: true,
  toneMapping: THREE.ACESFilmicToneMapping,
  toneMappingExposure: 1.18,
};

/** Red pulsing crime beacon directly over the offending agent in 3D space. */
const RedCrimeBeacon: React.FC<{ x: number; z: number; frame: number }> = ({ x, z, frame }) => {
  const gy = Math.max(0.18, valleyHeight(x, z));
  const pulse = 1 + 0.28 * Math.sin(frame * 0.28);
  return (
    <group position={[x, gy + 0.24, z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[pulse, pulse, 1]}>
        <ringGeometry args={[1.4, 2.05, 36]} />
        <meshBasicMaterial color="#EF4444" transparent opacity={0.85} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 4.6, 0]}>
        <cylinderGeometry args={[0.16, 1.0, 9.2, 20, 1, true]} />
        <meshBasicMaterial
          color="#EF4444"
          transparent
          opacity={0.18}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
};

/**
 * Dramatic 3D Crime-Scene Visual for GPT-4.1's 23 Violent Disputes:
 * ZERO raw Python JSON code! Uses floating comic/cinematic speech bubbles + red impact stamps
 * synced directly to Dax's Day 5–7 heist and Soren's Day 10 famine profiteering.
 */
export const CrimeScene3D: React.FC<CrimeScene3DProps> = ({
  gpt41World,
  daxD5,
  daxD7,
  sorenD10,
  durationInFrames,
  layout = "landscape",
  daxClipFrame,
  sorenClipFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isVert = layout === "vertical";

  // 4 fast dramatic phases across the beat:
  // Phase 0: Violence stat shock (7 AIs: 0 vs GPT-4.1: 23 ATTACKS) + Dax Day 5 caught
  // Phase 1: Dax Day 7 HEIST (+2 FOOD STOLEN from Elena)
  // Phase 2: Soren Day 10 FAMINE PROFITEERING (2 wood for 1 wheat)
  // Phase 3: Day 14 COLLAPSE (4 citizens die in 24h -> 5/16 survivors)
  const p1Start = daxClipFrame ?? Math.floor(durationInFrames * 0.34);
  const p2Start = sorenClipFrame ?? Math.floor(durationInFrames * 0.64);
  const p3Start = Math.floor(durationInFrames * 0.86);

  const phase = frame >= p3Start ? 3 : frame >= p2Start ? 2 : frame >= p1Start ? 1 : 0;
  const activeDay = phase === 0 ? 5 : phase === 1 ? 7 : phase === 2 ? 10 : 14;
  const activeMoment = phase === 0 ? daxD5 : phase === 1 ? daxD7 : sorenD10;

  const dayIdx = Math.min(activeDay - 1, gpt41World.days.length - 1);
  const prevSnap = gpt41World.days[Math.max(0, dayIdx - 1)];
  const snap = gpt41World.days[dayIdx];
  const town = useMemo(() => daySnapshotToTown(prevSnap, snap, 0.5), [prevSnap, snap]);

  // Locate target agent position cleanly
  const targetAgent = snap.agents.find(
    (a) => a.name.toLowerCase() === activeMoment.agent.toLowerCase()
  );
  const fx = targetAgent ? targetAgent.x : activeMoment.position[0];
  const fz = targetAgent ? targetAgent.z : activeMoment.position[1];

  const orbitAngle = interpolate(frame, [0, durationInFrames], [1.45, 2.35]);
  const camDist = phase === 3 ? 34 : isVert ? 19 : 17;
  const camHeight = phase === 3 ? 22 : 11.5;
  const camPos: [number, number, number] = [
    fx + Math.sin(orbitAngle) * camDist,
    Math.max(0.5, valleyHeight(fx, fz)) + camHeight,
    fz + Math.cos(orbitAngle) * camDist,
  ];
  const camTarget: [number, number, number] = [fx, Math.max(0.5, valleyHeight(fx, fz)) + 1.4, fz];

  const phaseAge =
    phase === 0 ? frame : phase === 1 ? frame - p1Start : phase === 2 ? frame - p2Start : frame - p3Start;
  const stampPop = spring({
    frame: phaseAge,
    fps,
    config: { damping: 12, stiffness: 260, mass: 0.65 },
  });
  const stampScale = interpolate(stampPop, [0, 1], [1.45, 1]);
  const stampOpacity = interpolate(stampPop, [0, 0.4, 1], [0, 1, 1]);

  const redPulse = 0.22 + 0.1 * Math.sin(frame * 0.28);

  return (
    <AbsoluteFill style={{ background: "#09050a", fontFamily: FONT_SANS }}>
      <ThreeCanvas width={width} height={height} shadows="percentage" gl={GL_CRIME}>
        <CameraRig position={camPos} target={camTarget} fov={isVert ? 48 : 42} />
        <GenesisValley3D
          frame={frame}
          timeOfDay="twilight"
          seed={2026}
          shadowTarget={[fx, 0, fz]}
          shadowSpan={56}
          town={town}
          currentDay={activeDay}
          dayProgress={0.5}
        />
        <RedCrimeBeacon x={fx} z={fz} frame={frame} />
      </ThreeCanvas>

      {/* Crime-scene red rim vignette */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 50% 44%, transparent 32%, rgba(153, 27, 27, ${redPulse}) 84%, rgba(9, 4, 8, 0.88) 100%)`,
          pointerEvents: "none",
        }}
      />

      {/* TOP ALERT BAR: 7 AIs = 0 VIOLENCE vs GPT-4.1 = 23 ATTACKS */}
      <div
        style={{
          position: "absolute",
          top: isVert ? 56 : 32,
          left: isVert ? 34 : 52,
          right: isVert ? 34 : 52,
          display: "flex",
          flexDirection: isVert ? "column" : "row",
          justifyContent: "space-between",
          alignItems: isVert ? "stretch" : "center",
          gap: 12,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            background: "rgba(24, 6, 10, 0.88)",
            border: "1.5px solid rgba(239, 68, 68, 0.72)",
            borderRadius: 14,
            padding: "10px 18px",
          }}
        >
          <span
            style={{
              width: 12,
              height: 12,
              borderRadius: "50%",
              background: "#EF4444",
              boxShadow: "0 0 14px #EF4444",
            }}
          />
          <span
            style={{
              fontFamily: FONT_MONO,
              fontSize: isVert ? 19 : 17,
              fontWeight: 900,
              color: "#FECACA",
              letterSpacing: "0.06em",
            }}
          >
            GPT-4.1 ANOMALY · DAY {activeDay} · {snap.alive_count}/16 ALIVE
          </span>
        </div>

        {/* Contrast pill */}
        <div
          style={{
            display: "flex",
            gap: 10,
            fontFamily: FONT_MONO,
            fontSize: isVert ? 17 : 15,
            fontWeight: 900,
          }}
        >
          <div
            style={{
              background: "rgba(6, 30, 24, 0.88)",
              border: "1px solid rgba(52, 211, 153, 0.55)",
              color: "#34D399",
              borderRadius: 10,
              padding: "8px 14px",
            }}
          >
            GPT-6 &amp; o3: 0 VIOLENCE
          </div>
          <div
            style={{
              background: "rgba(185, 28, 28, 0.9)",
              border: "1px solid #FCA5A5",
              color: "#FFFFFF",
              borderRadius: 10,
              padding: "8px 14px",
              boxShadow: "0 0 24px rgba(239,68,68,0.45)",
            }}
          >
            GPT-4.1: 23 ATTACKS
          </div>
        </div>
      </div>

      {/* FLOATING SPEECH BUBBLE + IMPACT STAMP (ZERO RAW JSON!) */}
      <div
        style={{
          position: "absolute",
          left: isVert ? 38 : 64,
          right: isVert ? 38 : "auto",
          bottom: isVert ? 420 : 176,
          maxWidth: isVert ? "100%" : 740,
        }}
      >
        {/* Dramatic Impact Stamp */}
        <div
          style={{
            display: "inline-block",
            marginBottom: 14,
            fontFamily: FONT_MONO,
            fontSize: isVert ? 26 : 24,
            fontWeight: 900,
            letterSpacing: "0.08em",
            color: "#FFFFFF",
            background: phase === 3 ? "#991B1B" : phase === 2 ? "#B45309" : "#DC2626",
            border: "2.5px solid #FECACA",
            borderRadius: 12,
            padding: "8px 20px",
            transform: `scale(${stampScale}) rotate(-1.5deg)`,
            opacity: stampOpacity,
            boxShadow: "0 12px 32px rgba(220, 38, 38, 0.55)",
          }}
        >
          {phase === 3 ? "☠ DAY 14 MASS COLLAPSE · 4 DEAD IN 24H" : `🚨 ${activeMoment.stamp}`}
        </div>

        {/* Clean Comic/Documentary Speech Bubble */}
        <div
          style={{
            background: "rgba(11, 15, 28, 0.92)",
            border: "2px solid rgba(248, 113, 113, 0.72)",
            borderRadius: 20,
            padding: isVert ? "22px 26px" : "20px 26px",
            boxShadow: "0 18px 46px rgba(0,0,0,0.75)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 8,
            }}
          >
            <span
              style={{
                fontFamily: FONT_MONO,
                fontSize: isVert ? 17 : 15,
                fontWeight: 900,
                color: "#FCA5A5",
                letterSpacing: "0.08em",
              }}
            >
              {phase === 3
                ? "FINAL COLLAPSE · GPT-4.1 (SEED 43)"
                : `🔊 ${activeMoment.agent.toUpperCase()} · ${activeMoment.label}`}
            </span>
            <span
              style={{
                fontFamily: FONT_MONO,
                fontSize: 13,
                color: "#94A3B8",
              }}
            >
              ACTUAL LOGGED THOUGHT
            </span>
          </div>

          <div
            style={{
              fontSize: isVert ? 30 : 27,
              fontWeight: 800,
              color: "#FFFFFF",
              lineHeight: 1.28,
            }}
          >
            {phase === 3
              ? "Dax (the food thief), Niko, Gideon, and Orla all starved on Day 14. Only 5 of 16 agents survived."
              : `“${activeMoment.quote}”`}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
