import React from "react";
import { interpolate, spring, useVideoConfig } from "remotion";

export interface LiveCalloutItem {
  day: number;
  agent: string;
  model: string;
  tag: string;
  region: string;
  text: string;
}

interface LiveEventTickerProps {
  callouts: LiveCalloutItem[];
  beatLocalFrame: number;
  beatDurationFrames: number;
}

const TAG_COLORS: Record<string, { bg: string; accent: string }> = {
  CONFLICT: { bg: "rgba(225, 29, 72, 0.24)", accent: "#FB7185" },
  "LAW VOTE": { bg: "rgba(167, 139, 250, 0.24)", accent: "#C4B5FD" },
  BUILT: { bg: "rgba(52, 211, 153, 0.22)", accent: "#6EE7B7" },
  TRADE: { bg: "rgba(245, 158, 11, 0.22)", accent: "#FCD34D" },
  "LIVE QUOTE": { bg: "rgba(56, 189, 248, 0.22)", accent: "#7DD3FC" },
};

/**
 * Sleek Fern-style bottom-left live quote & event feed surfacing real unscripted
 * GPT-6.2 speeches, builds, and conflicts during timelapse acts.
 */
export const LiveEventTicker: React.FC<LiveEventTickerProps> = ({
  callouts,
  beatLocalFrame,
  beatDurationFrames,
}) => {
  const { fps } = useVideoConfig();
  if (!callouts || callouts.length === 0) return null;

  // Start showing callouts right after the 55-frame chapter sting fades
  const activeStart = 52;
  if (beatLocalFrame < activeStart) return null;

  const usable = Math.max(60, beatDurationFrames - activeStart - 12);
  const slotFrames = usable / callouts.length;
  const elapsed = beatLocalFrame - activeStart;
  const idx = Math.min(callouts.length - 1, Math.floor(elapsed / slotFrames));
  const localSlotFrame = elapsed - idx * slotFrames;

  const item = callouts[idx];
  const style = TAG_COLORS[item.tag] || TAG_COLORS["LIVE QUOTE"];

  const slideIn = spring({ frame: localSlotFrame, fps, config: { damping: 180 } });
  const fadeOut = interpolate(
    localSlotFrame,
    [Math.max(12, slotFrames - 14), slotFrames],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const opacity = slideIn * fadeOut;
  if (opacity <= 0.02) return null;

  return (
    <div
      style={{
        position: "absolute",
        left: 44,
        bottom: 138,
        maxWidth: 640,
        opacity,
        transform: `translateY(${(1 - slideIn) * 20}px)`,
        pointerEvents: "none",
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
      }}
    >
      <div
        style={{
          background: "rgba(9, 13, 24, 0.88)",
          borderLeft: `5px solid ${style.accent}`,
          borderTop: "1px solid rgba(148, 163, 184, 0.22)",
          borderRight: "1px solid rgba(148, 163, 184, 0.18)",
          borderBottom: "1px solid rgba(148, 163, 184, 0.18)",
          borderRadius: "0 14px 14px 0",
          padding: "14px 20px",
          boxShadow: "0 12px 34px rgba(0,0,0,0.65)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            marginBottom: 6,
          }}
        >
          <span
            style={{
              background: style.bg,
              color: style.accent,
              fontSize: 12,
              fontWeight: 900,
              letterSpacing: "0.14em",
              padding: "3px 9px",
              borderRadius: 6,
            }}
          >
            {item.tag}
          </span>
          <span style={{ fontSize: 14, fontWeight: 800, color: "#F8FAFC" }}>
            DAY {item.day} · {item.agent.toUpperCase()}
          </span>
          <span
            style={{
              fontSize: 12,
              color: "#94A3B8",
              fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
            }}
          >
            {item.model}
          </span>
        </div>
        <div
          style={{
            fontSize: 20,
            fontWeight: 650,
            lineHeight: 1.32,
            color: "#E2E8F0",
          }}
        >
          &ldquo;{item.text.length >= 132 ? item.text.replace(/\s+\S*$/, "").trimEnd() + "…" : item.text}&rdquo;
        </div>
      </div>
    </div>
  );
};
