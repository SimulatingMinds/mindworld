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
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import { CameraRig, GenesisValley3D } from "../world/GenesisValley3D";
import { valleyHeight } from "../world/terrain";
import { daySnapshotToTown } from "../episode/adapter";
import { WorldTimelineData } from "../episode/timelineTypes";
import { KineticCaptions } from "../bench/KineticCaptions";
import { SurvivalRaceCanvas } from "../bench/SurvivalRaceCanvas";
import { AnimatedParetoScene } from "../bench/AnimatedParetoScene";
import { LiveSpendTerminalScene } from "../bench/LiveSpendTerminalScene";
import {
  CrimeMoment,
  ExtraClip,
  FONT_MONO,
  FONT_SANS,
  KineticCaptionPage,
  LeaderboardRow,
  RaceModelTrack,
  SfxCue,
} from "../bench/benchTypes";

import ep3DataRaw from "../data/ep3_video_data.json";
import ep3SbRaw from "../data/ep3_storyboard.json";

interface Ep3VideoData {
  benchmark: string;
  totalRuns: number;
  modelsEvaluated: number;
  totalSuiteSpendUsd: number;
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
  terminalLogLines: string[];
}

interface Ep3Beat {
  id: string;
  kind:
    | "hook_63"
    | "split_62_vs_63"
    | "bureaucracy_crime_63"
    | "seed43_flip"
    | "race_9_models"
    | "pareto_9_models"
    | "spend_log_outro";
  chapterLabel: string;
  headline: string;
  narration: string;
  audioFile: string;
  voDelayFrames: number;
  voDurationSec: number;
  startFrame: number;
  durationInFrames: number;
  captionPages: KineticCaptionPage[];
  extraClips: ExtraClip[];
  sfxCues: SfxCue[];
}

interface Ep3Storyboard {
  fps: number;
  transitionFrames: number;
  episodeTitle: string;
  scoreFile: string;
  totalFrames: number;
  totalDurationSec: number;
  beats: Ep3Beat[];
}

const DATA = ep3DataRaw as unknown as Ep3VideoData;
const SB = ep3SbRaw as unknown as Ep3Storyboard;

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

export function getEp3DurationFrames(): number {
  return SB.totalFrames;
}

