import React from "react";
import { interpolate, spring, useVideoConfig } from "remotion";
import { CognitiveTier, MindDiveMoment } from "./timelineTypes";

interface MindDiveCardProps {
  dive: MindDiveMoment;
  localFrame: number;
  layout: "landscape" | "vertical";
}

const TIER_BADGE: Record<CognitiveTier, { bg: string; color: string; label: string }> = {
  deep: { bg: "rgba(167, 139, 250, 0.22)", color: "#C4B5FD", label: "DEEP" },
  deliberate: { bg: "rgba(56, 189, 248, 0.22)", color: "#7DD3FC", label: "DELIBERATE" },
  routine: { bg: "rgba(52, 211, 153, 0.22)", color: "#6EE7B7", label: "ROUTINE" },
};

function clipText(text: string, maxLen: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  return clean.slice(0, maxLen - 1).trimEnd() + "…";
}

function formatActionSummary(action: { tool: string; args: Record<string, unknown> }): string {
  const tool = action.tool;
  const args = action.args || {};
  const entries = Object.entries(args)
    .filter(([, v]) => v !== null && v !== undefined && String(v).trim() !== "")
    .slice(0, 3)
    .map(([k, v]) => `${k}="${String(v).replace(/\n/g, " / ").slice(0, 44)}"`);
  return `${tool}(${entries.join(", ")})`;
}

/**
 * Signature SimulatingMinds "Mind Dive" Overlay:
 * Reveals an agent's exact PERCEIVED -> THOUGHT -> ACTION -> OUTCOME causal trace right over the 3D scene.
 */
