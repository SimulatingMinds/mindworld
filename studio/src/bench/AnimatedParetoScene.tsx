import React from "react";
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { FONT_MONO, FONT_SANS, LeaderboardRow } from "./benchTypes";

interface AnimatedParetoSceneProps {
  rows: LeaderboardRow[];
  durationInFrames: number;
  layout?: "landscape" | "vertical";
}

const CALLOUT_OFFSETS_LANDSCAPE: Record<string, { dx: number; dy: number; note: string }> = {
  "gpt-6-luna": { dx: 26, dy: 22, note: "1,556 CIQ/$ · 4¢" },
  "gpt-5.4-mini": { dx: -252, dy: -84, note: "13/16 Alive · Top EQ" },
  "gpt-6.1-terra": { dx: 28, dy: -84, note: "#1 · 14/16 Alive" },
  o3: { dx: -254, dy: -52, note: "22 Bldgs · 10/16 Alive" },
  "gpt-5.4": { dx: 48, dy: -64, note: "8/16 Alive · 3 Conflicts" },
  "gpt-6.2-sol": { dx: -254, dy: 22, note: "6.5/16 Alive · EQ 14.3" },
  "gpt-4.1": { dx: 34, dy: 28, note: "5/16 Alive · 23 Attacks" },
  "gpt-6.2-astra": { dx: -258, dy: -92, note: "8/16 Alive · 13.5× Cost" },
  "gpt-6.3-astra": { dx: -76, dy: -88, note: "NEW DAY 0 · #9/9 (4/16 s42)" },
};

const CALLOUT_OFFSETS_VERTICAL: Record<string, { dx: number; dy: number }> = {
  "gpt-6-luna": { dx: 18, dy: 24 },
  "gpt-5.4-mini": { dx: -175, dy: -74 },
  "gpt-6.1-terra": { dx: 16, dy: -78 },
  o3: { dx: -182, dy: -46 },
  "gpt-5.4": { dx: 18, dy: -60 },
  "gpt-6.2-sol": { dx: -184, dy: 24 },
  "gpt-4.1": { dx: 18, dy: 24 },
  "gpt-6.2-astra": { dx: -195, dy: -86 },
  "gpt-6.3-astra": { dx: -185, dy: -78 },
};

/**
 * Animated Cost vs. Civilization IQ Pareto Frontier Reveal:
 * 1. Cheap Pareto trio (Luna -> 5.4-mini -> Terra) pop onto the chart with springs
 * 2. Glowing gold dashed Pareto ceiling draws left-to-right dynamically
 * 3. Expensive frontier models ($1.11-$4.42) slam in BELOW the ceiling!
 */