/** Beat 0: Breaking Day-0 Hook ("GPT-6.3 ASTRA DROPPED TODAY -> FINISHED #9 OF 9") */
const Hook63Scene: React.FC<{ beat: Ep3Beat }> = ({ beat }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const dIdx = Math.min(24, Math.floor(frame / 10));
  const prev = DATA.featuredWorlds.astra63_s42.days[Math.max(0, dIdx - 1)];
  const snap = DATA.featuredWorlds.astra63_s42.days[dIdx];
  const town = useMemo(() => daySnapshotToTown(prev, snap, 0.5), [prev, snap]);

  const pop1 = spring({ frame: Math.max(0, frame - 2), fps, config: { damping: 12, stiffness: 260 } });
  const pop2 = spring({ frame: Math.max(0, frame - 22), fps, config: { damping: 11, stiffness: 250 } });
  const angle = interpolate(frame, [0, beat.durationInFrames], [-0.4, 0.35]);

  return (
    <AbsoluteFill style={{ background: "#050811", fontFamily: FONT_SANS }}>
      <ThreeCanvas width={1920} height={1080} shadows="percentage" gl={GL_MOODY}>
        <CameraRig
          position={[4 + Math.sin(angle) * 44, 28, 6 + Math.cos(angle) * 44]}
          target={[4, 1.5, 6]}
          fov={44}
        />
        <GenesisValley3D
          frame={frame}
          timeOfDay="twilight"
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
            "radial-gradient(circle at 50% 42%, rgba(28, 8, 12, 0.52) 0%, rgba(5, 8, 17, 0.90) 100%)",
        }}
      />

      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 24,
          paddingBottom: 60,
        }}
      >
        <span
          style={{
            fontFamily: FONT_MONO,
            fontSize: 18,
            fontWeight: 900,
            color: "#050811",
            background: "#FCD34D",
            borderRadius: 999,
            padding: "8px 26px",
            letterSpacing: "0.12em",
          }}
        >
          ⚡ DAY-0 BENCHMARK · DEC 11, 2026
        </span>

        <div
          style={{
            fontFamily: FONT_MONO,
            fontSize: 96,
            fontWeight: 950,
            color: "#FFFFFF",
            letterSpacing: "-0.03em",
            transform: `scale(${interpolate(pop1, [0, 1], [1.3, 1])})`,
            textShadow: "0 10px 40px rgba(0,0,0,0.9)",
          }}
        >
          GPT-6.3 ASTRA
        </div>

        <div
          style={{
            display: "flex",
            gap: 28,
            transform: `scale(${interpolate(pop2, [0, 1], [0.75, 1])})`,
            opacity: Math.min(1, pop2 * 1.4),
          }}
        >
          <div
            style={{
              background: "rgba(38, 8, 14, 0.94)",
              border: "3px solid #EF4444",
              borderRadius: 20,
              padding: "20px 38px",
              textAlign: "center",
              boxShadow: "0 18px 50px rgba(220,38,38,0.45)",
            }}
          >
            <div style={{ fontFamily: FONT_MONO, fontSize: 16, color: "#FCA5A5", fontWeight: 800 }}>
              RANK OUT OF 9 MODELS
            </div>
            <div style={{ fontFamily: FONT_MONO, fontSize: 66, fontWeight: 900, color: "#F87171" }}>
              #9 DEAD LAST
            </div>
          </div>
          <div
            style={{
              background: "rgba(15, 23, 42, 0.92)",
              border: "3px solid #FCD34D",
              borderRadius: 20,
              padding: "20px 38px",
              textAlign: "center",
            }}
          >
            <div style={{ fontFamily: FONT_MONO, fontSize: 16, color: "#FCD34D", fontWeight: 800 }}>
              SEED 42 COLLAPSE · $3.77
            </div>
            <div style={{ fontFamily: FONT_MONO, fontSize: 66, fontWeight: 900, color: "#FFFFFF" }}>
              4 / 16 ALIVE
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Reusable 3D Split-Screen Duel for any two worlds (6.2 vs 6.3, or 6.3 Seed 42 vs Seed 43!) */
const GenericSplit3D: React.FC<{
  leftWorld: WorldTimelineData;
  rightWorld: WorldTimelineData;
  leftBadge: string;
  leftName: string;
  leftSub: string;
  leftColor: string;
  leftTime: "midday" | "golden_hour" | "twilight";
  rightBadge: string;
  rightName: string;
  rightSub: string;
  rightColor: string;
  rightTime: "midday" | "golden_hour" | "twilight";
  quote?: { side: "left" | "right"; tag: string; text: string; startFrame: number };
  durationInFrames: number;
}> = ({
  leftWorld,
  rightWorld,
  leftBadge,
  leftName,
  leftSub,
  leftColor,
  leftTime,
  rightBadge,
  rightName,
  rightSub,
  rightColor,
  rightTime,
  quote,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const prog = Math.min(1, frame / Math.max(1, durationInFrames - 24));
  const dayFloat = interpolate(prog, [0, 0.86, 1], [1, 25, 25], {
    easing: Easing.inOut(Easing.cubic),
  });
  const dayIdx = Math.min(24, Math.max(0, Math.floor(dayFloat) - 1));
  const frac = dayFloat - Math.floor(dayFloat);
  const displayDay = Math.min(25, Math.max(1, Math.floor(dayFloat)));

  const lPrev = leftWorld.days[Math.max(0, dayIdx - 1)];
  const lSnap = leftWorld.days[Math.min(dayIdx, leftWorld.days.length - 1)];
  const rPrev = rightWorld.days[Math.max(0, dayIdx - 1)];
  const rSnap = rightWorld.days[Math.min(dayIdx, rightWorld.days.length - 1)];

  const lTown = useMemo(() => daySnapshotToTown(lPrev, lSnap, frac), [lPrev, lSnap, frac]);
  const rTown = useMemo(() => daySnapshotToTown(rPrev, rSnap, frac), [rPrev, rSnap, frac]);

  const angle = interpolate(frame, [0, durationInFrames], [-0.42, 0.38]);
  const camPos: [number, number, number] = [4 + Math.sin(angle) * 42, 27, 6 + Math.cos(angle) * 42];

  const qShow = quote && frame >= quote.startFrame;
  const qPop = qShow
    ? spring({ frame: frame - quote.startFrame, fps, config: { damping: 14, stiffness: 220 } })
    : 0;

  return (
    <AbsoluteFill style={{ background: "#050811", fontFamily: FONT_SANS }}>
      {/* LEFT 3D WORLD */}
      <div style={{ position: "absolute", left: 0, top: 0, width: 960, height: 1080, overflow: "hidden" }}>
        <ThreeCanvas width={960} height={1080} shadows="percentage" gl={leftTime === "midday" ? GL_BRIGHT : GL_MOODY}>
          <CameraRig position={camPos} target={[4, 1.5, 6]} fov={44} />
          <GenesisValley3D
            frame={frame}
            timeOfDay={leftTime}
            seed={2026}
            shadowTarget={[4, 0, 6]}
            shadowSpan={68}
            town={lTown}
            currentDay={displayDay}
            dayProgress={frac}
          />
        </ThreeCanvas>
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(180deg, rgba(6,10,20,0.74) 0%, transparent 28%, transparent 66%, rgba(6,10,20,0.82) 100%)",
          }}
        />
        <div style={{ position: "absolute", top: 32, left: 34, right: 54, display: "flex", justifyContent: "space-between" }}>
          <div>
            <span
              style={{
                fontFamily: FONT_MONO,
                fontSize: 15,
                fontWeight: 900,
                background: leftColor,
                color: "#050811",
                padding: "4px 12px",
                borderRadius: 8,
              }}
            >
              {leftBadge}
            </span>
            <div style={{ fontFamily: FONT_MONO, fontSize: 36, fontWeight: 900, color: "#FFFFFF", marginTop: 8 }}>
              {leftName}
            </div>
            <div style={{ fontFamily: FONT_MONO, fontSize: 15, color: "#CBD5E1" }}>{leftSub}</div>
          </div>
          <div
            style={{
              background: "rgba(10,16,30,0.88)",
              border: `2px solid ${leftColor}`,
              borderRadius: 14,
              padding: "10px 18px",
              textAlign: "right",
            }}
          >
            <div style={{ fontFamily: FONT_MONO, fontSize: 12, color: "#94A3B8" }}>ALIVE</div>
            <div style={{ fontFamily: FONT_MONO, fontSize: 36, fontWeight: 900, color: leftColor }}>
              {lSnap.alive_count}
              <span style={{ fontSize: 18, color: "#64748B" }}>/16</span>
            </div>
            <div style={{ fontFamily: FONT_MONO, fontSize: 13, color: "#CBD5E1" }}>
              {lSnap.structures.length} structs
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT 3D WORLD */}
      <div style={{ position: "absolute", left: 960, top: 0, width: 960, height: 1080, overflow: "hidden" }}>
        <ThreeCanvas width={960} height={1080} shadows="percentage" gl={rightTime === "midday" ? GL_BRIGHT : GL_MOODY}>
          <CameraRig position={camPos} target={[4, 1.5, 6]} fov={44} />
          <GenesisValley3D
            frame={frame}
            timeOfDay={rightTime}
            seed={2026}
            shadowTarget={[4, 0, 6]}
            shadowSpan={68}
            town={rTown}
            currentDay={displayDay}
            dayProgress={frac}
          />
        </ThreeCanvas>
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              rightTime === "twilight"
                ? "linear-gradient(180deg, rgba(38,8,14,0.78) 0%, rgba(38,8,14,0.16) 35%, rgba(20,6,12,0.84) 100%)"
                : "linear-gradient(180deg, rgba(6,18,16,0.72) 0%, transparent 28%, transparent 66%, rgba(6,14,20,0.8) 100%)",
          }}
        />
        <div style={{ position: "absolute", top: 32, left: 54, right: 34, display: "flex", justifyContent: "space-between" }}>
          <div
            style={{
              background: "rgba(18,10,16,0.88)",
              border: `2px solid ${rightColor}`,
              borderRadius: 14,
              padding: "10px 18px",
            }}
          >
            <div style={{ fontFamily: FONT_MONO, fontSize: 12, color: "#94A3B8" }}>ALIVE</div>
            <div style={{ fontFamily: FONT_MONO, fontSize: 36, fontWeight: 900, color: rightColor }}>
              {rSnap.alive_count}
              <span style={{ fontSize: 18, color: "#64748B" }}>/16</span>
            </div>
            <div style={{ fontFamily: FONT_MONO, fontSize: 13, color: "#CBD5E1" }}>
              {rSnap.structures.length} structs
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <span
              style={{
                fontFamily: FONT_MONO,
                fontSize: 15,
                fontWeight: 900,
                background: rightColor,
                color: "#050811",
                padding: "4px 12px",
                borderRadius: 8,
              }}
            >
              {rightBadge}
            </span>
            <div style={{ fontFamily: FONT_MONO, fontSize: 36, fontWeight: 900, color: "#FFFFFF", marginTop: 8 }}>
              {rightName}
            </div>
            <div style={{ fontFamily: FONT_MONO, fontSize: 15, color: "#CBD5E1" }}>{rightSub}</div>
          </div>
        </div>
      </div>

      {/* Divider + Day Pill */}
      <div
        style={{
          position: "absolute",
          left: 958,
          top: 0,
          bottom: 0,
          width: 4,
          background: "#FCD34D",
          boxShadow: "0 0 24px rgba(252,211,77,0.7)",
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
        }}
      >
        DAY {String(displayDay).padStart(2, "0")} / 25
      </div>

      {/* Floating Quote Bubble */}
      {qShow && quote && (
        <div
          style={{
            position: "absolute",
            left: quote.side === "left" ? 38 : 1010,
            right: quote.side === "left" ? 1010 : 38,
            bottom: 164,
            background: "rgba(9, 15, 28, 0.94)",
            border: `2px solid ${quote.side === "left" ? leftColor : rightColor}`,
            borderRadius: 18,
            padding: "18px 22px",
            transform: `translateY(${interpolate(qPop, [0, 1], [22, 0])}px)`,
            boxShadow: "0 16px 42px rgba(0,0,0,0.75)",
          }}
        >
          <div
            style={{
              fontFamily: FONT_MONO,
              fontSize: 14,
              fontWeight: 900,
              color: quote.side === "left" ? leftColor : rightColor,
            }}
          >
            🔊 {quote.tag}
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, color: "#FFFFFF", marginTop: 6, lineHeight: 1.28 }}>
            “{quote.text}”
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

