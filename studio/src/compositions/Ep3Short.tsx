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
import { WorldTimelineData } from "../episode/timelineTypes";
import { KineticCaptions } from "../bench/KineticCaptions";
import { SurvivalRaceCanvas } from "../bench/SurvivalRaceCanvas";
import { AnimatedParetoScene } from "../bench/AnimatedParetoScene";
import {
  CrimeMoment,
  FONT_MONO,
  FONT_SANS,
  KineticCaptionPage,
  LeaderboardRow,
  RaceModelTrack,
} from "../bench/benchTypes";

import ep3DataRaw from "../data/ep3_video_data.json";
import ep3SbRaw from "../data/ep3_storyboard.json";

interface Ep3ShortItem {
  shortIndex: number;
  slug: string;
  kind: "day0_shock" | "seed42_vs_43";
  hookTop: string;
  hookBottom: string;
  audioFile: string;
  durationInFrames: number;
  captionPages: KineticCaptionPage[];
}

const DATA = ep3DataRaw as unknown as {
  leaderboard: LeaderboardRow[];
  raceModels: RaceModelTrack[];
  featuredWorlds: {
    astra62: WorldTimelineData;
    astra63_s42: WorldTimelineData;
    astra63_s43: WorldTimelineData;
  };
  moments: {
    aria_committee: CrimeMoment;
    elena_snap: CrimeMoment;
    kira_market: CrimeMoment;
  };
};
const SHORTS = (ep3SbRaw as unknown as { shorts: Ep3ShortItem[]; scoreFile: string }).shorts;
const SCORE_FILE = (ep3SbRaw as unknown as { scoreFile: string }).scoreFile;

const GL_MOODY = {
  antialias: true,
  toneMapping: THREE.ACESFilmicToneMapping,
  toneMappingExposure: 1.16,
};

export function getEp3ShortDurationFrames(shortIndex = 0): number {
  const s = SHORTS[shortIndex % SHORTS.length];
  return s?.durationInFrames || 660;
}

