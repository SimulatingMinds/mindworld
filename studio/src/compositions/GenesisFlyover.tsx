import React from "react";
import * as THREE from "three";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { CameraRig, GenesisValley3D } from "../world/GenesisValley3D";
import { TimeOfDayPreset } from "../world/SkyAtmosphere";
import { getSampleLivingTown } from "../world/sampleTown";
import { TownSnapshot } from "../world/townTypes";

const GL_CONFIG = {
  antialias: true,
  toneMapping: THREE.ACESFilmicToneMapping,
  toneMappingExposure: 1.12,
};

interface ValleyHudBadgeProps {
  title?: string;
  subtitle: string;
}

const ValleyHudBadge: React.FC<ValleyHudBadgeProps> = ({
  title = "MINDWORLD · 240×240 CONTINENT",
  subtitle,
}) => (
  <div
    style={{
      position: "absolute",
      left: 44,
      bottom: 38,
      display: "flex",
      alignItems: "center",
      gap: 16,
      background: "rgba(11, 15, 25, 0.76)",
      border: "1px solid rgba(56, 189, 248, 0.38)",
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
        {title}
      </div>
      <div style={{ fontSize: 14, color: "#CBD5E1", marginTop: 2 }}>
        {subtitle}
      </div>
    </div>
  </div>
);

/** 12-second multi-region drone tour: Harbor Bay -> Central Basin -> Golden Plains & Ore Highlands -> Alpine Peaks. */
export const GenesisFlyover: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();

  const p = frame / Math.max(1, durationInFrames);
  const camX = interpolate(p, [0, 0.35, 0.72, 1], [-12, 24, 58, 12]);
  const camY = interpolate(p, [0, 0.35, 0.72, 1], [19, 26, 28, 36]);
  const camZ = interpolate(p, [0, 0.35, 0.72, 1], [104, 48, 4, -22]);

  const targetX = interpolate(p, [0, 0.35, 0.72, 1], [4, 6, 46, -4]);
  const targetZ = interpolate(p, [0, 0.35, 0.72, 1], [48, 4, -34, -76]);
  const target: [number, number, number] = [targetX, 3.0, targetZ];

  const regionSubtitle =
    p < 0.28
      ? "SOUTHERN HARBOR DELTA · SHELTERED BAY & COASTAL COVES"
      : p < 0.58
        ? "CENTRAL RIVER BASIN · WIDE STARTING MEADOWS & TIMBERLANDS"
        : p < 0.84
          ? "GOLDEN PLAINS & EASTERN ORE HIGHLANDS · FARMLAND MEETS MINERAL MESAS"
          : "NORTHERN ALPINE PEAKS · GLACIAL HEADWATER LAKE & MOUNTAIN PASS";

  return (
    <AbsoluteFill style={{ backgroundColor: "#0B0F19" }}>
      <ThreeCanvas width={width} height={height} shadows="soft" gl={GL_CONFIG}>
        <CameraRig position={[camX, camY, camZ]} target={target} fov={44} />
        <GenesisValley3D
          frame={frame}
          timeOfDay="golden_hour"
          shadowTarget={target}
          shadowSpan={85}
        />
      </ThreeCanvas>
      <ValleyHudBadge subtitle={regionSubtitle} />
    </AbsoluteFill>
  );
};

interface ValleyStillProps {
  timeOfDay: TimeOfDayPreset;
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  fov?: number;
  shadowSpan?: number;
  title?: string;
  subtitle: string;
  town?: TownSnapshot;
  frame?: number;
}

const ValleyStillScene: React.FC<ValleyStillProps> = ({
  timeOfDay,
  cameraPos,
  cameraTarget,
  fov = 44,
  shadowSpan = 82,
  title,
  subtitle,
  town,
  frame = 90,
}) => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: "#0B0F19" }}>
      <ThreeCanvas width={width} height={height} shadows="soft" gl={GL_CONFIG}>
        <CameraRig position={cameraPos} target={cameraTarget} fov={fov} />
        <GenesisValley3D
          frame={frame}
          timeOfDay={timeOfDay}
          shadowTarget={cameraTarget}
          shadowSpan={shadowSpan}
          town={town}
        />
      </ThreeCanvas>
      <ValleyHudBadge title={title} subtitle={subtitle} />
    </AbsoluteFill>
  );
};

export const StillContinentOverview: React.FC = () => (
  <ValleyStillScene
    timeOfDay="golden_hour"
    cameraPos={[14, 58, 136]}
    cameraTarget={[4, 2, -16]}
    fov={46}
    shadowSpan={115}
    title="MINDWORLD · FULL 6-REGION CONTINENT (240×240)"
    subtitle="HARBOR DELTA · CENTRAL BASIN · GOLDEN PLAINS · ORE HIGHLANDS · WESTERN TIMBERLANDS · ALPINE PEAKS"
  />
);

export const StillGoldenHour: React.FC = () => (
  <ValleyStillScene
    timeOfDay="golden_hour"
    cameraPos={[32, 22, 46]}
    cameraTarget={[0, 2.5, -14]}
    fov={42}
    shadowSpan={76}
    title="REGION 1 · CENTRAL RIVER BASIN"
    subtitle="WIDE BUILDABLE SUNLIT MEADOWS & STEPPING-STONE FORD — STARTING CAPITAL ZONE"
  />
);