export const AnimatedParetoScene: React.FC<AnimatedParetoSceneProps> = ({
  rows,
  durationInFrames,
  layout = "landscape",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const isVert = layout === "vertical";

  const chartW = isVert ? 1000 : 1760;
  const chartH = isVert ? 1140 : 690;
  const pad = isVert
    ? { left: 82, right: 44, top: 44, bottom: 78 }
    : { left: 104, right: 60, top: 40, bottom: 72 };
  const plotW = chartW - pad.left - pad.right;
  const plotH = chartH - pad.top - pad.bottom;

  const minCost = 0.025;
  const maxCost = 7.0;
  const minCiq = 58;
  const maxCiq = 94;

  const xOf = (cost: number) => {
    const lmin = Math.log10(minCost);
    const lmax = Math.log10(maxCost);
    const lval = Math.log10(Math.max(minCost, cost));
    return pad.left + ((lval - lmin) / (lmax - lmin)) * plotW;
  };
  const yOf = (ciq: number) => pad.top + (1 - (ciq - minCiq) / (maxCiq - minCiq)) * plotH;

  const xTicks = isVert ? [0.04, 0.1, 0.3, 1.0, 4.0] : [0.03, 0.05, 0.1, 0.25, 0.5, 1.0, 2.0, 5.0];
  const yTicks = [60, 65, 70, 75, 80, 85, 90];

  // Staggered reveal order: cheap Pareto trio first, then frontier line, then expensive dominated models!
  const revealStartFrame = (model: string): number => {
    const map: Record<string, number> = {
      "gpt-6-luna": Math.floor(durationInFrames * 0.08),
      "gpt-5.4-mini": Math.floor(durationInFrames * 0.19),
      "gpt-6.1-terra": Math.floor(durationInFrames * 0.30),
      o3: Math.floor(durationInFrames * 0.52),
      "gpt-6.2-sol": Math.floor(durationInFrames * 0.56),
      "gpt-5.4": Math.floor(durationInFrames * 0.60),
      "gpt-4.1": Math.floor(durationInFrames * 0.64),
      "gpt-6.2-astra": Math.floor(durationInFrames * 0.64),
      "gpt-6.3-astra": Math.floor(durationInFrames * 0.72),
    };
    return map[model] ?? 10;
  };

  const paretoRows = [...rows]
    .filter((r) => r.pareto_optimal)
    .sort((a, b) => a.avg_spend_usd - b.avg_spend_usd);
  const topPareto = paretoRows[paretoRows.length - 1];

  const lineStart = Math.floor(durationInFrames * 0.34);
  const lineEnd = Math.floor(durationInFrames * 0.52);
  const lineProgress = interpolate(frame, [lineStart, lineEnd], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  // Build exact polyline segments for progressive reveal via clipPath
  const clipXEnd = pad.left + lineProgress * plotW;

  const paretoPoly = [
    ...paretoRows.map((r) => `${xOf(r.avg_spend_usd)},${yOf(r.composite_ciq)}`),
    `${xOf(maxCost)},${yOf(topPareto.composite_ciq)}`,
  ].join(" ");

  const frontierArea = [
    `${xOf(paretoRows[0].avg_spend_usd)},${yOf(minCiq)}`,
    ...paretoRows.map((r) => `${xOf(r.avg_spend_usd)},${yOf(r.composite_ciq)}`),
    `${xOf(maxCost)},${yOf(topPareto.composite_ciq)}`,
    `${xOf(maxCost)},${yOf(minCiq)}`,
  ].join(" ");

  const headlinePop = spring({
    frame: Math.max(0, frame - Math.floor(durationInFrames * 0.72)),
    fps,
    config: { damping: 14, stiffness: 220 },
  });

  return (
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(circle at 20% 15%, rgba(251,191,36,0.16), transparent 42%), radial-gradient(circle at 84% 86%, rgba(52,211,153,0.14), transparent 44%), linear-gradient(155deg, #050811 0%, #0b1222 55%, #060b16 100%)",
        color: "#F8FAFC",
        fontFamily: FONT_SANS,
        padding: isVert ? "56px 36px 340px 36px" : "38px 64px 128px 64px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          flexDirection: isVert ? "column" : "row",
          justifyContent: "space-between",
          alignItems: isVert ? "flex-start" : "center",
          gap: 14,
        }}
      >
        <div>
          <span
            style={{
              fontFamily: FONT_MONO,
              fontSize: isVert ? 17 : 14,
              fontWeight: 800,
              letterSpacing: "0.1em",
              color: "#FCD34D",
              background: "rgba(251,191,36,0.15)",
              border: "1px solid rgba(251,191,36,0.45)",
              borderRadius: 999,
              padding: "5px 14px",
            }}
          >
            THE PARETO INVERSION · COST VS. CIVILIZATION IQ
          </span>
          <div
            style={{
              fontSize: isVert ? 44 : 42,
              fontWeight: 900,
              letterSpacing: "-0.025em",
              marginTop: 8,
              lineHeight: 1.06,
            }}
          >
            {isVert ? "Cheaper AI Crushed the Flagships" : "Every Expensive Model Fell Below the Line"}
          </div>
        </div>

        {/* Punchy pop-in delta callout */}
        {frame >= Math.floor(durationInFrames * 0.72) && (
          <div
            style={{
              background: "rgba(16, 185, 129, 0.16)",
              border: "2px solid rgba(52, 211, 153, 0.65)",
              borderRadius: 16,
              padding: "12px 20px",
              transform: `scale(${interpolate(headlinePop, [0, 1], [0.82, 1])})`,
              boxShadow: "0 0 28px rgba(16,185,129,0.28)",
            }}
          >
            <div style={{ fontFamily: FONT_MONO, fontSize: 13, color: "#6EE7B7", fontWeight: 800 }}>
              TERRA ($0.33) VS ASTRA ($4.42)
            </div>
            <div style={{ fontFamily: FONT_MONO, fontSize: 22, fontWeight: 900, color: "#FFFFFF" }}>
              +14.3 CIQ · 13.5× CHEAPER
            </div>
          </div>
        )}
      </div>

      {/* SVG Animated Plot */}
      <div
        style={{
          background: "rgba(11, 18, 34, 0.84)",
          border: "1px solid rgba(148, 163, 184, 0.22)",
          borderRadius: 22,
          padding: "12px 6px 4px 6px",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          marginTop: 14,
        }}
      >
        <svg width={chartW} height={chartH} viewBox={`0 0 ${chartW} ${chartH}`}>
          <defs>
            <linearGradient id="animParetoShade" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#34D399" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#34D399" stopOpacity="0.01" />
            </linearGradient>
            <clipPath id="frontierClip">
              <rect x={pad.left} y={pad.top} width={Math.max(0, clipXEnd - pad.left)} height={plotH} />
            </clipPath>
          </defs>

          {/* Gridlines */}
          {yTicks.map((val) => {
            const y = yOf(val);
            return (
              <g key={`y-${val}`}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={chartW - pad.right}
                  y2={y}
                  stroke="rgba(148,163,184,0.14)"
                  strokeWidth={1}
                />
                <text
                  x={pad.left - 16}
                  y={y + 6}
                  textAnchor="end"
                  fill="#94A3B8"
                  fontSize={isVert ? 18 : 16}
                  fontFamily={FONT_MONO}
                  fontWeight={700}
                >
                  {val}
                </text>
              </g>
            );
          })}
          {xTicks.map((val) => {
            const x = xOf(val);
            return (
              <g key={`x-${val}`}>
                <line
                  x1={x}
                  y1={pad.top}
                  x2={x}
                  y2={chartH - pad.bottom}
                  stroke="rgba(148,163,184,0.14)"
                  strokeWidth={1}
                  strokeDasharray="4 5"
                />
                <text
                  x={x}
                  y={chartH - pad.bottom + 32}
                  textAnchor="middle"
                  fill="#94A3B8"
                  fontSize={isVert ? 18 : 16}
                  fontFamily={FONT_MONO}
                  fontWeight={700}
                >
                  ${val < 1 ? val.toFixed(2) : val.toFixed(0)}
                </text>
              </g>
            );
          })}

          {/* Axes */}
          <line
            x1={pad.left}
            y1={pad.top}
            x2={pad.left}
            y2={chartH - pad.bottom}
            stroke="rgba(148,163,184,0.45)"
            strokeWidth={1.8}
          />
          <line
            x1={pad.left}
            y1={chartH - pad.bottom}
            x2={chartW - pad.right}
            y2={chartH - pad.bottom}
            stroke="rgba(148,163,184,0.45)"
            strokeWidth={1.8}
          />
          <text
            x={pad.left + plotW / 2}
            y={chartH - 12}
            textAnchor="middle"
            fill="#CBD5E1"
            fontSize={isVert ? 18 : 17}
            fontFamily={FONT_MONO}
            fontWeight={800}
          >
            AVG COST PER 25-DAY RUN (USD · LOG SCALE · LOWER IS BETTER ←)
          </text>
          <text
            x={26}
            y={pad.top + plotH / 2}
            textAnchor="middle"
            fill="#CBD5E1"
            fontSize={isVert ? 18 : 17}
            fontFamily={FONT_MONO}
            fontWeight={800}
            transform={`rotate(-90 26 ${pad.top + plotH / 2})`}
          >
            CIVILIZATION IQ (HIGHER IS BETTER ↑)
          </text>

          {/* Animated Frontier Fill & Dashed Ceiling */}
          <g clipPath="url(#frontierClip)">
            <polygon points={frontierArea} fill="url(#animParetoShade)" />
            <polyline
              points={paretoPoly}
              fill="none"
              stroke="#FCD34D"
              strokeWidth={4}
              strokeDasharray="11 7"
            />
          </g>

          {lineProgress > 0.7 && (
            <text
              x={xOf(isVert ? 3.2 : 2.35)}
              y={yOf(87.3)}
              textAnchor="middle"
              fill="#FCD34D"
              fontSize={isVert ? 16 : 15}
              fontFamily={FONT_MONO}
              fontWeight={800}
              opacity={interpolate(lineProgress, [0.7, 1], [0, 1])}
            >
              {isVert ? "▲ CEILING: 86.2 CIQ" : "▲ PARETO CEILING (86.2 CIQ AT $0.33)"}
            </text>
          )}

          {/* Animated Model Points & Callout Cards */}
          {rows.map((row) => {
            const st = revealStartFrame(row.model);
            if (frame < st) return null;
            const pop = spring({
              frame: frame - st,
              fps,
              config: { damping: 12, stiffness: 230, mass: 0.7 },
            });

            const cx = xOf(row.avg_spend_usd);
            const cy = yOf(row.composite_ciq);
            const isPareto = row.pareto_optimal;
            const isViolent = row.conflicts_total >= 10;
            const isNew63 = row.model === "gpt-6.3-astra";
            const dotFill = isPareto ? "#34D399" : isNew63 ? "#F59E0B" : isViolent ? "#EF4444" : "#38BDF8";
            const dotStroke = isPareto ? "#FCD34D" : isNew63 ? "#FEF08A" : isViolent ? "#FCA5A5" : "#BAE6FD";

            const cardW = isVert ? 184 : 236;
            const cardH = isVert ? 54 : 66;
            const off = isVert
              ? CALLOUT_OFFSETS_VERTICAL[row.model] ?? { dx: 18, dy: -50 }
              : CALLOUT_OFFSETS_LANDSCAPE[row.model] ?? { dx: 24, dy: -50, note: "" };
            const note = isVert
              ? undefined
              : CALLOUT_OFFSETS_LANDSCAPE[row.model]?.note;

            const cardX = Math.max(
              pad.left + 6,
              Math.min(chartW - pad.right - cardW - 4, cx + off.dx)
            );
            const cardY = Math.max(
              pad.top + 6,
              Math.min(chartH - pad.bottom - cardH - 6, cy + off.dy)
            );
            const lx = cardX > cx ? cardX : cardX + cardW;
            const ly = cardY + cardH / 2;

            return (
              <g key={row.model} opacity={Math.min(1, pop * 1.4)}>
                <line
                  x1={cx}
                  y1={cy}
                  x2={lx}
                  y2={ly}
                  stroke={isPareto ? "rgba(252,211,77,0.62)" : "rgba(148,163,184,0.45)"}
                  strokeWidth={1.6}
                />
                {isPareto && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={22 * pop}
                    fill="rgba(52,211,153,0.16)"
                    stroke="rgba(252,211,77,0.5)"
                    strokeWidth={1.6}
                  />
                )}
                <circle
                  cx={cx}
                  cy={cy}
                  r={(isPareto ? 13 : 10.5) * pop}
                  fill={dotFill}
                  stroke={dotStroke}
                  strokeWidth={2.5}
                />
                {isPareto && (
                  <text
                    x={cx}
                    y={cy + 5}
                    textAnchor="middle"
                    fill="#050811"
                    fontSize={14}
                    fontWeight={900}
                  >
                    ★
                  </text>
                )}

                <rect
                  x={cardX}
                  y={cardY}
                  width={cardW}
                  height={cardH}
                  rx={10}
                  fill={isPareto ? "rgba(6, 28, 30, 0.94)" : "rgba(15, 23, 42, 0.94)"}
                  stroke={
                    isPareto
                      ? "rgba(252,211,77,0.72)"
                      : isViolent
                      ? "rgba(248,113,113,0.65)"
                      : "rgba(148,163,184,0.36)"
                  }
                  strokeWidth={1.6}
                />
                <text
                  x={cardX + 11}
                  y={cardY + 22}
                  fill="#FFFFFF"
                  fontSize={isVert ? 15 : 16}
                  fontFamily={FONT_MONO}
                  fontWeight={800}
                >
                  {isPareto ? "★ " : ""}
                  {row.model}
                </text>
                <text
                  x={cardX + 11}
                  y={cardY + 42}
                  fill={isPareto ? "#34D399" : "#38BDF8"}
                  fontSize={isVert ? 14 : 14}
                  fontFamily={FONT_MONO}
                  fontWeight={700}
                >
                  {row.composite_ciq.toFixed(1)} CIQ · ${row.avg_spend_usd.toFixed(2)}
                </text>
                {note && (
                  <text
                    x={cardX + 11}
                    y={cardY + 58}
                    fill={isViolent ? "#FCA5A5" : "#94A3B8"}
                    fontSize={12}
                    fontFamily={FONT_MONO}
                  >
                    {note}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </AbsoluteFill>
  );
};
