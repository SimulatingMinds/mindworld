import React, { useMemo } from "react";
import * as THREE from "three";
import {
  AbsoluteFill,
  Easing,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Audio } from "@remotion/media";
import { ThreeCanvas } from "@remotion/three";
import { CameraRig, GenesisValley3D } from "../world/GenesisValley3D";
import { daySnapshotToTown } from "../episode/adapter";
import { KineticCaptions } from "../bench/KineticCaptions";
import { SurvivalRaceCanvas } from "../bench/SurvivalRaceCanvas";
import { CrimeScene3D } from "../bench/CrimeScene3D";
import { AnimatedParetoScene } from "../bench/AnimatedParetoScene";
import {
  BenchStoryboardData,
  BenchStoryboardShort,
  BenchVideoData,
  FONT_MONO,
  FONT_SANS,
} from "../bench/benchTypes";

import videoDataRaw from "../data/bench_video_data.json";
import storyboardRaw from "../data/bench_storyboard.json";

const DATA = videoDataRaw as unknown as BenchVideoData;
const STORYBOARD = storyboardRaw as unknown as BenchStoryboardData;

const GL_BRIGHT = {
  antialias: true,
  toneMapping: THREE.ACESFilmicToneMapping,
  toneMappingExposure: 1.24,
};

export function getBenchShortDurationFrames(shortIndex = 0): number {
  const s = STORYBOARD.shorts[shortIndex % STORYBOARD.shorts.length];
  return s?.durationInFrames || 660;
}

