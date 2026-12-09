import React from "react";
import * as THREE from "three";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { CameraRig, GenesisValley3D } from "../world/GenesisValley3D";
import { TimeOfDayPreset } from "../world/SkyAtmosphere";

const GL_CONFIG = {
  antialias: true,
  toneMapping: THREE.ACESFilmicToneMapping,
  toneMappingExposure: 1.12,
};

interface ValleyHudBadgeProps {
  subtitle: string;
}

const ValleyHudBadge: React.FC<ValleyHudBadgeProps> = ({ subtitle }) => (
  <div
    style={{
      position: "absolute",
      left: 44,
      bottom: 38,
      display: "flex",
      alignItems: "center",
      gap: 16,
      background: "rgba(11, 15, 25, 0.72)",
      border: "1px solid rgba(56, 189, 248, 0.35)",
      borderRadius: 14,
      padding: "12px 22px",
      fontFamily:
        '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
      color: "#F8FAFC",
    }}
  >
    <div
      style={{
        width: 10,
        height: 10,
        borderRadius: 999,
        background: "#38BDF8",
        boxShadow: "0 0 12px #38BDF8",
      }}
    />
    <div>
      <div
        style={{
          fontSize: 15,
          fontWeight: 800,
          letterSpacing: "0.18em",
          color: "#38BDF8",
        }}
      >
        MINDWORLD · GENESIS VALLEY
      </div>
      <div style={{ fontSize: 14, color: "#CBD5E1", marginTop: 2 }}>
        {subtitle}
      </div>
    </div>
  </div>
);

/** 10-second sweeping cinematic golden-hour drone flight over Genesis Valley. */
export const GenesisFlyover: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();

  const p = frame / Math.max(1, durationInFrames);
  const angle = interpolate(p, [0, 1], [0.42, 1.38]);
  const radius = interpolate(p, [0, 0.5, 1], [34, 24, 29]);
  const camY = interpolate(p, [0, 0.5, 1], [15.5, 9.8, 13.0]);
  const targetZ = interpolate(p, [0, 1], [6, -6]);

  const camPos: [number, number, number] = [
    Math.cos(angle) * radius,
    camY,
    Math.sin(angle) * radius + 4,
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: "#0B0F19" }}>
      <ThreeCanvas width={width} height={height} shadows="soft" gl={GL_CONFIG}>
        <CameraRig position={camPos} target={[0, 1.8, targetZ]} fov={40} />
        <GenesisValley3D frame={frame} timeOfDay="golden_hour" />
      </ThreeCanvas>
      <ValleyHudBadge subtitle="DAY 0 · UNTOUCHED WORLD — ZERO LAWS · ZERO JOBS · ZERO BUILDINGS" />
    </AbsoluteFill>
  );
};

interface ValleyStillProps {
  timeOfDay: TimeOfDayPreset;
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  fov?: number;
  subtitle: string;
}

const ValleyStillScene: React.FC<ValleyStillProps> = ({
  timeOfDay,
  cameraPos,
  cameraTarget,
  fov = 40,
  subtitle,
}) => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: "#0B0F19" }}>
      <ThreeCanvas width={width} height={height} shadows="soft" gl={GL_CONFIG}>
        <CameraRig position={cameraPos} target={cameraTarget} fov={fov} />
        <GenesisValley3D frame={90} timeOfDay={timeOfDay} />
      </ThreeCanvas>
      <ValleyHudBadge subtitle={subtitle} />
    </AbsoluteFill>
  );
};

export const StillGoldenHour: React.FC = () => (
  <ValleyStillScene
    timeOfDay="golden_hour"
    cameraPos={[23, 13.5, 29]}
    cameraTarget={[0, 2.0, -4]}
    fov={40}
    subtitle="GOLDEN HOUR · SCULPTED VALLEY, WINDING RIVER & ALPINE RIDGES"
  />
);

export const StillRiverCloseup: React.FC = () => (
  <ValleyStillScene
    timeOfDay="golden_hour"
    cameraPos={[8.5, 4.2, 16.5]}
    cameraTarget={[-1.5, 1.2, -5.0]}
    fov={44}
    subtitle="RIVERBEND CLOSEUP · ANIMATED GLSL WATER, FOAM, BOULDERS & MEADOW OAKS"
  />
);

export const StillTwilight: React.FC = () => (
  <ValleyStillScene
    timeOfDay="twilight"
    cameraPos={[-22, 12.0, 26]}
    cameraTarget={[2, 2.0, -5]}
    fov={42}
    subtitle="TWILIGHT CYCLE · STARFIELD SKY DOME & MOONLIT WATER REFLECTIONS"
  />
);
