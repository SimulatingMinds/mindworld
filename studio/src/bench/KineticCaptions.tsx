import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { FONT_SANS, KineticCaptionPage } from "./benchTypes";

interface KineticCaptionsProps {
  pages: KineticCaptionPage[];
  voElapsedSec: number;
  layout?: "landscape" | "vertical";
  accentColor?: string;
  bottomOffset?: number;
}

const EMPHASIS_REGEX =
  /(\$[0-9.,]+|four|cents|4\.42|0\.04|0\.33|14\.03|zero|23|violent|violence|heist|stole|stealing|died|dead|starv\w+|drought|storm|pareto|won|crushed|beat|terra|astra|luna|4\.1)/i;

/**
 * Viral word-by-word kinetic subtitles powered by real Whisper word timestamps.
 * Active word pops + glows cleanly with crisp drop shadow (no clunky grey pill).
 */
export const KineticCaptions: React.FC<KineticCaptionsProps> = ({
  pages,
  voElapsedSec,
  layout = "landscape",
  accentColor = "#FCD34D",
  bottomOffset,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (!pages || pages.length === 0 || voElapsedSec < -0.05) return null;

  const activeIdx = pages.findIndex(
    (p) => voElapsedSec >= p.startSec - 0.04 && voElapsedSec <= p.endSec + 0.22
  );
  if (activeIdx === -1) return null;

  const page = pages[activeIdx];
  const pageAgeFrames = Math.max(0, (voElapsedSec - page.startSec) * fps);
  const pop = spring({
    frame: pageAgeFrames,
    fps,
    config: { damping: 14, stiffness: 260, mass: 0.6 },
  });
  const translateY = interpolate(pop, [0, 1], [14, 0]);
  const baseScale = interpolate(pop, [0, 1], [0.92, 1]);

  const isVert = layout === "vertical";
  const bottomPx = bottomOffset ?? (isVert ? 276 : 56);

  return (
    <div
      style={{
        position: "absolute",
        left: isVert ? 44 : 160,
        right: isVert ? 44 : 160,
        bottom: bottomPx,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
        zIndex: 80,
        fontFamily: FONT_SANS,
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          alignItems: "center",
          gap: isVert ? "12px 20px" : "10px 18px",
          padding: isVert ? "12px 24px" : "10px 26px",
          borderRadius: 16,
          background: "rgba(5, 8, 17, 0.56)",
          backdropFilter: "blur(6px)",
          transform: `translateY(${translateY}px) scale(${baseScale})`,
        }}
      >
        {page.words.map((w, i) => {
          const isCurrent =
            voElapsedSec >= w.startSec - 0.03 && voElapsedSec <= w.endSec + 0.09;
          const isSpoken = voElapsedSec > w.endSec + 0.09;
          const isEmph = EMPHASIS_REGEX.test(w.text);
          const wordAge = Math.max(0, (voElapsedSec - w.startSec) * fps);
          const wPop = isCurrent
            ? spring({
                frame: wordAge,
                fps,
                config: { damping: 12, stiffness: 320, mass: 0.5 },
              })
            : 0;
          const wScale = isCurrent ? 1 + 0.09 * wPop : 1;

          const color = isCurrent
            ? accentColor
            : isEmph && isSpoken
            ? "#34D399"
            : isSpoken
            ? "#F8FAFC"
            : "rgba(226, 232, 240, 0.72)";

          return (
            <span
              key={`${activeIdx}-${i}-${frame > -1 ? "k" : ""}`}
              style={{
                display: "inline-block",
                padding: "0 3px",
                fontSize: isVert ? 48 : 41,
                fontWeight: 900,
                letterSpacing: "-0.015em",
                lineHeight: 1.12,
                textTransform: isVert ? "uppercase" : "none",
                color,
                transform: `scale(${wScale})`,
                textShadow: isCurrent
                  ? `0 4px 18px rgba(0,0,0,0.98), 0 0 22px ${accentColor}88`
                  : "0 4px 14px rgba(0, 0, 0, 0.96), 0 2px 3px rgba(0, 0, 0, 0.95)",
              }}
            >
              {w.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};
