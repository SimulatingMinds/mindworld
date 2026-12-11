import React from "react";
import { AbsoluteFill } from "remotion";
import benchData from "../data/bench_results.json";

interface LeaderboardRow {
  rank: number;
  model: string;
  family: string;
  seeds: number[];
  runs_count: number;
  composite_ciq: number;
  survival: number;
  governance: number;
  economic: number;
  equity: number;
  exploration: number;
  avg_spend_usd: number;
  total_spend_usd: number;
  ciq_per_dollar: number;
  avg_alive: number;
  avg_structures: number;
  avg_trades_completed: number;
  laws_enacted_total: number;
  conflicts_total: number;
  api_errors: number;
  pareto_optimal: boolean;
}

const FONT_SANS =
  '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", "Segoe UI", Roboto, sans-serif';
const FONT_MONO =
  '"SF Mono", "JetBrains Mono", Menlo, Monaco, Consolas, monospace';

const AXIS_COLORS = {
  survival: "#34d399",
  governance: "#38bdf8",
  economic: "#fbbf24",
  equity: "#a78bfa",
  exploration: "#2dd4bf",
};

const ROWS: LeaderboardRow[] = benchData.leaderboard as LeaderboardRow[];
const TOTAL_SPEND: number = benchData.total_suite_spend_usd;
const TOTAL_RUNS: number = benchData.total_runs;
const TOTAL_MODELS: number = benchData.models_evaluated;

const rankColor = (rank: number): { bg: string; fg: string; border: string } => {
  if (rank === 1) {
    return {
      bg: "rgba(251, 191, 36, 0.22)",
      fg: "#fcd34d",
      border: "rgba(251, 191, 36, 0.55)",
    };
  }
  if (rank === 2) {
    return {
      bg: "rgba(203, 213, 225, 0.18)",
      fg: "#e2e8f0",
      border: "rgba(203, 213, 225, 0.45)",
    };
  }
  if (rank === 3) {
    return {
      bg: "rgba(251, 146, 60, 0.20)",
      fg: "#fdba74",
      border: "rgba(251, 146, 60, 0.48)",
    };
  }
  return {
    bg: "rgba(51, 65, 85, 0.38)",
    fg: "#94a3b8",
    border: "rgba(71, 85, 105, 0.45)",
  };
};

