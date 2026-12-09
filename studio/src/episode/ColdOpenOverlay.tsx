import React from "react";
import { interpolate, spring, useVideoConfig } from "remotion";

interface ColdOpenOverlayProps {
  localFrame: number;
  durationInFrames: number;
  headline: string;
}

/**
 * High-retention Fern / Veritasium Cold-Open kinetic title slam (Beat 0):
 * Synchronized to the 4-cut flash montage (Day 45 twilight -> Crisis -> Mind Dive -> Day 0 empty world).
 */
export const ColdOpenOverlay: React.FC<ColdOpenOverlayProps> = ({
  localFrame,
  durationInFrames,
  headline,
}) => {
  const { fps } = useVideoConfig();

  // Brief white/cyan flash pulse at each hard cut (frames 54, 102, 148)
  const flashAt = (cutFrame: number) =>
    interpolate(Math.abs(localFrame - cutFrame), [0, 4], [0.42, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  const cutFlash = Math.max(flashAt(54), flashAt(102), flashAt(148));

  let kicker = "FREE-WILL AI EXPERIMENT";
  let title = "20 AI AGENTS.";
  let accent = "#FFFFFF";
  let sub = "ZERO LAWS. ZERO JOBS.";
  let phaseStart = 0;

  if (localFrame >= 148) {
    kicker = "SIMULATING MINDS · EPISODE 1";
    title = headline.toUpperCase();
    accent = "#38BDF8";
    sub = "EVERY PRIVATE THOUGHT RECORDED.";
    phaseStart = 148;
  } else if (localFrame >= 102) {
    kicker = "TWO DEADLY SHOCKS";
    title = "DROUGHT. THEN FREEZE.";
    accent = "#FB7185";
    sub = "UNSHELTERED AGENTS BURN DOUBLE FOOD.";
    phaseStart = 102;
  } else if (localFrame >= 54) {
    kicker = "EXTREME SCARCITY";
    title = "ONLY 4 FARMS CAN EXIST.";
    accent = "#FBBF24";
    sub = "20 MINDS. ONE FINITE CONTINENT.";
    phaseStart = 54;
  }

  const slam = spring({
    frame: Math.max(0, localFrame - phaseStart),
    fps,
    config: { damping: 14, stiffness: 190 },
  });
  const fadeOut = interpolate(
    localFrame,
    [durationInFrames - 14, durationInFrames],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
      }}
    >
      {/* Subtle dark center readability band */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse at center, rgba(6,10,20,0.62) 0%, rgba(6,10,20,0.22) 55%, rgba(6,10,20,0.72) 100%)",
          opacity: fadeOut,
        }}
      />

      {/* Centered Kinetic Slam Title */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          paddingBottom: 60,
          opacity: slam * fadeOut,
          transform: `scale(${0.86 + 0.14 * slam})`,
        }}
      >
        <div
          style={{
            background: "rgba(8, 12, 24, 0.84)",
            border: `1px solid ${accent}88`,
            borderRadius: 999,
            padding: "8px 24px",
            fontSize: 18,
            fontWeight: 900,
            letterSpacing: "0.24em",
            color: accent,
            marginBottom: 18,
          }}
        >
          {kicker}
        </div>
        <div
          style={{
            fontSize: 88,
            fontWeight: 900,
            letterSpacing: "-0.02em",
            color: "#FFFFFF",
            textAlign: "center",
            lineHeight: 1.02,
            maxWidth: 1400,
            textShadow: "0 12px 42px rgba(0, 0, 0, 0.92)",
          }}
        >
          {title}
        </div>
        <div
          style={{
            fontSize: 28,
            fontWeight: 800,
            letterSpacing: "0.14em",
            color: "#CBD5E1",
            marginTop: 14,
            textShadow: "0 4px 18px rgba(0, 0, 0, 0.95)",
          }}
        >
          {sub}
        </div>
      </div>

      {/* Crisp Cut Flash */}
      {cutFlash > 0.01 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "#E0F2FE",
            opacity: cutFlash,
          }}
        />
      )}
    </div>
  );
};