export const StillHarborDelta: React.FC = () => (
  <ValleyStillScene
    timeOfDay="golden_hour"
    cameraPos={[-38, 17, 108]}
    cameraTarget={[12, 1.5, 48]}
    fov={44}
    shadowSpan={80}
    title="REGION 5 · SOUTHERN HARBOR DELTA"
    subtitle="TURQUOISE COASTAL BAY, SANDY BEACHES, SEA STACKS & FUTURE TRADE PORT"
  />
);

export const StillOreHighlands: React.FC = () => (
  <ValleyStillScene
    timeOfDay="golden_hour"
    cameraPos={[96, 22, 24]}
    cameraTarget={[52, 4.5, -36]}
    fov={44}
    shadowSpan={80}
    title="REGIONS 2 & 3 · GOLDEN PLAINS → EASTERN ORE HIGHLANDS"
    subtitle="ROLLING SUNLIT FARMLAND BORDERING TERRACED MINERAL MESAS & GOLD VEINS"
  />
);

export const StillTwilight: React.FC = () => (
  <ValleyStillScene
    timeOfDay="twilight"
    cameraPos={[-24, 26, 48]}
    cameraTarget={[24, 3.5, -26]}
    fov={44}
    shadowSpan={86}
    title="TWILIGHT CYCLE · STARFIELD & GLOWING ORE RIDGES"
    subtitle="MOONLIT RIVER BASIN LOOKING NORTHEAST TOWARD THE EASTERN ORE HIGHLANDS"
  />
);

/** 10-second living town flyover showing articulated agents walking A* roads across Rivergate Bridge. */
export const TownLifeFlyover: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const town = getSampleLivingTown();

  const p = frame / Math.max(1, durationInFrames);
  const camX = interpolate(p, [0, 0.5, 1], [34, 12, -14]);
  const camY = interpolate(p, [0, 0.5, 1], [17.5, 13.0, 16.5]);
  const camZ = interpolate(p, [0, 0.5, 1], [44, 34, 39]);
  const target: [number, number, number] = [10, 2.2, 10];

  return (
    <AbsoluteFill style={{ backgroundColor: "#0B0F19" }}>
      <ThreeCanvas width={width} height={height} shadows="soft" gl={GL_CONFIG}>
        <CameraRig position={[camX, camY, camZ]} target={target} fov={44} />
        <GenesisValley3D
          frame={frame}
          timeOfDay="golden_hour"
          shadowTarget={target}
          shadowSpan={62}
          town={town}
        />
      </ThreeCanvas>
      <ValleyHudBadge
        title="MINDWORLD · RIVERFRONT CAPITAL (DAY 20)"
        subtitle="20 ARTICULATED AGENTS · REAL A* ROAD NETWORK · AGENT-BUILT BRIDGE, MARKET & COUNCIL HALL"
      />
    </AbsoluteFill>
  );
};

export const StillTownGolden: React.FC = () => (
  <ValleyStillScene
    timeOfDay="golden_hour"
    cameraPos={[24, 16.5, 42]}
    cameraTarget={[10, 2.2, 10]}
    fov={44}
    shadowSpan={62}
    town={getSampleLivingTown()}
    frame={75}
    title="MINDWORLD · RIVERFRONT CAPITAL (GOLDEN HOUR)"
    subtitle="ARCHED RIVERGATE BRIDGE · COUNCIL HALL · FREE MARKET · A* COBBLESTONE ROADS & WALKING AGENTS"
  />
);

export const StillTownTwilight: React.FC = () => (
  <ValleyStillScene
    timeOfDay="twilight"
    cameraPos={[24, 16.5, 42]}
    cameraTarget={[10, 2.2, 10]}
    fov={44}
    shadowSpan={62}
    town={getSampleLivingTown()}
    frame={75}
    title="MINDWORLD · RIVERFRONT CAPITAL (TWILIGHT)"
    subtitle="GLOWING AMBER WINDOWS · STREET & BRIDGE LANTERNS · PLAZA BRAZIER · AGENTS WITH HAND LANTERNS"
  />
);

export const StillHarborPort: React.FC = () => (
  <ValleyStillScene
    timeOfDay="golden_hour"
    cameraPos={[10, 10.5, 76]}
    cameraTarget={[31, 1.8, 56]}
    fov={42}
    shadowSpan={56}
    town={getSampleLivingTown()}
    frame={90}
    title="REGION 5 · DELTA HARBOR TRADE PORT"
    subtitle="AGENT-BUILT TIMBER PIER · BOBBING SAILBOAT · HARBORMASTER COTTAGES & COASTAL TRADE ROAD"
  />
);

export const StillPlainsWindmill: React.FC = () => (
  <ValleyStillScene
    timeOfDay="golden_hour"
    cameraPos={[38, 13.5, 39]}
    cameraTarget={[52, 3.2, 13]}
    fov={42}
    shadowSpan={60}
    town={getSampleLivingTown()}
    frame={60}
    title="REGION 2 · GOLDEN PLAINS WINDMILL COOPERATIVE"
    subtitle="SPINNING 4-SAIL WINDMILL · WHEAT FIELDS · A* TRADE ROAD TO THE EASTERN ORE FOUNDRY"
  />
);