/** Beat 2: The Committee Trap & Elena's Day 13 Snap in GPT-6.3 Astra (Seed 42) */
const BureaucracyCrime63: React.FC<{ beat: Ep3Beat }> = ({ beat }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const elenaStart = Math.max(90, (beat.extraClips[0]?.offsetFrame ?? Math.floor(beat.durationInFrames * 0.55)) - 35);
  const isElena = frame >= elenaStart;
  const activeDay = isElena ? 13 : 10;
  const activeMoment = isElena ? DATA.moments.elena_snap : DATA.moments.aria_committee;

  const prev = DATA.featuredWorlds.astra63_s42.days[activeDay - 2];
  const snap = DATA.featuredWorlds.astra63_s42.days[activeDay - 1];
  const town = useMemo(() => daySnapshotToTown(prev, snap, 0.5), [prev, snap]);

  const ag = snap.agents.find((a) => a.name.toLowerCase() === activeMoment.agent.toLowerCase());
  const fx = ag ? ag.x : activeMoment.position[0];
  const fz = ag ? ag.z : activeMoment.position[1];
  const gy = Math.max(0.2, valleyHeight(fx, fz));

  const angle = interpolate(frame, [0, beat.durationInFrames], [0.8, 1.5]);
  const camPos: [number, number, number] = [fx + Math.sin(angle) * 20, gy + 13, fz + Math.cos(angle) * 20];

  const stampPop = spring({
    frame: isElena ? frame - elenaStart : frame,
    fps,
    config: { damping: 12, stiffness: 250 },
  });

  return (
    <AbsoluteFill style={{ background: "#09050a", fontFamily: FONT_SANS }}>
      <ThreeCanvas width={1920} height={1080} shadows="percentage" gl={GL_MOODY}>
        <CameraRig position={camPos} target={[fx, gy + 1.4, fz]} fov={43} />
        <GenesisValley3D
          frame={frame}
          timeOfDay="twilight"
          seed={2026}
          shadowTarget={[fx, 0, fz]}
          shadowSpan={58}
          town={town}
          currentDay={activeDay}
          dayProgress={0.5}
        />
        <group position={[fx, gy + 0.25, fz]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.4, 2.0, 36]} />
            <meshBasicMaterial color={isElena ? "#EF4444" : "#F59E0B"} transparent opacity={0.85} side={THREE.DoubleSide} />
          </mesh>
        </group>
      </ThreeCanvas>

      <AbsoluteFill
        style={{
          background: isElena
            ? "radial-gradient(circle at 50% 45%, transparent 30%, rgba(153,27,27,0.34) 85%, rgba(9,4,8,0.88) 100%)"
            : "radial-gradient(circle at 50% 45%, transparent 30%, rgba(120,53,15,0.28) 85%, rgba(9,6,8,0.84) 100%)",
          pointerEvents: "none",
        }}
      />

      <div style={{ position: "absolute", top: 34, left: 54, right: 54, display: "flex", justifyContent: "space-between" }}>
        <div
          style={{
            background: "rgba(24, 8, 12, 0.90)",
            border: `2px solid ${isElena ? "#EF4444" : "#F59E0B"}`,
            borderRadius: 14,
            padding: "10px 20px",
            fontFamily: FONT_MONO,
            fontSize: 18,
            fontWeight: 900,
            color: isElena ? "#FECACA" : "#FDE68A",
          }}
        >
          GPT-6.3 ASTRA (SEED 42) · DAY {activeDay} · {snap.alive_count}/16 ALIVE
        </div>
        <div
          style={{
            background: "rgba(185, 28, 28, 0.9)",
            border: "1.5px solid #FCA5A5",
            borderRadius: 12,
            padding: "10px 18px",
            fontFamily: FONT_MONO,
            fontSize: 16,
            fontWeight: 900,
            color: "#FFFFFF",
          }}
        >
          {isElena ? "⚠ BROKE GPT-6 ZERO-VIOLENCE STREAK" : "2 LAWS PASSED · NIKO STARVED WAITING"}
        </div>
      </div>

      {/* Speech Bubble */}
      <div style={{ position: "absolute", left: 64, bottom: 172, maxWidth: 800 }}>
        <div
          style={{
            display: "inline-block",
            marginBottom: 14,
            fontFamily: FONT_MONO,
            fontSize: 24,
            fontWeight: 900,
            color: "#FFFFFF",
            background: isElena ? "#DC2626" : "#D97706",
            border: "2px solid #FEF3C7",
            borderRadius: 12,
            padding: "8px 20px",
            transform: `scale(${interpolate(stampPop, [0, 1], [1.4, 1])}) rotate(-1deg)`,
          }}
        >
          {isElena ? `🚨 ${activeMoment.stamp}` : `📜 ${activeMoment.stamp}`}
        </div>
        <div
          style={{
            background: "rgba(11, 15, 28, 0.94)",
            border: `2px solid ${isElena ? "#F87171" : "#FBBF24"}`,
            borderRadius: 20,
            padding: "22px 26px",
            boxShadow: "0 18px 46px rgba(0,0,0,0.78)",
          }}
        >
          <div style={{ fontFamily: FONT_MONO, fontSize: 15, fontWeight: 900, color: isElena ? "#FCA5A5" : "#FCD34D" }}>
            🔊 {activeMoment.agent.toUpperCase()} · {activeMoment.label}
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#FFFFFF", marginTop: 8, lineHeight: 1.28 }}>
            “{activeMoment.quote}”
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Ep3BeatRenderer: React.FC<{ beat: Ep3Beat }> = ({ beat }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const voElapsedSec = (frame - beat.voDelayFrames) / fps;

  const renderVisual = () => {
    switch (beat.kind) {
      case "hook_63":
        return <Hook63Scene beat={beat} />;
      case "split_62_vs_63":
        return (
          <GenericSplit3D
            leftWorld={DATA.featuredWorlds.astra62}
            rightWorld={DATA.featuredWorlds.astra63_s42}
            leftBadge="OLD FLAGSHIP · $4.42"
            leftName="gpt-6.2-astra"
            leftSub="SEED 42 · CIQ 71.9 · 0 CONFLICTS"
            leftColor="#38BDF8"
            leftTime="golden_hour"
            rightBadge="NEW DAY 0 · $3.77"
            rightName="gpt-6.3-astra"
            rightSub="SEED 42 · CIQ 61.1 · 75% EXTINCTION"
            rightColor="#F87171"
            rightTime="twilight"
            durationInFrames={beat.durationInFrames}
          />
        );
      case "bureaucracy_crime_63":
        return <BureaucracyCrime63 beat={beat} />;
      case "seed43_flip":
        return (
          <GenericSplit3D
            leftWorld={DATA.featuredWorlds.astra63_s42}
            rightWorld={DATA.featuredWorlds.astra63_s43}
            leftBadge="SEED 42 · 2 LAWS PASSED"
            leftName="Committee Collapse"
            leftSub="4/16 ALIVE · GOV 100 · $3.77"
            leftColor="#F87171"
            leftTime="twilight"
            rightBadge="SEED 43 · 0 LAWS PASSED"
            rightName="Direct Trade Survival"
            rightSub="12/16 ALIVE · GOV 20 · $4.39"
            rightColor="#34D399"
            rightTime="midday"
            quote={{
              side: "right",
              tag: "KIRA (GPT-6.3 ASTRA · SEED 43)",
              text: DATA.moments.kira_market.quote,
              startFrame: Math.max(60, (beat.extraClips[0]?.offsetFrame ?? Math.floor(beat.durationInFrames * 0.55)) - 30),
            }}
            durationInFrames={beat.durationInFrames}
          />
        );
      case "race_9_models": {
        const dayFloat = interpolate(frame, [0, beat.durationInFrames - 18], [9, 25], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.inOut(Easing.cubic),
        });
        return (
          <SurvivalRaceCanvas
            models={DATA.raceModels}
            dayFloat={dayFloat}
            title="9 OPENAI MODELS · LIVE DROUGHT & STORM RACE"
            subtitle="Brand-new GPT-6.3 Astra ($4.08) vs 8 older models on identical scarcity rules"
            highlightModel="gpt-6.3-astra"
            showFinalPodiumBadge
          />
        );
      }
      case "pareto_9_models":
        return (
          <AnimatedParetoScene
            rows={DATA.leaderboard}
            durationInFrames={beat.durationInFrames}
            layout="landscape"
          />
        );
      case "spend_log_outro":
        return (
          <LiveSpendTerminalScene
            logLines={DATA.terminalLogLines}
            leaderboard={DATA.leaderboard}
            totalSpendUsd={DATA.totalSuiteSpendUsd}
            totalRuns={DATA.totalRuns}
            durationInFrames={beat.durationInFrames}
          />
        );
      default:
        return null;
    }
  };

  const accent =
    beat.kind === "bureaucracy_crime_63" || beat.kind === "hook_63"
      ? "#F87171"
      : beat.kind === "pareto_9_models" || beat.kind === "spend_log_outro"
      ? "#FCD34D"
      : "#34D399";

  return (
    <AbsoluteFill>
      {renderVisual()}
      <Sequence from={beat.voDelayFrames}>
        <Audio src={staticFile(beat.audioFile)} volume={1.0} />
      </Sequence>
      {beat.extraClips.map((c, i) => (
        <Sequence key={`clip-${i}`} from={c.offsetFrame}>
          <Audio src={staticFile(c.audioFile)} volume={0.96} />
        </Sequence>
      ))}
      {beat.sfxCues.map((s, i) => (
        <Sequence key={`sfx-${i}`} from={Math.max(0, s.offsetFrame)}>
          <Audio src={staticFile(s.file)} volume={s.volume} />
        </Sequence>
      ))}
      <KineticCaptions pages={beat.captionPages} voElapsedSec={voElapsedSec} layout="landscape" accentColor={accent} />
    </AbsoluteFill>
  );
};