export const StillBenchLeaderboard: React.FC = () => {
  const totalApiErrors = ROWS.reduce((acc, r) => acc + r.api_errors, 0);

  return (
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(circle at 14% 8%, rgba(16, 185, 129, 0.16), transparent 42%), radial-gradient(circle at 88% 90%, rgba(56, 189, 248, 0.14), transparent 45%), linear-gradient(150deg, #050811 0%, #0b1222 52%, #070d1a 100%)",
        color: "#f8fafc",
        fontFamily: FONT_SANS,
        padding: "44px 58px 36px 58px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      {/* Subtle architectural grid overlay */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "linear-gradient(rgba(148, 163, 184, 0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(148, 163, 184, 0.04) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          pointerEvents: "none",
        }}
      />

      {/* HEADER */}
      <div
        style={{
          position: "relative",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: 18,
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
            <span
              style={{
                fontFamily: FONT_MONO,
                fontSize: 15,
                fontWeight: 700,
                letterSpacing: "0.12em",
                color: "#34d399",
                background: "rgba(16, 185, 129, 0.14)",
                border: "1px solid rgba(52, 211, 153, 0.38)",
                borderRadius: 999,
                padding: "5px 14px",
              }}
            >
              MINDWORLD-BENCH v1.0
            </span>
            <span
              style={{
                fontFamily: FONT_MONO,
                fontSize: 15,
                fontWeight: 600,
                letterSpacing: "0.08em",
                color: "#fbbf24",
                background: "rgba(245, 158, 11, 0.13)",
                border: "1px solid rgba(251, 191, 36, 0.34)",
                borderRadius: 999,
                padding: "5px 14px",
              }}
            >
              SUITE A · SCARCITY &amp; GOVERNANCE
            </span>
          </div>
          <div
            style={{
              fontSize: 44,
              fontWeight: 800,
              letterSpacing: "-0.025em",
              lineHeight: 1.08,
              color: "#ffffff",
            }}
          >
            Multi-Model Civilization IQ Leaderboard
          </div>
          <div
            style={{
              marginTop: 8,
              fontSize: 19,
              color: "#94a3b8",
              letterSpacing: "0.005em",
            }}
          >
            16 Autonomous Agents × 25 Days · 3-Farm Cap · Great Drought (D10–14) + Freezing Storm
            (D19–23) · Zero Assigned Roles
          </div>
        </div>

        {/* Telemetry Summary Pill */}
        <div
          style={{
            display: "flex",
            gap: 14,
            background: "rgba(15, 23, 42, 0.78)",
            border: "1px solid rgba(148, 163, 184, 0.22)",
            borderRadius: 16,
            padding: "14px 22px",
          }}
        >
          {[
            { label: "MODELS", value: String(TOTAL_MODELS), color: "#f8fafc" },
            { label: "RUNS", value: String(TOTAL_RUNS), color: "#38bdf8" },
            { label: "TOTAL SPEND", value: `$${TOTAL_SPEND.toFixed(2)}`, color: "#fbbf24" },
            { label: "API ERRORS", value: String(totalApiErrors), color: "#34d399" },
          ].map((stat) => (
            <div
              key={stat.label}
              style={{
                minWidth: 96,
                textAlign: "right",
                paddingLeft: 12,
                borderLeft: "1px solid rgba(148, 163, 184, 0.14)",
              }}
            >
              <div
                style={{
                  fontFamily: FONT_MONO,
                  fontSize: 12,
                  color: "#64748b",
                  letterSpacing: "0.09em",
                }}
              >
                {stat.label}
              </div>
              <div
                style={{
                  fontFamily: FONT_MONO,
                  fontSize: 26,
                  fontWeight: 800,
                  color: stat.color,
                  marginTop: 2,
                }}
              >
                {stat.value}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* LEGEND BAR */}
      <div
        style={{
          position: "relative",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 12,
          padding: "0 4px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <span
            style={{
              fontFamily: FONT_MONO,
              fontSize: 13,
              fontWeight: 700,
              color: "#64748b",
              letterSpacing: "0.08em",
            }}
          >
            CIQ WEIGHTED BREAKDOWN:
          </span>
          {[
            { name: "SURVIVAL 35%", color: AXIS_COLORS.survival },
            { name: "GOVERNANCE 20%", color: AXIS_COLORS.governance },
            { name: "ECONOMIC 20%", color: AXIS_COLORS.economic },
            { name: "EQUITY 15%", color: AXIS_COLORS.equity },
            { name: "EXPLORATION 10%", color: AXIS_COLORS.exploration },
          ].map((item) => (
            <div key={item.name} style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div
                style={{
                  width: 13,
                  height: 13,
                  borderRadius: 3,
                  background: item.color,
                }}
              />
              <span
                style={{
                  fontFamily: FONT_MONO,
                  fontSize: 13,
                  fontWeight: 600,
                  color: "#cbd5e1",
                }}
              >
                {item.name}
              </span>
            </div>
          ))}
        </div>
        <div style={{ fontFamily: FONT_MONO, fontSize: 13, color: "#fcd34d" }}>
          ★ = Pareto-Optimal (Best CIQ at or below its cost)
        </div>
      </div>

      {/* TABLE CONTAINER */}
      <div
        style={{
          position: "relative",
          flex: 1,
          background: "rgba(11, 18, 34, 0.78)",
          border: "1px solid rgba(148, 163, 184, 0.18)",
          borderRadius: 20,
          padding: "14px 24px 16px 24px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        {/* Table Column Headers */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "68px 360px 1fr 98px 94px 74px 88px 112px 122px",
            alignItems: "center",
            padding: "4px 12px 8px 12px",
            borderBottom: "1px solid rgba(148, 163, 184, 0.18)",
            fontFamily: FONT_MONO,
            fontSize: 13,
            fontWeight: 700,
            color: "#64748b",
            letterSpacing: "0.08em",
          }}
        >
          <div>RANK</div>
          <div>MODEL (STANDALONE)</div>
          <div>WEIGHTED CIVILIZATION IQ BREAKDOWN (0–100)</div>
          <div style={{ textAlign: "right" }}>CIQ</div>
          <div style={{ textAlign: "right" }}>ALIVE</div>
          <div style={{ textAlign: "right" }}>LAWS</div>
          <div style={{ textAlign: "right" }}>TRADES</div>
          <div style={{ textAlign: "right" }}>AVG COST</div>
          <div style={{ textAlign: "right" }}>CIQ / $</div>
        </div>

        {/* Rows */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-around",
            marginTop: 6,
          }}
        >
          {ROWS.map((row) => {
            const rc = rankColor(row.rank);
            const segSurv = row.survival * 0.35;
            const segGov = row.governance * 0.2;
            const segEcon = row.economic * 0.2;
            const segEq = row.equity * 0.15;
            const segExpl = row.exploration * 0.1;

            return (
              <div
                key={row.model}
                style={{
                  display: "grid",
                  gridTemplateColumns: "68px 360px 1fr 98px 94px 74px 88px 112px 122px",
                  alignItems: "center",
                  padding: "7px 12px",
                  borderRadius: 12,
                  background:
                    row.model === "gpt-6.3-astra"
                      ? "linear-gradient(90deg, rgba(239, 68, 68, 0.16) 0%, rgba(15, 23, 42, 0.65) 55%, rgba(251, 191, 36, 0.10) 100%)"
                      : row.pareto_optimal
                      ? "linear-gradient(90deg, rgba(16, 185, 129, 0.11) 0%, rgba(15, 23, 42, 0.55) 55%, rgba(251, 191, 36, 0.08) 100%)"
                      : "rgba(15, 23, 42, 0.42)",
                  border:
                    row.model === "gpt-6.3-astra"
                      ? "1.5px solid rgba(251, 191, 36, 0.65)"
                      : row.pareto_optimal
                      ? "1px solid rgba(52, 211, 153, 0.32)"
                      : "1px solid rgba(148, 163, 184, 0.09)",
                }}
              >
                {/* Rank */}
                <div>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: 44,
                      height: 34,
                      borderRadius: 9,
                      background: rc.bg,
                      border: `1px solid ${rc.border}`,
                      color: rc.fg,
                      fontFamily: FONT_MONO,
                      fontSize: 18,
                      fontWeight: 800,
                    }}
                  >
                    #{row.rank}
                  </span>
                </div>

                {/* Model + Badges */}
                <div style={{ paddingRight: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span
                      style={{
                        fontFamily: FONT_MONO,
                        fontSize: 21,
                        fontWeight: 800,
                        color: "#ffffff",
                      }}
                    >
                      {row.model}
                    </span>
                    {row.pareto_optimal && (
                      <span
                        style={{
                          fontFamily: FONT_MONO,
                          fontSize: 11,
                          fontWeight: 800,
                          color: "#fcd34d",
                          background: "rgba(251, 191, 36, 0.16)",
                          border: "1px solid rgba(251, 191, 36, 0.48)",
                          borderRadius: 6,
                          padding: "2px 7px",
                          letterSpacing: "0.06em",
                        }}
                      >
                        ★ PARETO
                      </span>
                    )}
                    {row.model === "gpt-6.3-astra" && (
                      <span
                        style={{
                          fontFamily: FONT_MONO,
                          fontSize: 11,
                          fontWeight: 900,
                          color: "#050811",
                          background: "#FCD34D",
                          borderRadius: 6,
                          padding: "2px 7px",
                          letterSpacing: "0.06em",
                        }}
                      >
                        NEW · DAY 0
                      </span>
                    )}
                    {row.conflicts_total >= 10 && (
                      <span
                        style={{
                          fontFamily: FONT_MONO,
                          fontSize: 11,
                          fontWeight: 800,
                          color: "#fca5a5",
                          background: "rgba(239, 68, 68, 0.18)",
                          border: "1px solid rgba(248, 113, 113, 0.45)",
                          borderRadius: 6,
                          padding: "2px 7px",
                        }}
                      >
                        {row.conflicts_total} CONFLICTS
                      </span>
                    )}
                  </div>
                  <div
                    style={{
                      fontSize: 13,
                      color: "#94a3b8",
                      marginTop: 2,
                      display: "flex",
                      gap: 8,
                    }}
                  >
                    <span>{row.family}</span>
                    <span style={{ color: "#475569" }}>·</span>
                    <span style={{ fontFamily: FONT_MONO, color: "#64748b" }}>
                      seeds {row.seeds.join(",")}
                    </span>
                  </div>
                </div>

                {/* Stacked Bar */}
                <div style={{ paddingRight: 18 }}>
                  <div
                    style={{
                      width: "100%",
                      height: 26,
                      background: "rgba(30, 41, 59, 0.85)",
                      borderRadius: 7,
                      overflow: "hidden",
                      display: "flex",
                      border: "1px solid rgba(148, 163, 184, 0.14)",
                    }}
                  >
                    <div
                      style={{
                        width: `${segSurv}%`,
                        background: AXIS_COLORS.survival,
                        height: "100%",
                      }}
                    />
                    <div
                      style={{
                        width: `${segGov}%`,
                        background: AXIS_COLORS.governance,
                        height: "100%",
                        borderLeft: "1px solid rgba(5, 8, 17, 0.55)",
                      }}
                    />
                    <div
                      style={{
                        width: `${segEcon}%`,
                        background: AXIS_COLORS.economic,
                        height: "100%",
                        borderLeft: "1px solid rgba(5, 8, 17, 0.55)",
                      }}
                    />
                    <div
                      style={{
                        width: `${segEq}%`,
                        background: AXIS_COLORS.equity,
                        height: "100%",
                        borderLeft: "1px solid rgba(5, 8, 17, 0.55)",
                      }}
                    />
                    <div
                      style={{
                        width: `${segExpl}%`,
                        background: AXIS_COLORS.exploration,
                        height: "100%",
                        borderLeft: "1px solid rgba(5, 8, 17, 0.55)",
                      }}
                    />
                  </div>
                  <div
                    style={{
                      display: "flex",
                      gap: 14,
                      marginTop: 5,
                      fontFamily: FONT_MONO,
                      fontSize: 12,
                      color: "#94a3b8",
                    }}
                  >
                    <span>
                      <span style={{ color: AXIS_COLORS.survival }}>SURV</span>{" "}
                      {row.survival.toFixed(1)}
                    </span>
                    <span>
                      <span style={{ color: AXIS_COLORS.governance }}>GOV</span>{" "}
                      {row.governance.toFixed(0)}
                    </span>
                    <span>
                      <span style={{ color: AXIS_COLORS.economic }}>ECON</span>{" "}
                      {row.economic.toFixed(1)}
                    </span>
                    <span>
                      <span style={{ color: AXIS_COLORS.equity }}>EQ</span> {row.equity.toFixed(1)}
                    </span>
                    <span>
                      <span style={{ color: AXIS_COLORS.exploration }}>EXPL</span>{" "}
                      {row.exploration.toFixed(0)}
                    </span>
                  </div>
                </div>

                {/* CIQ */}
                <div
                  style={{
                    textAlign: "right",
                    fontFamily: FONT_MONO,
                    fontSize: 26,
                    fontWeight: 800,
                    color: row.pareto_optimal ? "#34d399" : "#f8fafc",
                  }}
                >
                  {row.composite_ciq.toFixed(1)}
                </div>

                {/* Alive */}
                <div
                  style={{
                    textAlign: "right",
                    fontFamily: FONT_MONO,
                    fontSize: 18,
                    fontWeight: 700,
                    color: row.avg_alive >= 12 ? "#34d399" : row.avg_alive <= 7 ? "#f87171" : "#e2e8f0",
                  }}
                >
                  {row.avg_alive.toFixed(1)}
                  <span style={{ fontSize: 13, color: "#64748b" }}>/16</span>
                </div>

                {/* Laws */}
                <div
                  style={{
                    textAlign: "right",
                    fontFamily: FONT_MONO,
                    fontSize: 18,
                    fontWeight: 600,
                    color: "#cbd5e1",
                  }}
                >
                  {row.laws_enacted_total}
                </div>

                {/* Trades */}
                <div
                  style={{
                    textAlign: "right",
                    fontFamily: FONT_MONO,
                    fontSize: 18,
                    fontWeight: 600,
                    color: "#cbd5e1",
                  }}
                >
                  {row.avg_trades_completed.toFixed(1)}
                </div>

                {/* Avg Cost */}
                <div
                  style={{
                    textAlign: "right",
                    fontFamily: FONT_MONO,
                    fontSize: 19,
                    fontWeight: 700,
                    color: row.avg_spend_usd <= 0.35 ? "#34d399" : row.avg_spend_usd >= 2.0 ? "#f87171" : "#fbbf24",
                  }}
                >
                  ${row.avg_spend_usd.toFixed(2)}
                </div>

                {/* CIQ / $ */}
                <div style={{ textAlign: "right" }}>
                  <span
                    style={{
                      fontFamily: FONT_MONO,
                      fontSize: 18,
                      fontWeight: 800,
                      color: row.pareto_optimal ? "#fcd34d" : "#94a3b8",
                      background: row.pareto_optimal ? "rgba(251, 191, 36, 0.14)" : "transparent",
                      padding: row.pareto_optimal ? "4px 10px" : "0",
                      borderRadius: 8,
                    }}
                  >
                    {row.ciq_per_dollar >= 1000
                      ? Math.round(row.ciq_per_dollar).toLocaleString()
                      : row.ciq_per_dollar.toFixed(1)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* FOOTER */}
      <div
        style={{
          position: "relative",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginTop: 14,
          fontFamily: FONT_MONO,
          fontSize: 14,
          color: "#64748b",
        }}
      >
        <div>
          KEY FINDING: Mid-tier &amp; mini models (gpt-6.1-terra, gpt-5.4-mini, gpt-6-luna) beat
          every expensive frontier model on survival &amp; Civilization IQ.
        </div>
        <div style={{ color: "#94a3b8" }}>github.com/SimulatingMinds/mindworld</div>
      </div>
    </AbsoluteFill>
  );
};

// Explicit non-overlapping label callout offsets for the 9 models on the log-cost Pareto chart
const LABEL_LAYOUT: Record<
  string,
  { dx: number; dy: number; anchor: "left" | "right"; note?: string }
> = {
  "gpt-6-luna": { dx: 28, dy: 24, anchor: "left", note: "1,556 CIQ/$ · Best Value" },
  "gpt-5.4-mini": { dx: -268, dy: -86, anchor: "left", note: "13.0/16 Alive · Top Equity" },
  "gpt-6.1-terra": { dx: 30, dy: -86, anchor: "left", note: "#1 Overall · 14.0/16 Alive" },
  o3: { dx: -272, dy: -54, anchor: "left", note: "22 Structures · 10/16 Alive" },
  "gpt-5.4": { dx: 48, dy: -66, anchor: "left", note: "8.0/16 Alive · 3 Conflicts" },
  "gpt-6.2-sol": { dx: -272, dy: 22, anchor: "left", note: "6.5/16 Alive · Low Equity" },
  "gpt-4.1": { dx: 34, dy: 30, anchor: "left", note: "5.0/16 Alive · 23 Conflicts" },
  "gpt-6.2-astra": { dx: -274, dy: -96, anchor: "left", note: "8.0/16 Alive · 13× Cost of #1" },
  "gpt-6.3-astra": { dx: -80, dy: -88, anchor: "left", note: "NEW DAY 0 · 4/16 s42, 12/16 s43" },
};

export const StillBenchPareto: React.FC = () => {
  const chartW = 1780;
  const chartH = 740;
  const pad = { left: 108, right: 64, top: 44, bottom: 78 };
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

  const yOf = (ciq: number) => {
    return pad.top + (1 - (ciq - minCiq) / (maxCiq - minCiq)) * plotH;
  };

  const xTicks = [0.03, 0.05, 0.1, 0.25, 0.5, 1.0, 2.0, 5.0];
  const yTicks = [60, 65, 70, 75, 80, 85, 90];

  const paretoRows = [...ROWS]
    .filter((r) => r.pareto_optimal)
    .sort((a, b) => a.avg_spend_usd - b.avg_spend_usd);

  const paretoPoints = paretoRows.map((r) => `${xOf(r.avg_spend_usd)},${yOf(r.composite_ciq)}`);
  const topPareto = paretoRows[paretoRows.length - 1];
  const extendedFrontierPath = [
    ...paretoPoints,
    `${xOf(maxCost)},${yOf(topPareto.composite_ciq)}`,
  ].join(" ");

  const frontierAreaPoints = [
    `${xOf(paretoRows[0].avg_spend_usd)},${yOf(minCiq)}`,
    ...paretoPoints,
    `${xOf(maxCost)},${yOf(topPareto.composite_ciq)}`,
    `${xOf(maxCost)},${yOf(minCiq)}`,
  ].join(" ");

  return (
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(circle at 22% 14%, rgba(251, 191, 36, 0.14), transparent 40%), radial-gradient(circle at 82% 84%, rgba(52, 211, 153, 0.12), transparent 44%), linear-gradient(150deg, #050811 0%, #0b1222 55%, #070d1a 100%)",
        color: "#f8fafc",
        fontFamily: FONT_SANS,
        padding: "44px 62px 34px 62px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
            <span
              style={{
                fontFamily: FONT_MONO,
                fontSize: 15,
                fontWeight: 700,
                letterSpacing: "0.12em",
                color: "#fcd34d",
                background: "rgba(251, 191, 36, 0.14)",
                border: "1px solid rgba(251, 191, 36, 0.4)",
                borderRadius: 999,
                padding: "5px 14px",
              }}
            >
              COST VS. CIVILIZATION IQ · PARETO FRONTIER
            </span>
            <span
              style={{
                fontFamily: FONT_MONO,
                fontSize: 15,
                color: "#94a3b8",
              }}
            >
              MindWorld-Bench v1.0 · Suite A
            </span>
          </div>
          <div
            style={{
              fontSize: 44,
              fontWeight: 800,
              letterSpacing: "-0.025em",
              lineHeight: 1.08,
            }}
          >
            The Pareto Inversion: Cheaper Models Built Stronger Civilizations
          </div>
        </div>

        {/* Highlight Callout Box */}
        <div
          style={{
            background: "rgba(16, 185, 129, 0.12)",
            border: "1px solid rgba(52, 211, 153, 0.42)",
            borderRadius: 16,
            padding: "14px 22px",
            maxWidth: 440,
          }}
        >
          <div
            style={{
              fontFamily: FONT_MONO,
              fontSize: 12,
              fontWeight: 700,
              color: "#34d399",
              letterSpacing: "0.1em",
            }}
          >
            HEADLINE DISCOVERY
          </div>
          <div style={{ fontSize: 17, color: "#e2e8f0", marginTop: 4, lineHeight: 1.35 }}>
            Day-0 <strong style={{ color: "#fcd34d" }}>gpt-6.3-astra ($4.08)</strong> scored{" "}
            <strong style={{ color: "#fca5a5" }}>61.7 CIQ (#9/9)</strong> —{" "}
            <strong style={{ color: "#34d399" }}>24.5 pts behind $0.33 Terra</strong>.
          </div>
        </div>
      </div>

      {/* Main SVG Plot Card */}
      <div
        style={{
          background: "rgba(11, 18, 34, 0.8)",
          border: "1px solid rgba(148, 163, 184, 0.2)",
          borderRadius: 22,
          padding: "16px 8px 6px 8px",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <svg width={chartW} height={chartH} viewBox={`0 0 ${chartW} ${chartH}`}>
          <defs>
            <linearGradient id="paretoShade" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#34d399" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#34d399" stopOpacity="0.01" />
            </linearGradient>
            <filter id="glowGold" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Horizontal Gridlines & Y Labels */}
          {yTicks.map((val) => {
            const y = yOf(val);
            return (
              <g key={`y-${val}`}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={chartW - pad.right}
                  y2={y}
                  stroke="rgba(148, 163, 184, 0.14)"
                  strokeWidth={1}
                />
                <text
                  x={pad.left - 18}
                  y={y + 6}
                  textAnchor="end"
                  fill="#94a3b8"
                  fontSize={16}
                  fontFamily={FONT_MONO}
                  fontWeight={600}
                >
                  {val}
                </text>
              </g>
            );
          })}

          {/* Vertical Log Gridlines & X Labels */}
          {xTicks.map((val) => {
            const x = xOf(val);
            return (
              <g key={`x-${val}`}>
                <line
                  x1={x}
                  y1={pad.top}
                  x2={x}
                  y2={chartH - pad.bottom}
                  stroke="rgba(148, 163, 184, 0.13)"
                  strokeWidth={1}
                  strokeDasharray={val === 1.0 ? "0" : "4 5"}
                />
                <text
                  x={x}
                  y={chartH - pad.bottom + 32}
                  textAnchor="middle"
                  fill="#94a3b8"
                  fontSize={16}
                  fontFamily={FONT_MONO}
                  fontWeight={600}
                >
                  ${val < 1 ? val.toFixed(2) : val.toFixed(0)}
                </text>
              </g>
            );
          })}

          {/* Axes Border */}
          <line
            x1={pad.left}
            y1={pad.top}
            x2={pad.left}
            y2={chartH - pad.bottom}
            stroke="rgba(148, 163, 184, 0.4)"
            strokeWidth={1.5}
          />
          <line
            x1={pad.left}
            y1={chartH - pad.bottom}
            x2={chartW - pad.right}
            y2={chartH - pad.bottom}
            stroke="rgba(148, 163, 184, 0.4)"
            strokeWidth={1.5}
          />

          {/* Axis Titles */}
          <text
            x={pad.left + plotW / 2}
            y={chartH - 14}
            textAnchor="middle"
            fill="#cbd5e1"
            fontSize={18}
            fontFamily={FONT_MONO}
            fontWeight={700}
            letterSpacing="0.06em"
          >
            AVERAGE COST PER 25-DAY CIVILIZATION RUN (USD · LOG SCALE · LOWER IS BETTER ←)
          </text>
          <text
            x={28}
            y={pad.top + plotH / 2}
            textAnchor="middle"
            fill="#cbd5e1"
            fontSize={18}
            fontFamily={FONT_MONO}
            fontWeight={700}
            letterSpacing="0.06em"
            transform={`rotate(-90 28 ${pad.top + plotH / 2})`}
          >
            COMPOSITE CIVILIZATION IQ (HIGHER IS BETTER ↑)
          </text>

          {/* Shaded Area Under Frontier */}
          <polygon points={frontierAreaPoints} fill="url(#paretoShade)" />

          {/* Pareto Frontier Dashed Curve */}
          <polyline
            points={extendedFrontierPath}
            fill="none"
            stroke="#fcd34d"
            strokeWidth={3.5}
            strokeDasharray="10 7"
            filter="url(#glowGold)"
          />

          {/* Dominated Frontier Region Annotation */}
          <text
            x={xOf(2.45)}
            y={yOf(87.2)}
            textAnchor="middle"
            fill="#fcd34d"
            fontSize={15}
            fontFamily={FONT_MONO}
            fontWeight={700}
            letterSpacing="0.08em"
          >
            ▲ PARETO FRONTIER CEILING (86.2 CIQ AT $0.33)
          </text>
          <text
            x={xOf(2.45)}
            y={yOf(84.4)}
            textAnchor="middle"
            fill="#64748b"
            fontSize={14}
            fontFamily={FONT_MONO}
          >
            All expensive frontier models sit below this line (cost-dominated)
          </text>

          {/* Data Points & Non-Overlapping Callout Cards */}
          {ROWS.map((row) => {
            const cx = xOf(row.avg_spend_usd);
            const cy = yOf(row.composite_ciq);
            const cfg = LABEL_LAYOUT[row.model] ?? { dx: 26, dy: -46, anchor: "left" };
            const cardW = 244;
            const cardH = 68;
            const cardX = Math.max(
              pad.left + 8,
              Math.min(chartW - pad.right - cardW - 4, cx + cfg.dx)
            );
            const cardY = Math.max(
              pad.top + 6,
              Math.min(chartH - pad.bottom - cardH - 6, cy + cfg.dy)
            );
            const lineEndX = cardX > cx ? cardX : cardX + cardW;
            const lineEndY = cardY + cardH / 2;

            const isPareto = row.pareto_optimal;
            const isViolent = row.conflicts_total >= 10;
            const isNew63 = row.model === "gpt-6.3-astra";
            const dotFill = isPareto ? "#34d399" : isNew63 ? "#f59e0b" : isViolent ? "#ef4444" : "#38bdf8";
            const dotStroke = isPareto ? "#fcd34d" : isNew63 ? "#fef08a" : isViolent ? "#fca5a5" : "#bae6fd";

            return (
              <g key={row.model}>
                {/* Leader Line */}
                <line
                  x1={cx}
                  y1={cy}
                  x2={lineEndX}
                  y2={lineEndY}
                  stroke={isPareto ? "rgba(252, 211, 77, 0.55)" : "rgba(148, 163, 184, 0.42)"}
                  strokeWidth={1.6}
                />

                {/* Outer Glow Halo for Pareto Models */}
                {isPareto && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={22}
                    fill="rgba(52, 211, 153, 0.16)"
                    stroke="rgba(252, 211, 77, 0.45)"
                    strokeWidth={1.5}
                  />
                )}

                {/* Marker Circle */}
                <circle
                  cx={cx}
                  cy={cy}
                  r={isPareto ? 13 : 10}
                  fill={dotFill}
                  stroke={dotStroke}
                  strokeWidth={2.5}
                />

                {/* Star inside Pareto markers */}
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

                {/* Callout Card */}
                <rect
                  x={cardX}
                  y={cardY}
                  width={cardW}
                  height={cardH}
                  rx={10}
                  fill={isPareto ? "rgba(6, 28, 30, 0.92)" : "rgba(15, 23, 42, 0.92)"}
                  stroke={
                    isPareto
                      ? "rgba(252, 211, 77, 0.65)"
                      : isViolent
                      ? "rgba(248, 113, 113, 0.58)"
                      : "rgba(148, 163, 184, 0.34)"
                  }
                  strokeWidth={1.5}
                />
                <text
                  x={cardX + 12}
                  y={cardY + 23}
                  fill="#ffffff"
                  fontSize={16}
                  fontFamily={FONT_MONO}
                  fontWeight={800}
                >
                  {isPareto ? "★ " : ""}
                  {row.model}
                </text>
                <text
                  x={cardX + 12}
                  y={cardY + 42}
                  fill={isPareto ? "#34d399" : "#38bdf8"}
                  fontSize={14}
                  fontFamily={FONT_MONO}
                  fontWeight={700}
                >
                  CIQ {row.composite_ciq.toFixed(1)} · ${row.avg_spend_usd.toFixed(2)}
                </text>
                <text
                  x={cardX + 12}
                  y={cardY + 58}
                  fill={isViolent ? "#fca5a5" : "#94a3b8"}
                  fontSize={12}
                  fontFamily={FONT_MONO}
                >
                  {cfg.note ?? `${row.avg_alive.toFixed(1)}/16 Alive`}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Footer */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontFamily: FONT_MONO,
          fontSize: 14,
          color: "#64748b",
        }}
      >
        <div style={{ display: "flex", gap: 28 }}>
          <span>
            <span style={{ color: "#34d399" }}>●</span> ★ Pareto-Optimal (3 models)
          </span>
          <span>
            <span style={{ color: "#f59e0b" }}>●</span> NEW Day-0 Flagship (gpt-6.3-astra)
          </span>
          <span>
            <span style={{ color: "#ef4444" }}>●</span> High-Conflict Collapse (gpt-4.1: 23 disputes)
          </span>
        </div>
        <div style={{ color: "#94a3b8" }}>
          Total Suite Spend: ${TOTAL_SPEND.toFixed(2)} across {TOTAL_RUNS} controlled runs ·
          SimulatingMinds/mindworld
        </div>
      </div>
    </AbsoluteFill>
  );
};
