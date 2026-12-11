import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { CameraRig, GenesisValley3D } from "../world/GenesisValley3D";
import { daySnapshotToTown } from "../episode/adapter";
import { WorldTimelineData } from "../episode/timelineTypes";
import { FONT_MONO, FONT_SANS } from "../bench/benchTypes";

import ep3DataRaw from "../data/ep3_video_data.json";

const WORLDS = (ep3DataRaw as unknown as {
  featuredWorlds: { astra62: WorldTimelineData; astra63_s42: WorldTimelineData };
}).featuredWorlds;

const GL_GOLD = { antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.24 };
const GL_DARK = { antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.04 };

/** High-CTR Day-0 1280×720 Thumbnail: "6.2 ASTRA (8/16) VS 6.3 ASTRA (4/16)" + "IT GOT WORSE." */
export const Ep3Thumbnail: React.FC = () => {
  const town62 = useMemo(
    () => daySnapshotToTown(WORLDS.astra62.days[23], WORLDS.astra62.days[24], 0.8),
    []
  );
  const town63 = useMemo(
    () => daySnapshotToTown(WORLDS.astra63_s42.days[23], WORLDS.astra63_s42.days[24], 0.8),
    []
  );

  return (
    <AbsoluteFill style={{ background: "#050811", fontFamily: FONT_SANS }}>
      {/* LEFT: GPT-6.2 Astra */}
      <div style={{ position: "absolute", left: 0, top: 0, width: 640, height: 720, overflow: "hidden" }}>
        <ThreeCanvas width={640} height={720} shadows="percentage" gl={GL_GOLD}>
          <CameraRig position={[-10, 22, 34]} target={[4, 1.5, 6]} fov={44} />
          <GenesisValley3D frame={60} timeOfDay="golden_hour" seed={2026} shadowTarget={[4, 0, 6]} shadowSpan={64} town={town62} currentDay={25} dayProgress={0.5} />
        </ThreeCanvas>
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(180deg, rgba(8,22,38,0.76) 0%, rgba(8,22,38,0.14) 46%, rgba(5,12,24,0.86) 100%)",
          }}
        />
        <div style={{ position: "absolute", top: 34, left: 34 }}>
          <div style={{ fontFamily: FONT_MONO, fontSize: 22, fontWeight: 900, color: "#050811", background: "#38BDF8", display: "inline-block", padding: "5px 14px", borderRadius: 8 }}>
            OLD FLAGSHIP
          </div>
          <div style={{ fontFamily: FONT_MONO, fontSize: 82, fontWeight: 950, color: "#FFFFFF", lineHeight: 1.0, marginTop: 10, textShadow: "0 8px 26px rgba(0,0,0,0.95)" }}>
            6.2 ASTRA
          </div>
          <div style={{ fontFamily: FONT_MONO, fontSize: 32, fontWeight: 900, color: "#38BDF8", marginTop: 6 }}>
            8/16 ALIVE (#5)
          </div>
        </div>
      </div>

      {/* RIGHT: BRAND-NEW GPT-6.3 Astra */}
      <div style={{ position: "absolute", left: 640, top: 0, width: 640, height: 720, overflow: "hidden" }}>
        <ThreeCanvas width={640} height={720} shadows="percentage" gl={GL_DARK}>
          <CameraRig position={[22, 22, 34]} target={[4, 1.5, 6]} fov={44} />
          <GenesisValley3D frame={60} timeOfDay="twilight" seed={2026} shadowTarget={[4, 0, 6]} shadowSpan={64} town={town63} currentDay={25} dayProgress={0.5} />
        </ThreeCanvas>
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(180deg, rgba(48,6,12,0.82) 0%, rgba(130,16,26,0.30) 46%, rgba(20,5,10,0.90) 100%)",
          }}
        />
        <div style={{ position: "absolute", top: 34, right: 34, textAlign: "right" }}>
          <div style={{ fontFamily: FONT_MONO, fontSize: 22, fontWeight: 900, color: "#050811", background: "#FCD34D", display: "inline-block", padding: "5px 14px", borderRadius: 8 }}>
            NEW · DAY 0
          </div>
          <div style={{ fontFamily: FONT_MONO, fontSize: 82, fontWeight: 950, color: "#F87171", lineHeight: 1.0, marginTop: 10, textShadow: "0 8px 26px rgba(0,0,0,0.95)" }}>
            6.3 ASTRA
          </div>
          <div style={{ fontFamily: FONT_MONO, fontSize: 32, fontWeight: 900, color: "#FECACA", marginTop: 6 }}>
            4/16 ALIVE (#9 LAST)
          </div>
        </div>
      </div>

      {/* Center Gold Divider + VS */}
      <div style={{ position: "absolute", left: 636, top: 0, bottom: 0, width: 8, background: "#FCD34D", boxShadow: "0 0 32px rgba(252,211,77,0.9)" }} />
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: 240,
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
        }}
      >
        VS
      </div>

      {/* Bottom Shock Banner */}
      <div style={{ position: "absolute", left: 36, right: 36, bottom: 32, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{ background: "rgba(5,8,17,0.94)", border: "4px solid #EF4444", borderRadius: 20, padding: "14px 48px", boxShadow: "0 20px 55px rgba(0,0,0,0.92)" }}>
          <span style={{ fontSize: 80, fontWeight: 950, letterSpacing: "-0.02em", color: "#FFFFFF" }}>
            IT GOT <span style={{ color: "#F87171" }}>WORSE.</span>
          </span>
        </div>
        <div style={{ fontFamily: FONT_MONO, fontSize: 22, fontWeight: 900, color: "#FCD34D", marginTop: 10, letterSpacing: "0.08em" }}>
          DAY-0 LIVE TEST · 9 OPENAI MODELS · $22.19 SPEND LOG
        </div>
      </div>
    </AbsoluteFill>
  );
};
