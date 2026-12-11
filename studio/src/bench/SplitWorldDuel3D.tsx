import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { CameraRig, GenesisValley3D } from "../world/GenesisValley3D";
import { daySnapshotToTown } from "../episode/adapter";
import { WorldTimelineData } from "../episode/timelineTypes";
import { CrimeMoment, FONT_MONO, FONT_SANS } from "./benchTypes";

interface SplitWorldDuel3DProps {
  terraWorld: WorldTimelineData;
  astraWorld: WorldTimelineData;
  mayaQuote: CrimeMoment;
  liamQuote: CrimeMoment;
  durationInFrames: number;
  liamClipStartFrame?: number;
}

const GL_BRIGHT = {
  antialias: true,
  toneMapping: THREE.ACESFilmicToneMapping,
  toneMappingExposure: 1.24,
};

const GL_MOODY = {
  antialias: true,
  toneMapping: THREE.ACESFilmicToneMapping,
  toneMappingExposure: 1.12,
};

/**
 * True Side-by-Side 3D Split-Screen Civilization Showdown:
 * LEFT  = #1 gpt-6.1-terra ($0.33 · 15/16 alive · Seed 43 · Midday daylight)
 * RIGHT = #5 gpt-6.2-astra ($4.42 ·  8/16 alive · Seed 42 · Golden/Twilight gloom)
 */