/** Short 0: "$4.42 VS $0.04 — Cheap AI Crushed the Flagships" (0.0s Slam -> Live Drought Race -> Animated Pareto) */
const ShortParetoShock: React.FC<{ sh: BenchStoryboardShort }> = ({ sh }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dur = sh.durationInFrames;

  const phase1End = Math.floor(dur * 0.24); // 0 - ~5.3s: Giant $4.42 vs $0.04 3D shock slam
  const phase2End = Math.floor(dur * 0.58); // ~5.3s - ~13s: Fast 8-model vertical survival race
  // ~13s - end: Animated vertical Pareto Frontier reveal!

  const dIdx = Math.min(24, Math.floor(frame / 4));
  const prevSnap = DATA.featuredWorlds.terra.days[Math.max(0, dIdx - 1)];
  const snap = DATA.featuredWorlds.terra.days[dIdx];
  const town = useMemo(() => daySnapshotToTown(prevSnap, snap, 0.5), [prevSnap, snap]);

  if (frame < phase1End) {
    const pop1 = spring({ frame, fps, config: { damping: 11, stiffness: 280 } });
    const pop2 = spring({ frame: Math.max(0, frame - 14), fps, config: { damping: 11, stiffness: 280 } });
    const angle = interpolate(frame, [0, phase1End], [-0.35, 0.35]);
    return (
      <AbsoluteFill style={{ background: "#050811", fontFamily: FONT_SANS }}>
        <ThreeCanvas width={1080} height={1920} shadows="percentage" gl={GL_BRIGHT}>
          <CameraRig
            position={[4 + Math.sin(angle) * 44, 30, 6 + Math.cos(angle) * 44]}
            target={[4, 1.5, 6]}
            fov={48}
          />
          <GenesisValley3D
            frame={frame}
            timeOfDay="golden_hour"
            seed={2026}
            shadowTarget={[4, 0, 6]}
            shadowSpan={70}
            town={town}
            currentDay={snap.day}
            dayProgress={0.5}
          />
        </ThreeCanvas>
        <AbsoluteFill
          style={{
            background:
              "radial-gradient(circle at 50% 42%, rgba(5,8,17,0.42) 0%, rgba(5,8,17,0.88) 100%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 120,
            left: 48,
            right: 48,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 24,
          }}
        >
          <span
            style={{
              fontFamily: FONT_MONO,
              fontSize: 20,
              fontWeight: 900,
              color: "#FCD34D",
              background: "rgba(5,8,17,0.86)",
              border: "2px solid rgba(252,211,77,0.65)",
              borderRadius: 999,
              padding: "8px 24px",
              letterSpacing: "0.1em",
            }}
          >
            8 AI CIVILIZATIONS · SAME DROUGHT
          </span>

          {/* Red Flagship card */}
          <div
            style={{
              width: "100%",
              background: "rgba(32, 8, 14, 0.92)",
              border: "3px solid #F87171",
              borderRadius: 24,
              padding: "28px 34px",
              textAlign: "center",
              transform: `scale(${interpolate(pop1, [0, 1], [1.35, 1])})`,
              boxShadow: "0 20px 55px rgba(220,38,38,0.4)",
            }}
          >
            <div style={{ fontFamily: FONT_MONO, fontSize: 22, color: "#FCA5A5", fontWeight: 800 }}>
              FLAGSHIP · gpt-6.2-astra
            </div>
            <div style={{ fontFamily: FONT_MONO, fontSize: 112, fontWeight: 900, color: "#F87171", lineHeight: 1.0 }}>
              $4.42
            </div>
            <div style={{ fontFamily: FONT_MONO, fontSize: 26, color: "#FFFFFF", fontWeight: 800 }}>
              50% OF CITIZENS DIED (8/16)
            </div>
          </div>

          <div
            style={{
              fontFamily: FONT_MONO,
              fontSize: 42,
              fontWeight: 900,
              color: "#FCD34D",
            }}
          >
            BEATEN BY ↓
          </div>

          {/* Green 4-cent card */}
          <div
            style={{
              width: "100%",
              background: "rgba(5, 30, 22, 0.94)",
              border: "3px solid #34D399",
              borderRadius: 24,
              padding: "28px 34px",
              textAlign: "center",
              transform: `scale(${interpolate(pop2, [0, 1], [1.35, 1])})`,
              boxShadow: "0 20px 55px rgba(16,185,129,0.42)",
            }}
          >
            <div style={{ fontFamily: FONT_MONO, fontSize: 22, color: "#6EE7B7", fontWeight: 800 }}>
              ROUTINE · gpt-6-luna (110× CHEAPER)
            </div>
            <div style={{ fontFamily: FONT_MONO, fontSize: 112, fontWeight: 900, color: "#34D399", lineHeight: 1.0 }}>
              $0.04
            </div>
            <div style={{ fontFamily: FONT_MONO, fontSize: 26, color: "#FFFFFF", fontWeight: 800 }}>
              #1 TERRA ($0.33) KEPT 14/16 ALIVE
            </div>
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  if (frame < phase2End) {
    const fLoc = frame - phase1End;
    const dayFloat = interpolate(fLoc, [0, phase2End - phase1End], [8, 25], {
      extrapolateRight: "clamp",
    });
    return (
      <SurvivalRaceCanvas
        models={DATA.raceModels}
        dayFloat={dayFloat}
        layout="vertical"
        title="LIVE DROUGHT COLLAPSE"
        showFinalPodiumBadge
      />
    );
  }

  return (
    <Sequence from={phase2End} durationInFrames={dur - phase2End}>
      <AnimatedParetoScene
        rows={DATA.leaderboard}
        durationInFrames={dur - phase2End}
        layout="vertical"
      />
    </Sequence>
  );
};

/** Short 1: "The ONLY AI Model That Turned Violent" (Red Alert Slam -> 3D Dax Heist & Soren Profiteering) */
const ShortViolenceHeist: React.FC<{ sh: BenchStoryboardShort }> = ({ sh }) => {
  const frame = useCurrentFrame();
  const dur = sh.durationInFrames;
  // Immediate 3D Crime-Scene zoom from Frame 0 (zero slow intro!), progressing through Dax D5 -> Dax D7 Heist -> Soren D10 -> Day 14 collapse!
  return (
    <CrimeScene3D
      gpt41World={DATA.featuredWorlds.gpt41}
      daxD5={DATA.crimeMoments.dax_d5}
      daxD7={DATA.crimeMoments.dax_d7}
      sorenD10={DATA.crimeMoments.soren_d10}
      durationInFrames={dur}
      layout="vertical"
      daxClipFrame={Math.floor(dur * 0.28)}
      sorenClipFrame={Math.floor(dur * 0.58)}
    />
  );
};

/** Short 2: "Watch 8 AI Civilizations Hit a Drought (Live Race)" — Moving on Frame 1! */
const ShortLiveRace: React.FC<{ sh: BenchStoryboardShort }> = ({ sh }) => {
  const frame = useCurrentFrame();
  const dur = sh.durationInFrames;
  const dayFloat = interpolate(frame, [0, dur - 30], [1, 25], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  return (
    <SurvivalRaceCanvas
      models={DATA.raceModels}
      dayFloat={dayFloat}
      layout="vertical"
      title="8 AI CIVILIZATIONS VS. DROUGHT"
      showFinalPodiumBadge
    />
  );
};

export interface BenchShortProps {
  shortIndex?: number;
}

export const BenchShort: React.FC<BenchShortProps> = ({ shortIndex = 0 }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const sh = STORYBOARD.shorts[shortIndex % STORYBOARD.shorts.length];
  const voElapsedSec = (frame - 2) / fps;

  const accent =
    sh.kind === "violence_heist"
      ? "#F87171"
      : sh.kind === "pareto_shock"
      ? "#FCD34D"
      : "#34D399";

  return (
    <AbsoluteFill style={{ background: "#050811" }}>
      {/* Visual Engine */}
      {sh.kind === "pareto_shock" && <ShortParetoShock sh={sh} />}
      {sh.kind === "violence_heist" && <ShortViolenceHeist sh={sh} />}
      {sh.kind === "live_race" && <ShortLiveRace sh={sh} />}

      {/* Subtle top-right @SimulatingMinds watermark */}
      <div
        style={{
          position: "absolute",
          bottom: 182,
          left: "50%",
          transform: "translateX(-50%)",
          fontFamily: FONT_MONO,
          fontSize: 18,
          fontWeight: 800,
          color: "rgba(226, 232, 240, 0.72)",
          letterSpacing: "0.08em",
          pointerEvents: "none",
        }}
      >
        @SimulatingMinds · MindWorld-Bench v1.0
      </div>

      {/* Whisper Word-by-Word Kinetic Captions (Shorts-safe position!) */}
      <KineticCaptions
        pages={sh.captionPages}
        voElapsedSec={voElapsedSec}
        layout="vertical"
        accentColor={accent}
        bottomOffset={250}
      />

      {/* Voiceover (cedar, 1.08x snappy pacing) */}
      <Sequence from={2}>
        <Audio src={staticFile(sh.audioFile)} volume={1.0} />
      </Sequence>

      {/* Instant Frame-1 Impact SFX */}
      <Sequence from={0}>
        <Audio
          src={staticFile(
            sh.kind === "violence_heist"
              ? "audio_bench/sfx_heist_alarm.mp3"
              : "audio_bench/sfx_slam.mp3"
          )}
          volume={0.62}
        />
      </Sequence>

      {/* Mid-Short Escalation SFX */}
      <Sequence from={Math.floor(durationInFrames * 0.45)}>
        <Audio
          src={staticFile(
            sh.kind === "live_race"
              ? "audio_bench/sfx_tick_death.mp3"
              : "audio_bench/sfx_slam.mp3"
          )}
          volume={0.52}
        />
      </Sequence>

      {/* Ducked Electronic Synth Bed */}
      <Audio src={staticFile(STORYBOARD.scoreFile)} loop volume={0.14} />
    </AbsoluteFill>
  );
};
