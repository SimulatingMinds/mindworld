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
import { daySnapshotToTown } from "../episode/adapter";
import { KineticCaptions } from "../bench/KineticCaptions";
import { SurvivalRaceCanvas } from "../bench/SurvivalRaceCanvas";
import { SplitWorldDuel3D } from "../bench/SplitWorldDuel3D";
import { CrimeScene3D } from "../bench/CrimeScene3D";
import { AnimatedParetoScene } from "../bench/AnimatedParetoScene";
import { LiveSpendTerminalScene } from "../bench/LiveSpendTerminalScene";
import {
  BenchStoryboardBeat,
  BenchStoryboardData,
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

export function getBenchEpisodeDurationFrames(): number {
  return STORYBOARD.totalFrames;
}

/** Beat 0: Explosive Cold-Open Paradox Hook ($0.04 vs $4.42 slam over fast-moving 3D world + mini survival preview) */
const HookSlamScene: React.FC<{ beat: BenchStoryboardBeat }> = ({ beat }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Switch from bright 3D Terra town -> animated "$0.04 vs $4.42" shock slam -> fast live race flash!
  const dIdx = Math.min(24, Math.floor(frame / 10));
  const prevSnap = DATA.featuredWorlds.terra.days[Math.max(0, dIdx - 1)];
  const snap = DATA.featuredWorlds.terra.days[dIdx];
  const town = useMemo(() => daySnapshotToTown(prevSnap, snap, 0.5), [prevSnap, snap]);

  const slamLeft = spring({ frame: Math.max(0, frame - 2), fps, config: { damping: 12, stiffness: 260 } });
  const slamRight = spring({ frame: Math.max(0, frame - 10), fps, config: { damping: 12, stiffness: 260 } });
  const winnerPop = spring({ frame: Math.max(0, frame - 28), fps, config: { damping: 11, stiffness: 240 } });

  const angle = interpolate(frame, [0, beat.durationInFrames], [-0.4, 0.45]);
  const camPos: [number, number, number] = [4 + Math.sin(angle) * 44, 28, 6 + Math.cos(angle) * 44];

  // After 62% of the hook, cut fast to a teaser flash of the 8-model race hitting Drought!
  if (frame >= Math.floor(beat.durationInFrames * 0.64)) {
    const fLocal = frame - Math.floor(beat.durationInFrames * 0.64);
    const raceDay = interpolate(
      fLocal,
      [0, Math.floor(beat.durationInFrames * 0.36)],
      [10, 25],
      { extrapolateRight: "clamp" }
    );
    return (
      <SurvivalRaceCanvas
        models={DATA.raceModels}
        dayFloat={raceDay}
        title="8 AI MODELS · SAME STARVING WORLD"
        subtitle="Watch who survives the Great Drought & Freezing Storm"
      />
    );
  }

  return (
    <AbsoluteFill style={{ background: "#050811", fontFamily: FONT_SANS }}>
      <ThreeCanvas width={1920} height={1080} shadows="percentage" gl={GL_BRIGHT}>
        <CameraRig position={camPos} target={[4, 1.5, 6]} fov={42} />
        <GenesisValley3D
          frame={frame}
          timeOfDay="golden_hour"
          seed={2026}
          shadowTarget={[4, 0, 6]}
          shadowSpan={72}
          town={town}
          currentDay={snap.day}
          dayProgress={0.5}
        />
      </ThreeCanvas>

      {/* Rich cinema contrast gradient */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(circle at 50% 44%, rgba(5, 8, 17, 0.45) 0%, rgba(5, 8, 17, 0.84) 100%)",
        }}
      />

      {/* Top channel tag */}
      <div
        style={{
          position: "absolute",
          top: 40,
          left: "50%",
          transform: "translateX(-50%)",
          fontFamily: FONT_MONO,
          fontSize: 16,
          fontWeight: 900,
          letterSpacing: "0.14em",
          color: "#FCD34D",
          background: "rgba(5, 8, 17, 0.82)",
          border: "1.5px solid rgba(252, 211, 77, 0.55)",
          borderRadius: 999,
          padding: "7px 22px",
        }}
      >
        MINDWORLD-BENCH v1.0 · 8 OPENAI MODELS · 14 CONTROLLED RUNS
      </div>

      {/* Giant Split Paradox Cards: $4.42 Flagship vs $0.04 Routine */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 28,
          paddingBottom: 60,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 44 }}>
          {/* Expensive Flagship */}
          <div
            style={{
              background: "rgba(28, 8, 14, 0.90)",
              border: "2.5px solid rgba(248, 113, 113, 0.78)",
              borderRadius: 24,
              padding: "30px 48px",
              textAlign: "center",
              minWidth: 440,
              transform: `scale(${interpolate(slamLeft, [0, 1], [1.4, 1])}) translateX(${interpolate(slamLeft, [0, 1], [-120, 0])}px)`,
              boxShadow: "0 20px 60px rgba(220, 38, 38, 0.35)",
            }}
          >
            <div style={{ fontFamily: FONT_MONO, fontSize: 18, fontWeight: 800, color: "#FCA5A5" }}>
              FLAGSHIP · gpt-6.2-astra
            </div>
            <div
              style={{
                fontFamily: FONT_MONO,
                fontSize: 96,
                fontWeight: 900,
                color: "#F87171",
                lineHeight: 1.02,
                marginTop: 6,
              }}
            >
              $4.42
            </div>
            <div style={{ fontFamily: FONT_MONO, fontSize: 22, fontWeight: 800, color: "#E2E8F0", marginTop: 8 }}>
              8 / 16 ALIVE · 71.9 CIQ
            </div>
          </div>

          <div
            style={{
              fontFamily: FONT_MONO,
              fontSize: 44,
              fontWeight: 900,
              color: "#FCD34D",
              textShadow: "0 0 28px rgba(252,211,77,0.7)",
            }}
          >
            VS
          </div>

          {/* 4-cent AI */}
          <div
            style={{
              background: "rgba(5, 28, 22, 0.92)",
              border: "2.5px solid rgba(52, 211, 153, 0.85)",
              borderRadius: 24,
              padding: "30px 48px",
              textAlign: "center",
              minWidth: 440,
              transform: `scale(${interpolate(slamRight, [0, 1], [1.4, 1])}) translateX(${interpolate(slamRight, [0, 1], [120, 0])}px)`,
              boxShadow: "0 20px 60px rgba(16, 185, 129, 0.38)",
            }}
          >
            <div style={{ fontFamily: FONT_MONO, fontSize: 18, fontWeight: 800, color: "#6EE7B7" }}>
              ROUTINE · gpt-6-luna
            </div>
            <div
              style={{
                fontFamily: FONT_MONO,
                fontSize: 96,
                fontWeight: 900,
                color: "#34D399",
                lineHeight: 1.02,
                marginTop: 6,
              }}
            >
              $0.04
            </div>
            <div style={{ fontFamily: FONT_MONO, fontSize: 22, fontWeight: 800, color: "#FFFFFF", marginTop: 8 }}>
              BEAT IT · 77.8 CIQ (110× CHEAPER)
            </div>
          </div>
        </div>

        {/* Bottom shock banner */}
        <div
          style={{
            fontFamily: FONT_SANS,
            fontSize: 54,
            fontWeight: 900,
            letterSpacing: "-0.02em",
            color: "#FFFFFF",
            background: "rgba(5, 8, 17, 0.85)",
            border: "2px solid #FCD34D",
            borderRadius: 16,
            padding: "12px 34px",
            transform: `scale(${interpolate(winnerPop, [0, 1], [0.7, 1])})`,
            opacity: Math.min(1, winnerPop * 1.4),
          }}
        >
          THE CHEAPEST AIs <span style={{ color: "#34D399" }}>CRUSHED</span> THE GIANTS.
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Beat 1: Bright Midday 3D Continent Flyover with Kinetic Pop-In Rule Badges (NOT a static PowerPoint box!) */
const Arena3DScene: React.FC<{ beat: BenchStoryboardBeat }> = ({ beat }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const dayIdx = Math.min(8, Math.floor(interpolate(frame, [0, beat.durationInFrames], [0, 8])));
  const prevSnap = DATA.featuredWorlds.terra.days[Math.max(0, dayIdx - 1)];
  const snap = DATA.featuredWorlds.terra.days[dayIdx];
  const town = useMemo(() => daySnapshotToTown(prevSnap, snap, 0.5), [prevSnap, snap]);

  // Fast sweeping drone shot across the 6-biome continent
  const t = frame / Math.max(1, beat.durationInFrames);
  const camX = interpolate(t, [0, 0.5, 1], [-48, 12, 54]);
  const camY = interpolate(t, [0, 0.5, 1], [46, 26, 36]);
  const camZ = interpolate(t, [0, 0.5, 1], [54, 42, 18]);

  const rules = [
    { start: 12, label: "16 AGENTS", sub: "100% Standalone Per Model", color: "#38BDF8" },
    { start: 65, label: "25 DAYS", sub: "6-Biome 240×240 3D World", color: "#34D399" },
    { start: 125, label: "0 ROLES · 0 LAWS", sub: "Pure Free-Will JSON Decisions", color: "#A78BFA" },
    { start: 190, label: "ONLY 3 FARMS", sub: "Hard Ecological Scarcity Cap", color: "#FBBF24" },
    { start: 265, label: "DAY 10 DROUGHT", sub: "5 Days · Farm Yields Drop to 0", color: "#F97316" },
    { start: 340, label: "DAY 19 STORM", sub: "5 Days · 2× Unsheltered Hunger", color: "#60A5FA" },
  ];

  return (
    <AbsoluteFill style={{ background: "#050811", fontFamily: FONT_SANS }}>
      <ThreeCanvas width={1920} height={1080} shadows="percentage" gl={GL_BRIGHT}>
        <CameraRig position={[camX, camY, camZ]} target={[4, 2, 6]} fov={46} />
        <GenesisValley3D
          frame={frame}
          timeOfDay="midday"
          seed={2026}
          shadowTarget={[4, 0, 6]}
          shadowSpan={82}
          town={town}
          currentDay={snap.day}
          dayProgress={0.5}
        />
      </ThreeCanvas>

      {/* Light edge gradient so 3D continent stays vibrant and luminous! */}
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(5, 8, 17, 0.62) 0%, rgba(5,8,17,0.0) 24%, rgba(5,8,17,0.0) 64%, rgba(5,8,17,0.72) 100%)",
          pointerEvents: "none",
        }}
      />

      {/* Top Left Title */}
      <div style={{ position: "absolute", top: 34, left: 54 }}>
        <span
          style={{
            fontFamily: FONT_MONO,
            fontSize: 15,
            fontWeight: 900,
            color: "#34D399",
            background: "rgba(5, 8, 17, 0.82)",
            border: "1.5px solid rgba(52, 211, 153, 0.5)",
            borderRadius: 999,
            padding: "6px 16px",
            letterSpacing: "0.1em",
          }}
        >
          {beat.chapterLabel}
        </span>
        <div
          style={{
            fontSize: 44,
            fontWeight: 900,
            color: "#FFFFFF",
            marginTop: 8,
            textShadow: "0 4px 20px rgba(0,0,0,0.92)",
          }}
        >
          {beat.headline}
        </div>
      </div>

      {/* Pop-in Rule Chips anchored cleanly along bottom-above-captions */}
      <div
        style={{
          position: "absolute",
          left: 54,
          right: 54,
          bottom: 162,
          display: "grid",
          gridTemplateColumns: "repeat(6, 1fr)",
          gap: 14,
        }}
      >
        {rules.map((r) => {
          const visible = frame >= r.start;
          const p = visible
            ? spring({
                frame: frame - r.start,
                fps,
                config: { damping: 13, stiffness: 250 },
              })
            : 0;
          return (
            <div
              key={r.label}
              style={{
                opacity: p,
                transform: `translateY(${interpolate(p, [0, 1], [32, 0])}px) scale(${interpolate(p, [0, 1], [0.88, 1])})`,
                background: "rgba(7, 12, 24, 0.88)",
                border: `2px solid ${r.color}`,
                borderRadius: 14,
                padding: "14px 16px",
                boxShadow: "0 12px 30px rgba(0,0,0,0.6)",
              }}
            >
              <div
                style={{
                  fontFamily: FONT_MONO,
                  fontSize: 20,
                  fontWeight: 900,
                  color: r.color,
                }}
              >
                {r.label}
              </div>
              <div style={{ fontSize: 14, color: "#E2E8F0", marginTop: 4, fontWeight: 600 }}>
                {r.sub}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/** Beat 8: Crisp Verdict + Open-Source GitHub + Suite B Teaser CTA */
const VerdictCtaScene: React.FC<{ beat: BenchStoryboardBeat }> = ({ beat }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const prevSnap = DATA.featuredWorlds.terra.days[23];
  const snap = DATA.featuredWorlds.terra.days[24];
  const town = useMemo(() => daySnapshotToTown(prevSnap, snap, 0.8), [prevSnap, snap]);
  const angle = interpolate(frame, [0, beat.durationInFrames], [-0.25, 0.35]);
  const camPos: [number, number, number] = [4 + Math.sin(angle) * 48, 30, 6 + Math.cos(angle) * 48];

  const cardPop = spring({ frame: Math.max(0, frame - 8), fps, config: { damping: 14, stiffness: 200 } });
  const nextModels = ["Claude", "Gemini", "DeepSeek", "Llama"];

  return (
    <AbsoluteFill style={{ background: "#050811", fontFamily: FONT_SANS }}>
      <ThreeCanvas width={1920} height={1080} shadows="percentage" gl={GL_BRIGHT}>
        <CameraRig position={camPos} target={[4, 1.5, 6]} fov={44} />
        <GenesisValley3D
          frame={frame}
          timeOfDay="golden_hour"
          seed={2026}
          shadowTarget={[4, 0, 6]}
          shadowSpan={72}
          town={town}
          currentDay={25}
          dayProgress={0.5}
        />
      </ThreeCanvas>

      <AbsoluteFill
        style={{
          background:
            "radial-gradient(circle at 50% 42%, rgba(5,8,17,0.65) 0%, rgba(5,8,17,0.92) 100%)",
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
          paddingBottom: 90,
          transform: `scale(${interpolate(cardPop, [0, 1], [0.92, 1])})`,
          opacity: Math.min(1, cardPop * 1.4),
        }}
      >
        <span
          style={{
            fontFamily: FONT_MONO,
            fontSize: 16,
            fontWeight: 900,
            color: "#34D399",
            background: "rgba(16, 185, 129, 0.16)",
            border: "1.5px solid rgba(52, 211, 153, 0.55)",
            borderRadius: 999,
            padding: "7px 20px",
            letterSpacing: "0.1em",
          }}
        >
          THE TAKEAWAY · MINDWORLD-BENCH v1.0
        </span>

        <div
          style={{
            fontSize: 64,
            fontWeight: 900,
            letterSpacing: "-0.025em",
            textAlign: "center",
            maxWidth: 1320,
            lineHeight: 1.08,
          }}
        >
          In Multi-Agent Societies, <span style={{ color: "#34D399" }}>Coordination</span> Beats{" "}
          <span style={{ color: "#F87171" }}>Raw Spend</span>.
        </div>

        <div
          style={{
            fontFamily: FONT_MONO,
            fontSize: 24,
            fontWeight: 800,
            color: "#FCD34D",
            background: "rgba(11, 18, 34, 0.9)",
            border: "1.5px solid rgba(252, 211, 77, 0.5)",
            borderRadius: 14,
            padding: "14px 28px",
          }}
        >
          OPEN-SOURCE CODE, TRACES &amp; SPEND LOG → github.com/SimulatingMinds/mindworld
        </div>

        {/* Suite B next models row */}
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 6 }}>
          <span style={{ fontFamily: FONT_MONO, fontSize: 18, color: "#94A3B8", fontWeight: 700 }}>
            WHO SHOULD WE TEST IN SUITE B?
          </span>
          {nextModels.map((nm, i) => {
            const p = spring({
              frame: Math.max(0, frame - 28 - i * 8),
              fps,
              config: { damping: 12, stiffness: 260 },
            });
            return (
              <span
                key={nm}
                style={{
                  fontFamily: FONT_MONO,
                  fontSize: 20,
                  fontWeight: 900,
                  color: "#FFFFFF",
                  background: "rgba(56, 189, 248, 0.2)",
                  border: "1.5px solid rgba(56, 189, 248, 0.65)",
                  borderRadius: 10,
                  padding: "8px 18px",
                  transform: `scale(${p})`,
                }}
              >
                {nm}?
              </span>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Renders a single beat with its bespoke animated visual engine, VO, acted clips, SFX, and Whisper captions. */
const BenchBeatRenderer: React.FC<{ beat: BenchStoryboardBeat }> = ({ beat }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const voElapsedSec = (frame - beat.voDelayFrames) / fps;

  const renderVisual = () => {
    switch (beat.kind) {
      case "hook_slam":
        return <HookSlamScene beat={beat} />;
      case "arena_3d":
        return <Arena3DScene beat={beat} />;
      case "survival_race": {
        const dayFloat = interpolate(frame, [0, beat.durationInFrames - 12], [1, 9.8], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.inOut(Easing.quad),
        });
        return (
          <SurvivalRaceCanvas
            models={DATA.raceModels}
            dayFloat={dayFloat}
            title="DAYS 1–9 · BUILDERS VS. LAWMAKERS"
            subtitle="Frontier models sprint on buildings (16–17 structs) · Cheap models pass food-sharing laws"
          />
        );
      }
      case "survival_race_crisis": {
        const dayFloat = interpolate(frame, [0, beat.durationInFrames - 18], [10, 25], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.inOut(Easing.cubic),
        });
        return (
          <SurvivalRaceCanvas
            models={DATA.raceModels}
            dayFloat={dayFloat}
            title="DAYS 10–25 · GREAT DROUGHT & FREEZING STORM"
            subtitle="Watch 16 citizens per model fight starvation in real time"
            showFinalPodiumBadge
          />
        );
      }
      case "split_3d":
        return (
          <SplitWorldDuel3D
            terraWorld={DATA.featuredWorlds.terra}
            astraWorld={DATA.featuredWorlds.astra}
            mayaQuote={DATA.crimeMoments.maya_terra}
            liamQuote={DATA.crimeMoments.liam_astra}
            durationInFrames={beat.durationInFrames}
            liamClipStartFrame={beat.extraClips[0]?.offsetFrame}
          />
        );
      case "crime_3d":
        return (
          <CrimeScene3D
            gpt41World={DATA.featuredWorlds.gpt41}
            daxD5={DATA.crimeMoments.dax_d5}
            daxD7={DATA.crimeMoments.dax_d7}
            sorenD10={DATA.crimeMoments.soren_d10}
            durationInFrames={beat.durationInFrames}
            daxClipFrame={beat.extraClips[0]?.offsetFrame}
            sorenClipFrame={beat.extraClips[1]?.offsetFrame}
          />
        );
      case "pareto_reveal":
        return (
          <AnimatedParetoScene
            rows={DATA.leaderboard}
            durationInFrames={beat.durationInFrames}
            layout="landscape"
          />
        );
      case "spend_terminal":
        return (
          <LiveSpendTerminalScene
            logLines={DATA.terminalLogLines}
            leaderboard={DATA.leaderboard}
            totalSpendUsd={DATA.totalSuiteSpendUsd}
            totalRuns={DATA.totalRuns}
            durationInFrames={beat.durationInFrames}
          />
        );
      case "verdict_cta":
        return <VerdictCtaScene beat={beat} />;
      default:
        return null;
    }
  };

  const captionAccent =
    beat.kind === "crime_3d"
      ? "#F87171"
      : beat.kind === "pareto_reveal" || beat.kind === "hook_slam"
      ? "#FCD34D"
      : "#34D399";

  return (
    <AbsoluteFill>
      {renderVisual()}

      {/* Primary Narrator VO (cedar) */}
      <Sequence from={beat.voDelayFrames}>
        <Audio src={staticFile(beat.audioFile)} volume={1.0} />
      </Sequence>

      {/* Acted Character Inner-Monologue Clips (ash) */}
      {beat.extraClips.map((clip, i) => (
        <Sequence key={`clip-${i}`} from={clip.offsetFrame}>
          <Audio src={staticFile(clip.audioFile)} volume={0.96} />
        </Sequence>
      ))}

      {/* Synchronized Micro-SFX */}
      {beat.sfxCues.map((sfx, i) => (
        <Sequence key={`sfx-${i}`} from={Math.max(0, sfx.offsetFrame)}>
          <Audio src={staticFile(sfx.file)} volume={sfx.volume} />
        </Sequence>
      ))}

      {/* Whisper Word-by-Word Kinetic Captions */}
      <KineticCaptions
        pages={beat.captionPages}
        voElapsedSec={voElapsedSec}
        layout="landscape"
        accentColor={captionAccent}
      />
    </AbsoluteFill>
  );
};

export const BenchEpisode: React.FC = () => {
  const { durationInFrames } = useVideoConfig();
  const tFrames = STORYBOARD.transitionFrames || 10;

  return (
    <AbsoluteFill style={{ background: "#050811" }}>
      {/* Subtle ducked modern Primer/Veritasium synth bed looped cleanly across entire episode */}
      <Audio
        src={staticFile(STORYBOARD.scoreFile)}
        loop
        volume={(f) => {
          const fadeIn = interpolate(f, [0, 30], [0.02, 0.14], { extrapolateRight: "clamp" });
          const fadeOut = interpolate(
            f,
            [Math.max(0, durationInFrames - 45), durationInFrames],
            [0.14, 0.0],
            { extrapolateLeft: "clamp" }
          );
          return Math.min(fadeIn, fadeOut);
        }}
      />

      <TransitionSeries>
        {STORYBOARD.beats.map((beat, idx) => (
          <React.Fragment key={beat.id}>
            <TransitionSeries.Sequence durationInFrames={beat.durationInFrames}>
              <BenchBeatRenderer beat={beat} />
            </TransitionSeries.Sequence>
            {idx < STORYBOARD.beats.length - 1 && idx % 3 === 0 && (
              <TransitionSeries.Transition
                presentation={slide({ direction: "from-right" })}
                timing={linearTiming({ durationInFrames: tFrames })}
              />
            )}
            {idx < STORYBOARD.beats.length - 1 && idx % 3 === 1 && (
              <TransitionSeries.Transition
                presentation={wipe({ direction: "from-left" })}
                timing={linearTiming({ durationInFrames: tFrames })}
              />
            )}
            {idx < STORYBOARD.beats.length - 1 && idx % 3 === 2 && (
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