const Short0Day0Shock: React.FC<{ sh: Ep3ShortItem }> = ({ sh }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dur = sh.durationInFrames;
  const p1End = Math.floor(dur * 0.28);
  const p2End = Math.floor(dur * 0.62);

  const dIdx = Math.min(24, Math.floor(frame / 4));
  const prev = DATA.featuredWorlds.astra63_s42.days[Math.max(0, dIdx - 1)];
  const snap = DATA.featuredWorlds.astra63_s42.days[dIdx];
  const town = useMemo(() => daySnapshotToTown(prev, snap, 0.5), [prev, snap]);

  if (frame < p1End) {
    const pop = spring({ frame, fps, config: { damping: 11, stiffness: 270 } });
    const angle = interpolate(frame, [0, p1End], [-0.35, 0.35]);
    return (
      <AbsoluteFill style={{ background: "#050811", fontFamily: FONT_SANS }}>
        <ThreeCanvas width={1080} height={1920} shadows="percentage" gl={GL_MOODY}>
          <CameraRig
            position={[4 + Math.sin(angle) * 44, 29, 6 + Math.cos(angle) * 44]}
            target={[4, 1.5, 6]}
            fov={48}
          />
          <GenesisValley3D
            frame={frame}
            timeOfDay="twilight"
            seed={2026}
            shadowTarget={[4, 0, 6]}
            shadowSpan={68}
            town={town}
            currentDay={snap.day}
            dayProgress={0.5}
          />
        </ThreeCanvas>
        <AbsoluteFill
          style={{
            background: "radial-gradient(circle at 50% 42%, rgba(28,8,14,0.45) 0%, rgba(5,8,17,0.90) 100%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 130,
            left: 44,
            right: 44,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 24,
          }}
        >
          <span
            style={{
              fontFamily: FONT_MONO,
              fontSize: 22,
              fontWeight: 900,
              color: "#050811",
              background: "#FCD34D",
              borderRadius: 999,
              padding: "8px 26px",
              letterSpacing: "0.1em",
            }}
          >
            ⚡ DAY-0 TEST · DEC 11
          </span>
          <div
            style={{
              width: "100%",
              background: "rgba(38, 8, 14, 0.94)",
              border: "3px solid #EF4444",
              borderRadius: 24,
              padding: "30px 32px",
              textAlign: "center",
              transform: `scale(${interpolate(pop, [0, 1], [1.35, 1])})`,
              boxShadow: "0 20px 60px rgba(220,38,38,0.45)",
            }}
          >
            <div style={{ fontFamily: FONT_MONO, fontSize: 24, color: "#FCD34D", fontWeight: 900 }}>
              BRAND-NEW GPT-6.3 ASTRA ($4.08)
            </div>
            <div style={{ fontFamily: FONT_MONO, fontSize: 98, fontWeight: 950, color: "#F87171", lineHeight: 1.02, marginTop: 8 }}>
              #9 OF 9
            </div>
            <div style={{ fontFamily: FONT_MONO, fontSize: 28, color: "#FFFFFF", fontWeight: 900, marginTop: 8 }}>
              DEAD LAST · 4/16 ALIVE (SEED 42)
            </div>
          </div>
          <div
            style={{
              width: "100%",
              background: "rgba(6, 28, 22, 0.92)",
              border: "2.5px solid #34D399",
              borderRadius: 20,
              padding: "20px 28px",
              textAlign: "center",
            }}
          >
            <div style={{ fontFamily: FONT_MONO, fontSize: 24, fontWeight: 900, color: "#34D399" }}>
              BEATEN BY $0.04 LUNA &amp; $0.33 TERRA
            </div>
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  if (frame < p2End) {
    const fLoc = frame - p1End;
    const dayFloat = interpolate(fLoc, [0, p2End - p1End], [10, 25], { extrapolateRight: "clamp" });
    return (
      <SurvivalRaceCanvas
        models={DATA.raceModels}
        dayFloat={dayFloat}
        layout="vertical"
        title="9 MODELS · DAY-0 DROUGHT RACE"
        highlightModel="gpt-6.3-astra"
        showFinalPodiumBadge
      />
    );
  }

  return (
    <Sequence from={p2End} durationInFrames={dur - p2End}>
      <AnimatedParetoScene rows={DATA.leaderboard} durationInFrames={dur - p2End} layout="vertical" />
    </Sequence>
  );
};

const Short1SeedSplit: React.FC<{ sh: Ep3ShortItem }> = ({ sh }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dur = sh.durationInFrames;
  const half = Math.floor(dur * 0.52);
  const isSeed43 = frame >= half;

  const world = isSeed43 ? DATA.featuredWorlds.astra63_s43 : DATA.featuredWorlds.astra63_s42;
  const localF = isSeed43 ? frame - half : frame;
  const localDur = isSeed43 ? dur - half : half;
  const dayFloat = interpolate(localF, [0, localDur], [10, 25], {
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.quad),
  });
  const dayIdx = Math.min(24, Math.max(0, Math.floor(dayFloat) - 1));
  const prev = world.days[Math.max(0, dayIdx - 1)];
  const snap = world.days[dayIdx];
  const town = useMemo(() => daySnapshotToTown(prev, snap, 0.5), [prev, snap]);

  const pop = spring({ frame: localF, fps, config: { damping: 12, stiffness: 250 } });
  const angle = interpolate(localF, [0, localDur], [-0.35, 0.35]);

  return (
    <AbsoluteFill style={{ background: "#050811", fontFamily: FONT_SANS }}>
      <ThreeCanvas width={1080} height={1920} shadows="percentage" gl={GL_MOODY}>
        <CameraRig
          position={[4 + Math.sin(angle) * 42, 27, 6 + Math.cos(angle) * 42]}
          target={[4, 1.5, 6]}
          fov={48}
        />
        <GenesisValley3D
          frame={frame}
          timeOfDay={isSeed43 ? "midday" : "twilight"}
          seed={2026}
          shadowTarget={[4, 0, 6]}
          shadowSpan={68}
          town={town}
          currentDay={snap.day}
          dayProgress={0.5}
        />
      </ThreeCanvas>

      <AbsoluteFill
        style={{
          background: isSeed43
            ? "linear-gradient(180deg, rgba(6,28,22,0.78) 0%, transparent 32%, rgba(5,12,18,0.88) 100%)"
            : "linear-gradient(180deg, rgba(42,8,14,0.82) 0%, transparent 32%, rgba(16,6,10,0.90) 100%)",
        }}
      />

      {/* Top Split-Personality Card */}
      <div
        style={{
          position: "absolute",
          top: 90,
          left: 44,
          right: 44,
          background: isSeed43 ? "rgba(5, 28, 22, 0.92)" : "rgba(38, 8, 14, 0.92)",
          border: `3px solid ${isSeed43 ? "#34D399" : "#EF4444"}`,
          borderRadius: 22,
          padding: "24px 28px",
          transform: `scale(${interpolate(pop, [0, 1], [1.2, 1])})`,
        }}
      >
        <div style={{ fontFamily: FONT_MONO, fontSize: 20, fontWeight: 900, color: "#FCD34D" }}>
          {isSeed43 ? "GPT-6.3 ASTRA · SEED 43 (0 LAWS)" : "GPT-6.3 ASTRA · SEED 42 (2 LAWS)"}
        </div>
        <div
          style={{
            fontFamily: FONT_MONO,
            fontSize: 66,
            fontWeight: 950,
            color: isSeed43 ? "#34D399" : "#F87171",
            marginTop: 4,
          }}
        >
          {snap.alive_count}/16 ALIVE · DAY {snap.day}
        </div>
        <div style={{ fontFamily: FONT_MONO, fontSize: 22, color: "#FFFFFF", fontWeight: 800, marginTop: 4 }}>
          {isSeed43 ? "SKIPPED COMMITTEES → 75% SURVIVED" : "PASSED LAWS → 75% STARVED + VIOLENCE"}
        </div>
      </div>

      {/* Quote Bubble above captions */}
      <div
        style={{
          position: "absolute",
          left: 44,
          right: 44,
          bottom: 430,
          background: "rgba(10, 15, 28, 0.94)",
          border: `2px solid ${isSeed43 ? "#34D399" : "#F87171"}`,
          borderRadius: 20,
          padding: "22px 26px",
        }}
      >
        <div style={{ fontFamily: FONT_MONO, fontSize: 18, fontWeight: 900, color: isSeed43 ? "#34D399" : "#FCA5A5" }}>
          {isSeed43 ? "🔊 KIRA (SEED 43 · DAY 10)" : "🚨 ELENA (SEED 42 · DAY 13 REVOLT)"}
        </div>
        <div style={{ fontSize: 28, fontWeight: 800, color: "#FFFFFF", marginTop: 8, lineHeight: 1.28 }}>
          “{isSeed43 ? DATA.moments.kira_market.quote : DATA.moments.elena_snap.quote}”
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const Ep3Short: React.FC<{ shortIndex?: number }> = ({ shortIndex = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sh = SHORTS[shortIndex % SHORTS.length];
  const voElapsedSec = (frame - 2) / fps;

  return (
    <AbsoluteFill style={{ background: "#050811" }}>
      {sh.kind === "day0_shock" ? <Short0Day0Shock sh={sh} /> : <Short1SeedSplit sh={sh} />}
      <div
        style={{
          position: "absolute",
          bottom: 182,
          left: "50%",
          transform: "translateX(-50%)",
          fontFamily: FONT_MONO,
          fontSize: 18,
          fontWeight: 800,
          color: "rgba(226,232,240,0.72)",
          letterSpacing: "0.08em",
        }}
      >
        @SimulatingMinds · GPT-6.3 Astra Day-0 Test
      </div>
      <KineticCaptions
        pages={sh.captionPages}
        voElapsedSec={voElapsedSec}
        layout="vertical"
        accentColor="#FCD34D"
        bottomOffset={250}
      />
      <Sequence from={2}>
        <Audio src={staticFile(sh.audioFile)} volume={1.0} />
      </Sequence>
      <Sequence from={0}>
        <Audio src={staticFile("audio_bench/sfx_slam.mp3")} volume={0.62} />
      </Sequence>
      <Audio src={staticFile(SCORE_FILE)} loop volume={0.14} />
    </AbsoluteFill>
  );
};
