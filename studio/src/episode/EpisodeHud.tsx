import React from "react";
import { SimDaySnapshot } from "./timelineTypes";

interface EpisodeHudProps {
  daySnap: SimDaySnapshot;
  totalDays: number;
  initialAgents: number;
  mode: "mock" | "openai";
  regionsMappedCount: number;
}

export const EpisodeHud: React.FC<EpisodeHudProps> = ({
  daySnap,
  totalDays,
  initialAgents,
  mode,
  regionsMappedCount,
}) => {
  const enactedLaws = daySnap.institutions.filter((i) => i.status === "enacted");

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        padding: "42px 44px 40px 44px",
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
        color: "#F8FAFC",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      {/* Top Row */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        {/* Left Telemetry Panel */}
        <div
          style={{
            background: "rgba(11, 15, 25, 0.84)",
            border: "1px solid rgba(56, 189, 248, 0.36)",
            borderRadius: 18,
            padding: "18px 26px",
            minWidth: 380,
          }}
        >
          <div style={{ display: "flex", alignItems: "baseline", gap: 14 }}>
            <span style={{ fontSize: 44, fontWeight: 900, letterSpacing: "0.03em" }}>
              DAY {daySnap.day}
            </span>
            <span style={{ fontSize: 22, color: "#94A3B8", fontWeight: 600 }}>
              / {totalDays}
            </span>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(2, auto)",
              gap: "8px 26px",
              marginTop: 10,
              fontSize: 17,
              fontWeight: 600,
              color: "#CBD5E1",
            }}
          >
            <div>
              ALIVE{" "}
              <span style={{ color: "#38BDF8", fontWeight: 800 }}>
                {daySnap.alive_count}/{initialAgents}
              </span>
            </div>
            <div>
              STRUCTURES{" "}
              <span style={{ color: "#A78BFA", fontWeight: 800 }}>
                {daySnap.structures.length}
              </span>
            </div>
            <div>
              LAWS ENACTED{" "}
              <span style={{ color: "#34D399", fontWeight: 800 }}>
                {enactedLaws.length}
              </span>
            </div>
            <div>
              REGIONS{" "}
              <span style={{ color: "#FACC15", fontWeight: 800 }}>
                {regionsMappedCount}/6
              </span>
            </div>
          </div>
        </div>

        {/* Center Shock Alert Pill */}
        {daySnap.shock_event === "drought" && (
          <div
            style={{
              background: "rgba(180, 83, 9, 0.42)",
              border: "2px solid #F59E0B",
              borderRadius: 999,
              padding: "12px 28px",
              fontSize: 20,
              fontWeight: 900,
              letterSpacing: "0.08em",
              color: "#FEF3C7",
              boxShadow: "0 0 28px rgba(245, 158, 11, 0.55)",
            }}
          >
            ⚠ GREAT DROUGHT — FARMS DRY · FORAGING DEPLETED
          </div>
        )}
        {daySnap.shock_event === "storm" && (
          <div
            style={{
              background: "rgba(12, 74, 110, 0.52)",
              border: "2px solid #38BDF8",
              borderRadius: 999,
              padding: "12px 28px",
              fontSize: 20,
              fontWeight: 900,
              letterSpacing: "0.08em",
              color: "#E0F2FE",
              boxShadow: "0 0 28px rgba(56, 189, 248, 0.55)",
            }}
          >
            ❄ FREEZING STORM — 2 FOOD/NIGHT WITHOUT SHELTER
          </div>
        )}

        {/* Right Spend & Enacted Laws */}
        <div
          style={{
            background: "rgba(11, 15, 25, 0.84)",
            border: "1px solid rgba(167, 139, 250, 0.36)",
            borderRadius: 18,
            padding: "16px 24px",
            minWidth: 320,
            maxWidth: 400,
          }}
        >
          <div
            style={{
              fontSize: 12,
              letterSpacing: "0.16em",
              color: "#94A3B8",
              fontWeight: 700,
            }}
          >
            {mode === "mock" ? "GPT-6.2 ROUTER (MOCK PREVIEW)" : "LIVE GPT-6.2 ROUTER SPEND"}
          </div>
          <div
            style={{
              fontSize: 34,
              fontWeight: 800,
              color: "#38BDF8",
              fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
              marginTop: 2,
            }}
          >
            ${daySnap.cumulative_spend_usd.toFixed(2)}
          </div>
          {enactedLaws.length > 0 && (
            <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 4 }}>
              <div style={{ fontSize: 11, letterSpacing: "0.14em", color: "#34D399", fontWeight: 700 }}>
                ACTIVE SELF-INVENTED LAWS
              </div>
              {enactedLaws.slice(-2).map((law) => (
                <div
                  key={law.id}
                  style={{
                    fontSize: 14,
                    color: "#E2E8F0",
                    background: "rgba(52, 211, 153, 0.12)",
                    borderLeft: "3px solid #34D399",
                    padding: "4px 10px",
                    borderRadius: "0 6px 6px 0",
                  }}
                >
                  {law.title}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Brand Stamp */}
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <div
          style={{
            background: "rgba(11, 15, 25, 0.78)",
            border: "1px solid rgba(56, 189, 248, 0.3)",
            borderRadius: 12,
            padding: "10px 18px",
            fontSize: 15,
            fontWeight: 800,
            letterSpacing: "0.18em",
            color: "#38BDF8",
          }}
        >
          SIMULATING MINDS · MINDWORLD
        </div>
      </div>
    </div>
  );
};
