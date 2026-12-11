import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { CameraRig, GenesisValley3D } from "../world/GenesisValley3D";
import { daySnapshotToTown } from "../episode/adapter";
import { BenchVideoData, FONT_MONO, FONT_SANS } from "../bench/benchTypes";

import videoDataRaw from "../data/bench_video_data.json";

const DATA = videoDataRaw as unknown as BenchVideoData;

const GL_BRIGHT = {
  antialias: true,
  toneMapping: THREE.ACESFilmicToneMapping,
  toneMappingExposure: 1.28,
};

const GL_DARK = {
  antialias: true,
  toneMapping: THREE.ACESFilmicToneMapping,
  toneMappingExposure: 1.06,
};

/**
 * High-CTR 1280×720 YouTube Thumbnail:
 * Clean visual split: LEFT ($0.04 / $0.33 Thriving Midday 3D Town) VS RIGHT ($4.42 Collapsed Red Twilight Town)
 * + Massive bold 3-word hook readable even at 160px mobile width: "CHEAP AI WON."
 */
export const BenchThumbnail: React.FC = () => {
  const terraTown = useMemo(
    () =>
      daySnapshotToTown(
        DATA.featuredWorlds.terra.days[23],
        DATA.featuredWorlds.terra.days[24],
        0.8
      ),
    []
  );
  const astraTown = useMemo(
    () =>
      daySnapshotToTown(
        DATA.featuredWorlds.astra.days[23],
        DATA.featuredWorlds.astra.days[24],
        0.8
      ),
    []
  );

  return (
    <AbsoluteFill style={{ background: "#050811", fontFamily: FONT_SANS }}>
      {/* LEFT HALF: Thriving Cheap AI ($0.04–$0.33) */}
      <div style={{ position: "absolute", left: 0, top: 0, width: 640, height: 720, overflow: "hidden" }}>
        <ThreeCanvas width={640} height={720} shadows="percentage" gl={GL_BRIGHT}>
          <CameraRig position={[-10, 22, 34]} target={[4, 1.5, 6]} fov={44} />
          <GenesisValley3D
            frame={60}
            timeOfDay="midday"
            seed={2026}
            shadowTarget={[4, 0, 6]}
            shadowSpan={64}
            town={terraTown}
            currentDay={25}
            dayProgress={0.5}
          />
        </ThreeCanvas>
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(180deg, rgba(4, 24, 18, 0.72) 0%, rgba(4,24,18,0.12) 45%, rgba(4,16,18,0.82) 100%)",
          }}
        />
        <div style={{ position: "absolute", top: 36, left: 36 }}>
          <div
            style={{
              fontFamily: FONT_MONO,
              fontSize: 22,
              fontWeight: 900,
              color: "#052E16",
              background: "#34D399",
              display: "inline-block",
              padding: "5px 14px",
              borderRadius: 8,
            }}
          >
            #1–#3 WINNERS
          </div>
          <div
            style={{
              fontFamily: FONT_MONO,
              fontSize: 108,
              fontWeight: 900,
              color: "#34D399",
              lineHeight: 0.98,
              marginTop: 10,
              textShadow: "0 8px 28px rgba(0,0,0,0.95)",
            }}
          >
            $0.04
          </div>
          <div
            style={{
              fontFamily: FONT_MONO,
              fontSize: 28,
              fontWeight: 900,
              color: "#FFFFFF",
              marginTop: 6,
              textShadow: "0 4px 14px rgba(0,0,0,0.95)",
            }}
          >
            14/16 SURVIVED
          </div>
        </div>
      </div>

      {/* RIGHT HALF: Starving Expensive Flagship ($4.42) */}
      <div style={{ position: "absolute", left: 640, top: 0, width: 640, height: 720, overflow: "hidden" }}>
        <ThreeCanvas width={640} height={720} shadows="percentage" gl={GL_DARK}>
          <CameraRig position={[22, 22, 34]} target={[4, 1.5, 6]} fov={44} />
          <GenesisValley3D
            frame={60}
            timeOfDay="twilight"
            seed={2026}
            shadowTarget={[4, 0, 6]}
            shadowSpan={64}
            town={astraTown}
            currentDay={25}
            dayProgress={0.5}
          />
        </ThreeCanvas>
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(180deg, rgba(45, 8, 14, 0.78) 0%, rgba(120, 18, 28, 0.28) 45%, rgba(20, 6, 12, 0.88) 100%)",
          }}
        />
        <div style={{ position: "absolute", top: 36, right: 36, textAlign: "right" }}>
          <div
            style={{
              fontFamily: FONT_MONO,
              fontSize: 22,
              fontWeight: 900,
              color: "#FFFFFF",
              background: "#DC2626",
              display: "inline-block",
              padding: "5px 14px",
              borderRadius: 8,
            }}
          >
            FLAGSHIP AI
          </div>
          <div
            style={{
              fontFamily: FONT_MONO,
              fontSize: 108,
              fontWeight: 900,
              color: "#F87171",
              lineHeight: 0.98,
              marginTop: 10,
              textShadow: "0 8px 28px rgba(0,0,0,0.95)",
            }}
          >
            $4.42
          </div>
          <div
            style={{
              fontFamily: FONT_MONO,
              fontSize: 28,
              fontWeight: 900,
              color: "#FECACA",
              marginTop: 6,
              textShadow: "0 4px 14px rgba(0,0,0,0.95)",
            }}
          >
            50% DEAD ☠
          </div>
        </div>
      </div>

      {/* Diagonal Lightning / Gold Divider */}
      <div
        style={{
          position: "absolute",
          left: 636,
          top: 0,
          bottom: 0,
          width: 8,
          background: "#FCD34D",
          boxShadow: "0 0 32px rgba(252, 211, 77, 0.9)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: 235,
          transform: "translate(-50%, -50%)",
          background: "#050811",
          border: "4px solid #FCD34D",
          borderRadius: 999,
          width: 96,
          height: 96,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: FONT_MONO,
          fontSize: 38,
          fontWeight: 900,
          color: "#FCD34D",
          boxShadow: "0 10px 30px rgba(0,0,0,0.9)",
        }}
      >
        VS
      </div>

      {/* Massive Bottom Headline Banner (100% readable at tiny mobile size!) */}
      <div
        style={{
          position: "absolute",
          left: 36,
          right: 36,
          bottom: 34,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <div
          style={{
            background: "rgba(5, 8, 17, 0.92)",
            border: "4px solid #FCD34D",
            borderRadius: 20,
            padding: "14px 44px",
            boxShadow: "0 20px 50px rgba(0,0,0,0.92)",
          }}
        >
          <span
            style={{
              fontSize: 82,
              fontWeight: 950,
              letterSpacing: "-0.02em",
              color: "#FFFFFF",
              textTransform: "uppercase",
            }}
          >
            CHEAP AI <span style={{ color: "#34D399" }}>WON.</span>
          </span>
        </div>
        <div
          style={{
            fontFamily: FONT_MONO,
            fontSize: 22,
            fontWeight: 900,
            color: "#FCD34D",
            marginTop: 10,
            textShadow: "0 3px 12px rgba(0,0,0,0.95)",
            letterSpacing: "0.08em",
          }}
        >
          8 OPENAI MODELS · 1 STARVING 3D WORLD
        </div>
      </div>
    </AbsoluteFill>
  );
};