export const MindDiveCard: React.FC<MindDiveCardProps> = ({
  dive,
  localFrame,
  layout,
}) => {
  const { fps } = useVideoConfig();
  const badge = TIER_BADGE[dive.cognitive_tier] || TIER_BADGE.deliberate;

  const panelIn = spring({ frame: localFrame, fps, config: { damping: 180 } });
  const step1 = spring({ frame: localFrame, fps, delay: 8, config: { damping: 180 } });
  const step2 = spring({ frame: localFrame, fps, delay: 22, config: { damping: 180 } });
  const step3 = spring({ frame: localFrame, fps, delay: 36, config: { damping: 180 } });

  const actionCall = formatActionSummary(dive.action);
  const regionLabel = dive.region.replace(/_/g, " ").toUpperCase();
  const perceivedText = clipText(dive.perceived, 165);
  const thoughtText = clipText(dive.thought, 210);
  const outcomeText = clipText(dive.outcome, 190);

  if (layout === "vertical") {
    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          fontFamily:
            '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
          color: "#F8FAFC",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "96px 46px 210px 46px",
        }}
      >
        {/* Top Viral Header */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 14,
            transform: `translateY(${(1 - panelIn) * -28}px)`,
            opacity: panelIn,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              background: "rgba(11, 15, 25, 0.9)",
              border: "1px solid rgba(167, 139, 250, 0.55)",
              borderRadius: 999,
              padding: "10px 26px",
              fontSize: 24,
              fontWeight: 800,
              letterSpacing: "0.12em",
            }}
          >
            <span style={{ color: "#38BDF8" }}>MIND DIVE · DAY {dive.day}</span>
            <span style={{ color: "#64748B" }}>|</span>
            <span style={{ color: badge.color }}>{dive.model}</span>
          </div>
          <div
            style={{
              fontSize: 44,
              fontWeight: 900,
              textAlign: "center",
              textShadow: "0 6px 24px rgba(0,0,0,0.85)",
            }}
          >
            Inside {dive.agent_name}&rsquo;s Decision
          </div>
        </div>

        {/* Bottom 3-Step Causal Stack */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* 01 THOUGHT */}
          <div
            style={{
              background: "rgba(11, 15, 25, 0.9)",
              borderLeft: "6px solid #A78BFA",
              borderRadius: "0 18px 18px 0",
              padding: "18px 24px",
              opacity: step1,
              transform: `translateX(${(1 - step1) * -32}px)`,
            }}
          >
            <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: "0.14em", color: "#C4B5FD" }}>
              01 · PRIVATE THOUGHT
            </div>
            <div style={{ fontSize: 27, fontWeight: 700, lineHeight: 1.3, marginTop: 6 }}>
              &ldquo;{thoughtText}&rdquo;
            </div>
          </div>

          {/* 02 ACTION */}
          <div
            style={{
              background: "rgba(11, 15, 25, 0.9)",
              borderLeft: "6px solid #38BDF8",
              borderRadius: "0 18px 18px 0",
              padding: "16px 24px",
              opacity: step2,
              transform: `translateX(${(1 - step2) * -32}px)`,
            }}
          >
            <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: "0.14em", color: "#7DD3FC" }}>
              02 · TOOL ACTION
            </div>
            <div
              style={{
                fontSize: 22,
                fontWeight: 700,
                color: "#E0F2FE",
                fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                marginTop: 6,
                wordBreak: "break-word",
              }}
            >
              {actionCall}
            </div>
          </div>

          {/* 03 OUTCOME */}
          <div
            style={{
              background: "rgba(11, 15, 25, 0.92)",
              borderLeft: "6px solid #34D399",
              borderRadius: "0 18px 18px 0",
              padding: "18px 24px",
              opacity: step3,
              transform: `translateX(${(1 - step3) * -32}px)`,
            }}
          >
            <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: "0.14em", color: "#6EE7B7" }}>
              03 · WORLD OUTCOME ({regionLabel})
            </div>
            <div style={{ fontSize: 26, fontWeight: 700, lineHeight: 1.3, marginTop: 6 }}>
              {outcomeText}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              fontSize: 20,
              fontWeight: 800,
              color: "#CBD5E1",
              background: "rgba(11, 15, 25, 0.86)",
              border: "1px solid rgba(56, 189, 248, 0.28)",
              borderRadius: 14,
              padding: "12px 22px",
            }}
          >
            <span>TRACE: {dive.trace_id}</span>
            <span style={{ color: "#38BDF8" }}>@SimulatingMinds</span>
          </div>
        </div>
      </div>
    );
  }

  // Landscape (1920x1080) Side-Panel Documentary Mind Dive
  const scrimOpacity = interpolate(localFrame, [0, 15], [0, 0.72], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
        color: "#F8FAFC",
      }}
    >
      {/* Subtle right-side cinematic gradient scrim so 3D world shines cleanly on the left */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `linear-gradient(90deg, rgba(11,15,25,0.05) 0%, rgba(11,15,25,0.12) 48%, rgba(11,15,25,${scrimOpacity}) 74%, rgba(11,15,25,0.92) 100%)`,
        }}
      />

      {/* Top-Left Live Mind-Dive Pill */}
      <div
        style={{
          position: "absolute",
          top: 40,
          left: 44,
          display: "flex",
          alignItems: "center",
          gap: 14,
          background: "rgba(11, 15, 25, 0.86)",
          border: "1px solid rgba(167, 139, 250, 0.55)",
          borderRadius: 999,
          padding: "12px 24px",
          opacity: panelIn,
        }}
      >
        <span
          style={{
            width: 12,
            height: 12,
            borderRadius: 999,
            background: "#A78BFA",
            boxShadow: "0 0 14px #A78BFA",
          }}
        />
        <span style={{ fontSize: 19, fontWeight: 800, letterSpacing: "0.14em", color: "#E2E8F0" }}>
          MIND DIVE · DAY {dive.day} · {regionLabel}
        </span>
      </div>

      {/* Right-Side Causal Trace Panel */}
      <div
        style={{
          position: "absolute",
          top: 68,
          right: 52,
          bottom: 68,
          width: 720,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 20,
          transform: `translateX(${(1 - panelIn) * 44}px)`,
          opacity: panelIn,
        }}
      >
        {/* Agent & Model Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            background: "rgba(15, 23, 42, 0.9)",
            border: "1px solid rgba(56, 189, 248, 0.35)",
            borderRadius: 18,
            padding: "20px 26px",
          }}
        >
          <div>
            <div style={{ fontSize: 14, letterSpacing: "0.18em", color: "#38BDF8", fontWeight: 700 }}>
              FREE-WILL AGENT CAUSAL TRACE
            </div>
            <div style={{ fontSize: 40, fontWeight: 900, marginTop: 2 }}>
              {dive.agent_name}
            </div>
          </div>
          <div
            style={{
              background: badge.bg,
              border: `1px solid ${badge.color}`,
              borderRadius: 12,
              padding: "10px 18px",
              textAlign: "right",
            }}
          >
            <div style={{ fontSize: 12, letterSpacing: "0.14em", color: badge.color, fontWeight: 800 }}>
              {badge.label} TIER
            </div>
            <div
              style={{
                fontSize: 18,
                fontWeight: 800,
                color: "#F8FAFC",
                fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                marginTop: 2,
              }}
            >
              {dive.model}
            </div>
          </div>
        </div>

        {/* Perceived Context */}
        <div
          style={{
            background: "rgba(15, 23, 42, 0.82)",
            borderLeft: "4px solid #64748B",
            borderRadius: "0 14px 14px 0",
            padding: "14px 22px",
            fontSize: 17,
            color: "#CBD5E1",
            lineHeight: 1.4,
          }}
        >
          <span style={{ color: "#94A3B8", fontWeight: 800, marginRight: 10 }}>PERCEIVED:</span>
          {perceivedText}
        </div>

        {/* 01 THOUGHT */}
        <div
          style={{
            background: "rgba(15, 23, 42, 0.92)",
            borderLeft: "6px solid #A78BFA",
            borderRadius: "0 16px 16px 0",
            padding: "20px 24px",
            opacity: step1,
            transform: `translateY(${(1 - step1) * 18}px)`,
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 800, letterSpacing: "0.16em", color: "#C4B5FD" }}>
            01 · PRIVATE THOUGHT
          </div>
          <div style={{ fontSize: 25, fontWeight: 700, lineHeight: 1.35, marginTop: 8 }}>
            &ldquo;{thoughtText}&rdquo;
          </div>
        </div>

        {/* 02 ACTION */}
        <div
          style={{
            background: "rgba(15, 23, 42, 0.92)",
            borderLeft: "6px solid #38BDF8",
            borderRadius: "0 16px 16px 0",
            padding: "18px 24px",
            opacity: step2,
            transform: `translateY(${(1 - step2) * 18}px)`,
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 800, letterSpacing: "0.16em", color: "#7DD3FC" }}>
            02 · TOOL ACTION
          </div>
          <div
            style={{
              fontSize: 20,
              fontWeight: 700,
              color: "#E0F2FE",
              fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
              marginTop: 8,
              wordBreak: "break-word",
            }}
          >
            {actionCall}
          </div>
        </div>

        {/* 03 OUTCOME */}
        <div
          style={{
            background: "rgba(15, 23, 42, 0.94)",
            borderLeft: "6px solid #34D399",
            borderRadius: "0 16px 16px 0",
            padding: "20px 24px",
            opacity: step3,
            transform: `translateY(${(1 - step3) * 18}px)`,
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 800, letterSpacing: "0.16em", color: "#6EE7B7" }}>
            03 · WORLD OUTCOME
          </div>
          <div style={{ fontSize: 24, fontWeight: 700, lineHeight: 1.35, marginTop: 8 }}>
            {outcomeText}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 15,
            color: "#94A3B8",
            fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
            padding: "0 4px",
          }}
        >
          <span>AUDIT ID: {dive.trace_id}</span>
          <span style={{ color: "#38BDF8", fontWeight: 700 }}>github.com/SimulatingMinds/mindworld</span>
        </div>
      </div>
    </div>
  );
};