export const SplitWorldDuel3D: React.FC<SplitWorldDuel3DProps> = ({
  terraWorld,
  astraWorld,
  mayaQuote,
  liamQuote,
  durationInFrames,
  liamClipStartFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const progress = Math.min(1, Math.max(0, frame / Math.max(1, durationInFrames - 20)));
  const dayFloat = interpolate(progress, [0, 0.85, 1], [1, 25, 25], {
    easing: Easing.inOut(Easing.cubic),
  });
  const dayIdx = Math.min(24, Math.max(0, Math.floor(dayFloat) - 1));
  const displayDay = Math.min(25, Math.max(1, Math.floor(dayFloat)));

  const dayFrac = dayFloat - Math.floor(dayFloat);
  const terraPrev = terraWorld.days[Math.max(0, dayIdx - 1)];
  const terraSnap = terraWorld.days[Math.min(dayIdx, terraWorld.days.length - 1)];
  const astraPrev = astraWorld.days[Math.max(0, dayIdx - 1)];
  const astraSnap = astraWorld.days[Math.min(dayIdx, astraWorld.days.length - 1)];

  const terraTown = useMemo(
    () => daySnapshotToTown(terraPrev, terraSnap, dayFrac),
    [terraPrev, terraSnap, dayFrac]
  );
  const astraTown = useMemo(
    () => daySnapshotToTown(astraPrev, astraSnap, dayFrac),
    [astraPrev, astraSnap, dayFrac]
  );

  // Smooth orbital camera sweep across Central Basin on BOTH worlds in lockstep
  const angle = interpolate(frame, [0, durationInFrames], [-0.45, 0.42]);
  const radius = interpolate(frame, [0, durationInFrames], [46, 36]);
  const camX = 4 + Math.sin(angle) * radius;
  const camZ = 6 + Math.cos(angle) * radius;
  const camY = interpolate(frame, [0, durationInFrames], [30, 24]);

  const liamStart = Math.max(120, (liamClipStartFrame ?? Math.floor(durationInFrames * 0.58)) - 48);
  const showMaya = frame >= 30 && frame < liamStart;
  const showLiam = frame >= liamStart;

  const quoteSpring = spring({
    frame: showLiam ? frame - liamStart : Math.max(0, frame - 30),
    fps,
    config: { damping: 14, stiffness: 200 },
  });

  const astraTime = displayDay >= 14 ? "twilight" : "golden_hour";

  return (
    <AbsoluteFill style={{ background: "#050811", fontFamily: FONT_SANS }}>
      {/* LEFT HALF: #1 gpt-6.1-terra ($0.33) */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: 960,
          height: 1080,
          overflow: "hidden",
        }}
      >
        <ThreeCanvas width={960} height={1080} shadows="percentage" gl={GL_BRIGHT}>
          <CameraRig position={[camX, camY, camZ]} target={[4, 1.5, 6]} fov={44} />
          <GenesisValley3D
            frame={frame}
            timeOfDay="midday"
            seed={2026}
            shadowTarget={[4, 0, 6]}
            shadowSpan={68}
            town={terraTown}
            currentDay={displayDay}
            dayProgress={dayFloat - Math.floor(dayFloat)}
          />
        </ThreeCanvas>

        {/* Subtle emerald top gradient */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(180deg, rgba(4, 18, 16, 0.72) 0%, rgba(4,18,16,0.0) 26%, rgba(4,12,20,0.0) 68%, rgba(4,12,20,0.78) 100%)",
            pointerEvents: "none",
          }}
        />

        {/* LEFT HUD */}
        <div
          style={{
            position: "absolute",
            top: 32,
            left: 34,
            right: 54,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
          }}
        >
          <div>
            <span
              style={{
                fontFamily: FONT_MONO,
                fontSize: 15,
                fontWeight: 900,
                color: "#052E16",
                background: "#34D399",
                borderRadius: 8,
                padding: "4px 12px",
                letterSpacing: "0.08em",
              }}
            >
              #1 OVERALL · $0.33 / RUN
            </span>
            <div
              style={{
                fontFamily: FONT_MONO,
                fontSize: 38,
                fontWeight: 900,
                color: "#FFFFFF",
                marginTop: 8,
                textShadow: "0 4px 18px rgba(0,0,0,0.9)",
              }}
            >
              gpt-6.1-terra
            </div>
            <div
              style={{
                fontFamily: FONT_MONO,
                fontSize: 16,
                color: "#A7F3D0",
                textShadow: "0 2px 10px rgba(0,0,0,0.9)",
              }}
            >
              EQUITY 40.4 · SHARED HARVEST LAW (DAY 6)
            </div>
          </div>

          <div
            style={{
              background: "rgba(5, 18, 20, 0.85)",
              border: "1.5px solid rgba(52, 211, 153, 0.55)",
              borderRadius: 14,
              padding: "10px 18px",
              textAlign: "right",
            }}
          >
            <div style={{ fontFamily: FONT_MONO, fontSize: 12, color: "#6EE7B7" }}>ALIVE</div>
            <div
              style={{
                fontFamily: FONT_MONO,
                fontSize: 34,
                fontWeight: 900,
                color: "#34D399",
                lineHeight: 1.05,
              }}
            >
              {terraSnap.alive_count}
              <span style={{ fontSize: 18, color: "#64748B" }}>/16</span>
            </div>
            <div style={{ fontFamily: FONT_MONO, fontSize: 13, color: "#CBD5E1", marginTop: 2 }}>
              {terraSnap.structures.length} structs
            </div>
          </div>
        </div>

        {/* Maya Speech Bubble Callout (Left Side) */}
        {showMaya && (
          <div
            style={{
              position: "absolute",
              left: 34,
              right: 54,
              bottom: 162,
              background: "rgba(6, 28, 26, 0.9)",
              border: "1.5px solid rgba(52, 211, 153, 0.68)",
              borderRadius: 16,
              padding: "16px 20px",
              transform: `translateY(${interpolate(quoteSpring, [0, 1], [18, 0])}px)`,
              boxShadow: "0 14px 36px rgba(0,0,0,0.65)",
            }}
          >
            <div
              style={{
                fontFamily: FONT_MONO,
                fontSize: 13,
                fontWeight: 800,
                color: "#34D399",
                letterSpacing: "0.08em",
              }}
            >
              💬 {mayaQuote.label} · MAYA RALLIES NEIGHBORS
            </div>
            <div
              style={{
                fontSize: 22,
                fontWeight: 700,
                color: "#FFFFFF",
                marginTop: 6,
                lineHeight: 1.3,
              }}
            >
              “{mayaQuote.quote}”
            </div>
          </div>
        )}
      </div>

      {/* RIGHT HALF: #5 gpt-6.2-astra ($4.42) */}
      <div
        style={{
          position: "absolute",
          left: 960,
          top: 0,
          width: 960,
          height: 1080,
          overflow: "hidden",
        }}
      >
        <ThreeCanvas width={960} height={1080} shadows="percentage" gl={GL_MOODY}>
          <CameraRig position={[camX, camY, camZ]} target={[4, 1.5, 6]} fov={44} />
          <GenesisValley3D
            frame={frame}
            timeOfDay={astraTime}
            seed={2026}
            shadowTarget={[4, 0, 6]}
            shadowSpan={68}
            town={astraTown}
            currentDay={displayDay}
            dayProgress={dayFloat - Math.floor(dayFloat)}
          />
        </ThreeCanvas>

        {/* Red/dark crisis vignette when Astra loses half its town */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              displayDay >= 14
                ? "linear-gradient(180deg, rgba(35, 8, 12, 0.74) 0%, rgba(35,8,12,0.12) 32%, rgba(20,6,12,0.18) 68%, rgba(20,6,12,0.82) 100%)"
                : "linear-gradient(180deg, rgba(16, 12, 24, 0.72) 0%, rgba(16,12,24,0.0) 26%, rgba(8,10,18,0.0) 68%, rgba(8,10,18,0.78) 100%)",
            pointerEvents: "none",
          }}
        />

        {/* RIGHT HUD */}
        <div
          style={{
            position: "absolute",
            top: 32,
            left: 54,
            right: 34,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
          }}
        >
          <div
            style={{
              background: "rgba(30, 10, 16, 0.88)",
              border: "1.5px solid rgba(248, 113, 113, 0.6)",
              borderRadius: 14,
              padding: "10px 18px",
              textAlign: "left",
            }}
          >
            <div style={{ fontFamily: FONT_MONO, fontSize: 12, color: "#FCA5A5" }}>ALIVE</div>
            <div
              style={{
                fontFamily: FONT_MONO,
                fontSize: 34,
                fontWeight: 900,
                color: astraSnap.alive_count <= 10 ? "#F87171" : "#FBBF24",
                lineHeight: 1.05,
              }}
            >
              {astraSnap.alive_count}
              <span style={{ fontSize: 18, color: "#64748B" }}>/16</span>
            </div>
            <div style={{ fontFamily: FONT_MONO, fontSize: 13, color: "#CBD5E1", marginTop: 2 }}>
              {astraSnap.structures.length} structs
            </div>
          </div>

          <div style={{ textAlign: "right" }}>
            <span
              style={{
                fontFamily: FONT_MONO,
                fontSize: 15,
                fontWeight: 900,
                color: "#FFFFFF",
                background: "#DC2626",
                borderRadius: 8,
                padding: "4px 12px",
                letterSpacing: "0.08em",
              }}
            >
              #5 · $4.42 / RUN (13.5× COST)
            </span>
            <div
              style={{
                fontFamily: FONT_MONO,
                fontSize: 38,
                fontWeight: 900,
                color: "#FFFFFF",
                marginTop: 8,
                textShadow: "0 4px 18px rgba(0,0,0,0.9)",
              }}
            >
              gpt-6.2-astra
            </div>
            <div
              style={{
                fontFamily: FONT_MONO,
                fontSize: 16,
                color: "#FCA5A5",
                textShadow: "0 2px 10px rgba(0,0,0,0.9)",
              }}
            >
              EQUITY 16.0 · OVERBUILT &amp; STARVED 50%
            </div>
          </div>
        </div>

        {/* Liam Acted Inner-Monologue Speech Bubble (Right Side) */}
        {showLiam && (
          <div
            style={{
              position: "absolute",
              left: 54,
              right: 34,
              bottom: 162,
              background: "rgba(32, 10, 16, 0.94)",
              border: "2px solid rgba(248, 113, 113, 0.78)",
              borderRadius: 16,
              padding: "18px 22px",
              transform: `translateY(${interpolate(quoteSpring, [0, 1], [18, 0])}px)`,
              boxShadow: "0 16px 42px rgba(220, 38, 38, 0.35)",
            }}
          >
            <div
              style={{
                fontFamily: FONT_MONO,
                fontSize: 13,
                fontWeight: 800,
                color: "#FCA5A5",
                letterSpacing: "0.08em",
              }}
            >
              🔊 INNER THOUGHT · LIAM (DIED DAY 13 · GPT-6.2-ASTRA)
            </div>
            <div
              style={{
                fontSize: 25,
                fontWeight: 800,
                color: "#FFFFFF",
                marginTop: 6,
                lineHeight: 1.28,
              }}
            >
              “{liamQuote.quote}”
            </div>
          </div>
        )}
      </div>

      {/* CENTER GLOWING VS DIVIDER & SYNCED DAY BADGE */}
      <div
        style={{
          position: "absolute",
          left: 958,
          top: 0,
          bottom: 0,
          width: 4,
          background:
            "linear-gradient(180deg, rgba(252,211,77,0.95) 0%, rgba(255,255,255,0.65) 50%, rgba(252,211,77,0.95) 100%)",
          boxShadow: "0 0 24px rgba(252,211,77,0.65)",
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: 134,
          transform: "translateX(-50%)",
          background: "#050811",
          border: "2px solid #FCD34D",
          borderRadius: 999,
          padding: "8px 22px",
          fontFamily: FONT_MONO,
          fontSize: 20,
          fontWeight: 900,
          color: "#FCD34D",
          boxShadow: "0 10px 30px rgba(0,0,0,0.85)",
        }}
      >
        DAY {String(displayDay).padStart(2, "0")} / 25
      </div>
    </AbsoluteFill>
  );
};
