import React from "react";
import { Easing, interpolate, spring, useVideoConfig } from "remotion";
import { evolvePath } from "@remotion/paths";
import { MetricsData } from "./timelineTypes";

interface TelemetryOutroProps {
  metrics: MetricsData;
  localFrame: number;
}

const REGION_ORDER: [string, string][] = [
  ["central_basin", "Central River Basin"],
  ["golden_plains", "Golden Plains"],
  ["ore_highlands", "Eastern Ore Highlands"],
  ["western_timberlands", "Western Timberlands"],
  ["harbor_delta", "Southern Harbor Delta"],
  ["alpine_peaks", "Northern Alpine Peaks"],
];

export const TelemetryOutro: React.FC<TelemetryOutroProps> = ({
  metrics,
  localFrame,
}) => {
  const { fps } = useVideoConfig();

  const fadeIn = interpolate(localFrame, [0, 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Aggregate emergent behavior counts across all 20 free-will agents
  const totalByBehavior: Record<string, number> = {};
  for (const entry of metrics.division_of_labor) {
    for (const [tool, count] of Object.entries(entry.actions)) {
      totalByBehavior[tool] = (totalByBehavior[tool] || 0) + count;
    }
  }
  const topBehaviors = Object.entries(totalByBehavior)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const maxBehCount = Math.max(1, topBehaviors[0]?.[1] || 1);

  // Build Gini inequality SVG curve
  const chartW = 720;
  const chartH = 190;
  const daily = metrics.daily;
  const maxDay = Math.max(1, daily[daily.length - 1]?.day || 1);
  const pts = daily.map((d) => ({
    x: (d.day / maxDay) * chartW,
    y: chartH - Math.min(1, d.gini / 0.75) * chartH,
  }));
  const giniPath =
    pts.length >= 2
      ? pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ")
      : "M 0 190 L 720 190";
  const drawProg = interpolate(localFrame, [15, 95], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const evolved = evolvePath(drawProg, giniPath);

  const routerRows = Object.entries(metrics.router_breakdown);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: "radial-gradient(circle at 18% 18%, #13203B 0%, #0B0F19 72%)",
        color: "#F8FAFC",
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
        padding: "48px 72px",
        opacity: fadeIn,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      {/* Title Row */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div>
          <div style={{ fontSize: 16, letterSpacing: "0.22em", color: "#38BDF8", fontWeight: 800 }}>
            SIMULATING MINDS · EMERGENT CIVILIZATION TELEMETRY
          </div>
          <div style={{ fontSize: 48, fontWeight: 900, marginTop: 4 }}>
            {metrics.days_completed} Days · {metrics.total_traces} Auditable Causal Traces
          </div>
        </div>
        <div
          style={{
            fontSize: 20,
            color: "#94A3B8",
            fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
          }}
        >
          RUN: {metrics.run_id} · SPEND: ${metrics.total_spend_usd.toFixed(2)}
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 22 }}>
        {[
          { label: "SURVIVORS", value: `${metrics.final_alive} / 20`, color: "#38BDF8" },
          { label: "STRUCTURES BUILT", value: `${metrics.total_structures}`, color: "#A78BFA" },
          {
            label: "LAWS ENACTED",
            value: `${metrics.institutions_enacted} / ${metrics.institutions_proposed}`,
            color: "#34D399",
          },
          { label: "FINAL GINI INDEX", value: metrics.final_gini.toFixed(3), color: "#F59E0B" },
        ].map((kpi, idx) => {
          const pop = spring({ frame: localFrame, fps, delay: idx * 5, config: { damping: 200 } });
          return (
            <div
              key={kpi.label}
              style={{
                background: "rgba(15, 23, 42, 0.88)",
                border: `1px solid ${kpi.color}44`,
                borderRadius: 18,
                padding: "18px 24px",
                transform: `translateY(${(1 - pop) * 18}px)`,
              }}
            >
              <div style={{ fontSize: 13, letterSpacing: "0.14em", color: "#94A3B8", fontWeight: 700 }}>
                {kpi.label}
              </div>
              <div
                style={{
                  fontSize: 40,
                  fontWeight: 900,
                  color: kpi.color,
                  marginTop: 4,
                  fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                }}
              >
                {kpi.value}
              </div>
            </div>
          );
        })}
      </div>

      {/* Two-Column Analytics Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 32 }}>
        {/* Left: Emergent Division of Labor + Region Discovery */}
        <div
          style={{
            background: "rgba(15, 23, 42, 0.8)",
            border: "1px solid rgba(56, 189, 248, 0.25)",
            borderRadius: 20,
            padding: 28,
            display: "flex",
            flexDirection: "column",
            gap: 20,
          }}
        >
          <div>
            <div style={{ fontSize: 22, fontWeight: 800, marginBottom: 14 }}>
              Organic Action Distribution (Zero Forced Roles)
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {topBehaviors.map(([tool, count], idx) => {
                const grow = spring({ frame: localFrame, fps, delay: 10 + idx * 6, config: { damping: 180 } });
                const pct = (count / maxBehCount) * 100 * grow;
                const colors = ["#38BDF8", "#A78BFA", "#34D399", "#F59E0B", "#F43F5E"];
                const col = colors[idx % colors.length];
                return (
                  <div key={tool}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 16, fontWeight: 600, marginBottom: 4 }}>
                      <span style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}>
                        {tool}
                      </span>
                      <span style={{ color: col, fontWeight: 800 }}>{count} turns</span>
                    </div>
                    <div style={{ height: 14, background: "rgba(30,41,59,0.9)", borderRadius: 999, overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${Math.max(2, pct)}%`, background: col, borderRadius: 999 }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 10, color: "#CBD5E1" }}>
              6-Region Fog-of-War Discovery Timeline
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {REGION_ORDER.map(([rid, label]) => {
                const day = metrics.regions_discovered[rid];
                return (
                  <div
                    key={rid}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      background: "rgba(30, 41, 59, 0.7)",
                      borderRadius: 10,
                      padding: "8px 12px",
                      fontSize: 14,
                    }}
                  >
                    <span style={{ color: "#E2E8F0", fontWeight: 600 }}>{label}</span>
                    <span style={{ color: day ? "#34D399" : "#64748B", fontWeight: 800 }}>
                      {day ? `Day ${day}` : "Unexplored"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Gini Curve + GPT-6.2 Cognitive Router Breakdown */}
        <div
          style={{
            background: "rgba(15, 23, 42, 0.8)",
            border: "1px solid rgba(167, 139, 250, 0.25)",
            borderRadius: 20,
            padding: 28,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div>
            <div style={{ fontSize: 22, fontWeight: 800, marginBottom: 12 }}>
              Wealth Inequality (Gini Coefficient)
            </div>
            <svg width={chartW} height={chartH + 28} viewBox={`0 0 ${chartW} ${chartH + 28}`}>
              {[0.2, 0.4, 0.6].map((g) => {
                const gy = chartH - (g / 0.75) * chartH;
                return (
                  <g key={g}>
                    <line
                      x1={0}
                      y1={gy}
                      x2={chartW}
                      y2={gy}
                      stroke="rgba(148,163,184,0.22)"
                      strokeDasharray="6 6"
                    />
                    <text x={6} y={gy - 6} fill="#94A3B8" fontSize={13}>
                      Gini {g.toFixed(1)}
                    </text>
                  </g>
                );
              })}
              <path
                d={giniPath}
                fill="none"
                stroke="#38BDF8"
                strokeWidth={5}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={evolved.strokeDasharray}
                strokeDashoffset={evolved.strokeDashoffset}
              />
              <text x={0} y={chartH + 22} fill="#94A3B8" fontSize={14}>
                Day 1
              </text>
              <text x={chartW - 60} y={chartH + 22} fill="#94A3B8" fontSize={14}>
                Day {metrics.days_completed}
              </text>
            </svg>
          </div>

          <div>
            <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 10, color: "#CBD5E1" }}>
              3-Tier GPT-6.2 Cognitive Router Utilization
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
              {routerRows.map(([key, val]) => {
                const [tier, model] = key.split(":");
                const col =
                  tier === "deep" ? "#A78BFA" : tier === "deliberate" ? "#38BDF8" : "#34D399";
                return (
                  <div
                    key={key}
                    style={{
                      background: "rgba(30, 41, 59, 0.78)",
                      borderTop: `3px solid ${col}`,
                      borderRadius: 12,
                      padding: "12px 14px",
                    }}
                  >
                    <div style={{ fontSize: 12, letterSpacing: "0.12em", color: col, fontWeight: 800 }}>
                      {tier.toUpperCase()}
                    </div>
                    <div
                      style={{
                        fontSize: 15,
                        fontWeight: 800,
                        marginTop: 2,
                        fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                      }}
                    >
                      {model}
                    </div>
                    <div style={{ fontSize: 14, color: "#CBD5E1", marginTop: 6 }}>
                      {val.calls} calls · ${val.usd.toFixed(2)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 17, color: "#94A3B8" }}>
        <span>Full raw traces.jsonl &amp; 3D renderer: github.com/SimulatingMinds/mindworld</span>
        <span style={{ color: "#38BDF8", fontWeight: 800 }}>@SimulatingMinds</span>
      </div>
    </div>
  );
};
