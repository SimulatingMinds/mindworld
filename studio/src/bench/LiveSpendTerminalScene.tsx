import React from "react";
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { FONT_MONO, FONT_SANS, LeaderboardRow } from "./benchTypes";

interface LiveSpendTerminalSceneProps {
  logLines: string[];
  leaderboard: LeaderboardRow[];
  totalSpendUsd: number;
  totalRuns: number;
  durationInFrames: number;
}

/**
 * Open-Source Scientific Transparency Scene:
 * LEFT  = Sleek glass terminal scrolling the REAL redacted benchmark_run.log from Line 1
 *         with live $0.00 -> $14.03 API spend odometer & 0 API ERRORS badge.
 * RIGHT = Animated #8 -> #1 Final Civilization IQ Podium Reveal!
 */
export const LiveSpendTerminalScene: React.FC<LiveSpendTerminalSceneProps> = ({
  logLines,
  leaderboard,
  totalSpendUsd,
  totalRuns,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const scrollProg = interpolate(frame, [0, durationInFrames - 25], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.quad),
  });

  const spendNow = interpolate(scrollProg, [0, 1], [0.0013, totalSpendUsd]);
  const lineH = 26;
  const visibleHeight = 690;
  const maxScroll = Math.max(0, logLines.length * lineH - visibleHeight + 40);
  const scrollY = scrollProg * maxScroll;

  const lineColor = (line: string): string => {
    if (line.startsWith("===")) return "#FCD34D";
    if (line.includes("[bench] DONE")) return "#34D399";
    if (line.includes("[bench] Suite") || line.includes("[done]")) return "#38BDF8";
    if (line.includes("drought")) return "#FBBF24";
    if (line.includes("storm")) return "#60A5FA";
    if (line.includes("[warn]")) return "#FCA5A5";
    return "#CBD5E1";
  };

  return (
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(circle at 18% 12%, rgba(56, 189, 248, 0.14), transparent 45%), radial-gradient(circle at 84% 86%, rgba(52, 211, 153, 0.14), transparent 46%), linear-gradient(155deg, #04070f 0%, #0a1222 55%, #050a14 100%)",
        color: "#F8FAFC",
        fontFamily: FONT_SANS,
        padding: "36px 54px 124px 54px",
        display: "flex",
        flexDirection: "column",
        gap: 18,
      }}
    >
      {/* Header Row */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <span
            style={{
              fontFamily: FONT_MONO,
              fontSize: 14,
              fontWeight: 800,
              color: "#38BDF8",
              background: "rgba(56, 189, 248, 0.14)",
              border: "1px solid rgba(56, 189, 248, 0.45)",
              borderRadius: 999,
              padding: "5px 14px",
              letterSpacing: "0.08em",
            }}
          >
            100% AUDITABLE OPEN-SOURCE LOG · LINE 1 TO FINISH
          </span>
          <div style={{ fontSize: 40, fontWeight: 900, letterSpacing: "-0.02em", marginTop: 8 }}>
            Every Dollar &amp; Decision Verified On GitHub
          </div>
        </div>

        {/* Live Spend Odometer */}
        <div
          style={{
            display: "flex",
            gap: 16,
            background: "rgba(11, 18, 34, 0.9)",
            border: "1.5px solid rgba(52, 211, 153, 0.48)",
            borderRadius: 16,
            padding: "12px 22px",
          }}
        >
          <div style={{ textAlign: "right" }}>
            <div style={{ fontFamily: FONT_MONO, fontSize: 12, color: "#64748B" }}>
              LIVE BENCHMARK SPEND
            </div>
            <div
              style={{
                fontFamily: FONT_MONO,
                fontSize: 34,
                fontWeight: 900,
                color: "#FCD34D",
                lineHeight: 1.05,
              }}
            >
              ${spendNow.toFixed(2)}
              <span style={{ fontSize: 16, color: "#64748B" }}> / $18 CAP</span>
            </div>
          </div>
          <div
            style={{
              borderLeft: "1px solid rgba(148,163,184,0.2)",
              paddingLeft: 16,
              textAlign: "right",
            }}
          >
            <div style={{ fontFamily: FONT_MONO, fontSize: 12, color: "#64748B" }}>RELIABILITY</div>
            <div
              style={{
                fontFamily: FONT_MONO,
                fontSize: 28,
                fontWeight: 900,
                color: "#34D399",
                lineHeight: 1.12,
              }}
            >
              {totalRuns} RUNS · 0 ERR
            </div>
          </div>
        </div>
      </div>

      {/* Main Split: LEFT = Scrolling Redacted Terminal Log | RIGHT = Final Podium Bars */}
      <div style={{ flex: 1, display: "flex", gap: 26, minHeight: 0 }}>
        {/* LEFT: Authentic macOS/VSCode Glass Terminal */}
        <div
          style={{
            flex: 1.18,
            background: "rgba(7, 11, 20, 0.94)",
            border: "1.5px solid rgba(148, 163, 184, 0.25)",
            borderRadius: 18,
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            boxShadow: "0 20px 50px rgba(0,0,0,0.65)",
          }}
        >
          {/* Window Chrome */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "11px 18px",
              background: "rgba(15, 23, 42, 0.9)",
              borderBottom: "1px solid rgba(148, 163, 184, 0.16)",
            }}
          >
            <div style={{ display: "flex", gap: 8 }}>
              <span style={{ width: 12, height: 12, borderRadius: "50%", background: "#EF4444" }} />
              <span style={{ width: 12, height: 12, borderRadius: "50%", background: "#F59E0B" }} />
              <span style={{ width: 12, height: 12, borderRadius: "50%", background: "#10B981" }} />
            </div>
            <div style={{ fontFamily: FONT_MONO, fontSize: 13, color: "#94A3B8" }}>
              bench/suite_a_v1/benchmark_run.log (paths redacted)
            </div>
            <div style={{ fontFamily: FONT_MONO, fontSize: 12, color: "#34D399", fontWeight: 700 }}>
              LIVE SPEND TRACE
            </div>
          </div>

          {/* Scrolling Log Body */}
          <div
            style={{
              position: "relative",
              flex: 1,
              overflow: "hidden",
              padding: "14px 18px",
            }}
          >
            <div style={{ transform: `translateY(-${scrollY}px)` }}>
              {logLines.map((line, i) => (
                <div
                  key={i}
                  style={{
                    height: lineH,
                    lineHeight: `${lineH}px`,
                    fontFamily: FONT_MONO,
                    fontSize: 13.5,
                    fontWeight: line.includes("DONE") || line.startsWith("===") ? 800 : 500,
                    color: lineColor(line),
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  <span style={{ color: "#475569", marginRight: 10 }}>
                    {String(i + 1).padStart(3, "0")}
                  </span>
                  {line}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT: Final Ranked CIQ Podium Reveal */}
        <div
          style={{
            flex: 0.82,
            background: "rgba(11, 18, 34, 0.88)",
            border: "1.5px solid rgba(148, 163, 184, 0.22)",
            borderRadius: 18,
            padding: "18px 22px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              fontFamily: FONT_MONO,
              fontSize: 14,
              fontWeight: 800,
              color: "#FCD34D",
              letterSpacing: "0.08em",
              marginBottom: 8,
            }}
          >
            FINAL SUITE A LEADERBOARD (CIQ 0–100)
          </div>

          <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-around" }}>
            {leaderboard.map((row, idx) => {
              // Stagger reveal bottom-up (#8 -> #1) for suspense!
              const delay = (7 - idx) * 7 + 8;
              const p = spring({
                frame: Math.max(0, frame - delay),
                fps,
                config: { damping: 14, stiffness: 200 },
              });
              const barWidth = row.composite_ciq * p;

              return (
                <div
                  key={row.model}
                  style={{
                    opacity: Math.min(1, p * 1.4),
                    transform: `translateX(${interpolate(p, [0, 1], [24, 0])}px)`,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "baseline",
                      marginBottom: 4,
                      fontFamily: FONT_MONO,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span
                        style={{
                          fontSize: 15,
                          fontWeight: 900,
                          color: row.rank === 1 ? "#FCD34D" : row.pareto_optimal ? "#34D399" : "#94A3B8",
                        }}
                      >
                        #{row.rank}
                      </span>
                      <span style={{ fontSize: 17, fontWeight: 800, color: "#FFFFFF" }}>
                        {row.model}
                      </span>
                      {row.pareto_optimal && (
                        <span style={{ fontSize: 12, color: "#FCD34D", fontWeight: 800 }}>★</span>
                      )}
                    </div>
                    <div style={{ display: "flex", gap: 12, alignItems: "baseline" }}>
                      <span
                        style={{
                          fontSize: 14,
                          color: row.avg_spend_usd <= 0.35 ? "#34D399" : "#F87171",
                          fontWeight: 700,
                        }}
                      >
                        ${row.avg_spend_usd.toFixed(2)}
                      </span>
                      <span style={{ fontSize: 20, fontWeight: 900, color: "#FFFFFF" }}>
                        {row.composite_ciq.toFixed(1)}
                      </span>
                    </div>
                  </div>
                  <div
                    style={{
                      height: 14,
                      width: "100%",
                      background: "rgba(30, 41, 59, 0.85)",
                      borderRadius: 7,
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        height: "100%",
                        width: `${barWidth}%`,
                        borderRadius: 7,
                        background: row.pareto_optimal
                          ? "linear-gradient(90deg, #10B981, #34D399, #FCD34D)"
                          : row.conflicts_total >= 10
                          ? "linear-gradient(90deg, #DC2626, #F87171)"
                          : "linear-gradient(90deg, #0284C7, #38BDF8)",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