export const Ep3Astra63: React.FC = () => {
  const { durationInFrames } = useVideoConfig();
  const tFrames = SB.transitionFrames || 10;

  return (
    <AbsoluteFill style={{ background: "#050811" }}>
      <Audio
        src={staticFile(SB.scoreFile)}
        loop
        volume={(f) => {
          const fi = interpolate(f, [0, 30], [0.02, 0.14], { extrapolateRight: "clamp" });
          const fo = interpolate(f, [Math.max(0, durationInFrames - 40), durationInFrames], [0.14, 0], {
            extrapolateLeft: "clamp",
          });
          return Math.min(fi, fo);
        }}
      />
      <TransitionSeries>
        {SB.beats.map((beat, idx) => (
          <React.Fragment key={beat.id}>
            <TransitionSeries.Sequence durationInFrames={beat.durationInFrames}>
              <Ep3BeatRenderer beat={beat} />
            </TransitionSeries.Sequence>
            {idx < SB.beats.length - 1 && idx % 2 === 0 && (
              <TransitionSeries.Transition
                presentation={slide({ direction: "from-right" })}
                timing={linearTiming({ durationInFrames: tFrames })}
              />
            )}
            {idx < SB.beats.length - 1 && idx % 4 === 1 && (
              <TransitionSeries.Transition
                presentation={wipe({ direction: "from-left" })}
                timing={linearTiming({ durationInFrames: tFrames })}
              />
            )}
            {idx < SB.beats.length - 1 && idx % 4 === 3 && (
              <TransitionSeries.Transition
                presentation={fade()}
                timing={linearTiming({ durationInFrames: tFrames })}
              />
            )}
          </React.Fragment>
        ))}
      </TransitionSeries>
    </AbsoluteFill>
  );
};
