import React from "react";
import { spring, useVideoConfig } from "remotion";
import { MetricsData } from "./timelineTypes";

interface AIArchitectureCardProps {
  metrics: MetricsData;
  localFrame: number;
}

/**
 * Fern / Veritasium glassmorphic infographic explaining the 3-Tier OpenAI GPT-6.2 Cognitive Router
 * (gpt-6.2-astra, gpt-6.2-sol, gpt-6-luna) powering the 20 free-will agents.
 */
export const AIArchitectureCard: React.FC<AIArchitectureCardProps> = ({
  metrics,
  localFrame,
}) => {
  const { fps } = useVideoConfig();

  const headerIn = spring({ frame: localFrame, fps, config: { damping: 180 } });

  const astra = metrics.router_breakdown["deep:gpt-6.2-astra"] || { calls: 0, usd: 0 };
  const sol = metrics.router_breakdown["deliberate:gpt-6.2-sol"] || { calls: 0, usd: 0 };
  const luna = metrics.router_breakdown["routine:gpt-6-luna"] || { calls: 0, usd: 0 };

  const tiers = [
    {
      badge: "TIER 3 · DEEP REASONING",
      model: "gpt-6.2-astra",
      color: "#A78BFA",
      bg: "rgba(167, 139, 250, 0.14)",
      role: "Crises, law proposals & votes, landmark planning, high-stakes survival",
      calls: astra.calls,
      usd: astra.usd,
      price: "$8 / $40 per 1M",
    },
    {
      badge: "TIER 2 · DELIBERATE STRATEGY",
      model: "gpt-6.2-sol",
      color: "#38BDF8",
      bg: "rgba(56, 189, 248, 0.14)",
      role: "Bilateral trading, exploration, shelter building & social diplomacy",
      calls: sol.calls,
      usd: sol.usd,
      price: "$2 / $10 per 1M",
    },
    {
      badge: "TIER 1 · ROUTINE AUTONOMY",
      model: "gpt-6-luna",
      color: "#34D399",
      bg: "rgba(52, 211, 153, 0.14)",
      role: "Calm foraging, daily navigation & low-stakes routine turns",
      calls: luna.calls,
      usd: luna.usd,
      price: "$0.10 / $0.50 per 1M",
    },
  ];

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        background:
          "radial-gradient(ellipse at center, rgba(6,10,20,0.72) 0%, rgba(6,10,20,0.88) 100%)",
        padding: "56px 88px 124px 88px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
        color: "#F8FAFC",
      }}
    >
      {/* Header */}
      <div
        style={{
          opacity: headerIn,
          transform: `translateY(${(1 - headerIn) * -18}px)`,
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            background: "rgba(56, 189, 248, 0.16)",
            border: "1px solid rgba(56, 189, 248, 0.55)",
            borderRadius: 999,
            padding: "8px 22px",
            fontSize: 16,
            fontWeight: 900,
            letterSpacing: "0.2em",
            color: "#7DD3FC",
          }}
        >
          THE BRAINS · OPENAI GPT-6.2 MULTI-TIER ROUTER
        </div>
        <div style={{ fontSize: 54, fontWeight: 900, marginTop: 12, lineHeight: 1.06 }}>
          Three GPT-6.2 Models. Routed Live By Stakes.
        </div>
        <div style={{ fontSize: 22, color: "#CBD5E1", marginTop: 8 }}>
          Every turn is dynamically routed between Luna, Sol, and Astra — with strict structured JSON outputs and prompt caching.
        </div>
      </div>

      {/* 3-Tier Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 28 }}>
        {tiers.map((t, idx) => {
          const pop = spring({
            frame: localFrame,
            fps,
            delay: 12 + idx * 10,
            config: { damping: 180 },
          });
          return (
            <div
              key={t.model}
              style={{
                background: "rgba(11, 16, 30, 0.92)",
                border: `1px solid ${t.color}55`,
                borderTop: `6px solid ${t.color}`,
                borderRadius: 20,
                padding: "28px 28px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                minHeight: 360,
                opacity: pop,
                transform: `translateY(${(1 - pop) * 28}px)`,
                boxShadow: "0 18px 46px rgba(0, 0, 0, 0.55)",
              }}
            >
              <div>
                <div
                  style={{
                    display: "inline-block",
                    background: t.bg,
                    color: t.color,
                    fontSize: 13,
                    fontWeight: 900,
                    letterSpacing: "0.16em",
                    padding: "5px 12px",
                    borderRadius: 8,
                  }}
                >
                  {t.badge}
                </div>
                <div
                  style={{
                    fontSize: 36,
                    fontWeight: 900,
                    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                    marginTop: 14,
                    color: "#FFFFFF",
                  }}
                >
                  {t.model}
                </div>
                <div
                  style={{
                    fontSize: 21,
                    color: "#CBD5E1",
                    lineHeight: 1.4,
                    marginTop: 14,
                  }}
                >
                  {t.role}
                </div>
              </div>

              <div
                style={{
                  borderTop: "1px solid rgba(148, 163, 184, 0.2)",
                  paddingTop: 18,
                  marginTop: 22,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                }}
              >
                <div>
                  <div style={{ fontSize: 13, color: "#94A3B8", fontWeight: 700 }}>
                    THIS RUN ({t.price})
                  </div>
                  <div
                    style={{
                      fontSize: 30,
                      fontWeight: 900,
                      color: t.color,
                      fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                      marginTop: 2,
                    }}
                  >
                    {t.calls} turns
                  </div>
                </div>
                <div
                  style={{
                    fontSize: 28,
                    fontWeight: 900,
                    color: "#F8FAFC",
                    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                  }}
                >
                  ${t.usd.toFixed(2)}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Summary Strip */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          background: "rgba(15, 23, 42, 0.9)",
          border: "1px solid rgba(56, 189, 248, 0.35)",
          borderRadius: 16,
          padding: "16px 28px",
          fontSize: 19,
          fontWeight: 800,
          letterSpacing: "0.08em",
        }}
      >
        <span style={{ color: "#E2E8F0" }}>
          20 AUTONOMOUS MINDS · ZERO SCRIPTED ROLES · {metrics.total_traces} LOGGED DECISIONS
        </span>
        <span
          style={{
            color: "#38BDF8",
            fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
          }}
        >
          TOTAL API COST: ${metrics.total_spend_usd.toFixed(2)}
        </span>
      </div>
    </div>
  );
};
