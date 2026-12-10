import React from "react";
import { spring, useVideoConfig } from "remotion";

interface EnvironmentRulesCardProps {
  mode: "setup" | "observing";
  localFrame: number;
}

const BIOMES = [
  { name: "Central River Basin", detail: "Starting valley · food, wood, stone", color: "#34D399" },
  { name: "Golden Plains", detail: "Sunlit eastern farmland · wheat & food", color: "#FBBF24" },
  { name: "Eastern Ore Highlands", detail: "Rocky mesas · rare ore & stone (no food!)", color: "#FB923C" },
  { name: "Western Timberlands", detail: "Dense conifer & oak forest · lumber", color: "#4ADE80" },
  { name: "Southern Harbor Delta", detail: "Coastal trade bay · fish, wood & docks", color: "#38BDF8" },
  { name: "Northern Alpine Peaks", detail: "Glacial lake & ridges · stone & ore", color: "#C4B5FD" },
];

const RULES = [
  {
    kicker: "STARTING INVENTORY",
    title: "4 Food · 2 Wood · 0 Buildings",
    body: "Every agent spawns equal on Day 1. Eat 1 food/night; 2 nights at 0 causes starvation.",
    color: "#38BDF8",
  },
  {
    kicker: "HARD LAND SCARCITY",
    title: "Only 4 Fertile Farms Max",
    body: "Across the entire continent, only 4 farmsteads can ever exist — locking 16 agents out.",
    color: "#FBBF24",
  },
  {
    kicker: "SHOCK 1 · DAYS 14–19",
    title: "The Great Drought",
    body: "All farms drop to 0 wheat/day and basin foraging collapses for six straight days.",
    color: "#F97316",
  },
  {
    kicker: "SHOCK 2 · DAYS 30–35",
    title: "The Freezing Storm",
    body: "Nightly food cost DOUBLES to 2 unless your region has a house or town hall shelter.",
    color: "#60A5FA",
  },
];

const PILLARS = [
  {
    num: "01",
    title: "ZERO ASSIGNED JOBS",
    body: "Nobody is told to be a farmer, trader, builder, leader, or thief.",
    color: "#38BDF8",
  },
  {
    num: "02",
    title: "ZERO SCRIPTED LAWS OR MONEY",
    body: "If trade rates, bridges, shelters, or laws appear, the agents invented them.",
    color: "#A78BFA",
  },
  {
    num: "03",
    title: "NO PRE-BAKED EXPECTATION",
    body: "Will they collapse into violence, hoard in silence, or build mutual aid? We just watch.",
    color: "#FBBF24",
  },
  {
    num: "04",
    title: "100% AUDITABLE CAUSAL TRACES",
    body: "Every turn logs PERCEIVED → PRIVATE THOUGHT → TOOL ACTION → OUTCOME.",
    color: "#34D399",
  },
];

/**
 * Fern / Veritasium environment blueprint & scientific observation stance overlay.
 */
export const EnvironmentRulesCard: React.FC<EnvironmentRulesCardProps> = ({
  mode,
  localFrame,
}) => {
  const { fps } = useVideoConfig();
  const headerIn = spring({ frame: localFrame, fps, config: { damping: 180 } });

  if (mode === "observing") {
    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          background:
            "radial-gradient(ellipse at center, rgba(6,10,20,0.68) 0%, rgba(6,10,20,0.88) 100%)",
          padding: "56px 96px 124px 96px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          fontFamily:
            '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
          color: "#F8FAFC",
        }}
      >
        <div
          style={{
            opacity: headerIn,
            transform: `translateY(${(1 - headerIn) * -18}px)`,
          }}
        >
          <div
            style={{
              display: "inline-block",
              background: "rgba(167, 139, 250, 0.18)",
              border: "1px solid rgba(196, 181, 253, 0.55)",
              borderRadius: 999,
              padding: "8px 22px",
              fontSize: 16,
              fontWeight: 900,
              letterSpacing: "0.2em",
              color: "#DDD6FE",
            }}
          >
            EXPERIMENTAL METHOD · PURE OBSERVATION
          </div>
          <div style={{ fontSize: 56, fontWeight: 900, marginTop: 14, lineHeight: 1.05 }}>
            No Script. No Expected Outcome.
          </div>
          <div style={{ fontSize: 23, color: "#CBD5E1", marginTop: 8 }}>
            We built the physics, pressed play, and recorded every single private thought for 45 days.
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 26 }}>
          {PILLARS.map((p, idx) => {
            const pop = spring({
              frame: localFrame,
              fps,
              delay: 10 + idx * 8,
              config: { damping: 180 },
            });
            return (
              <div
                key={p.num}
                style={{
                  background: "rgba(11, 16, 30, 0.9)",
                  borderLeft: `6px solid ${p.color}`,
                  borderTop: "1px solid rgba(148,163,184,0.2)",
                  borderRight: "1px solid rgba(148,163,184,0.18)",
                  borderBottom: "1px solid rgba(148,163,184,0.18)",
                  borderRadius: "0 18px 18px 0",
                  padding: "26px 30px",
                  opacity: pop,
                  transform: `translateX(${(1 - pop) * -24}px)`,
                }}
              >
                <div
                  style={{
                    fontSize: 15,
                    fontWeight: 900,
                    letterSpacing: "0.18em",
                    color: p.color,
                  }}
                >
                  {p.num} · {p.title}
                </div>
                <div style={{ fontSize: 24, fontWeight: 700, color: "#F1F5F9", marginTop: 10, lineHeight: 1.35 }}>
                  {p.body}
                </div>
              </div>
            );
          })}
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "center",
            fontSize: 20,
            fontWeight: 800,
            letterSpacing: "0.14em",
            color: "#94A3B8",
          }}
        >
          PERCEIVED STATE &nbsp;→&nbsp; PRIVATE THOUGHT &nbsp;→&nbsp; TOOL ACTION &nbsp;→&nbsp; WORLD OUTCOME
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        background:
          "radial-gradient(ellipse at center, rgba(6,10,20,0.62) 0%, rgba(6,10,20,0.88) 100%)",
        padding: "52px 84px 124px 84px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
        color: "#F8FAFC",
      }}
    >
      <div
        style={{
          opacity: headerIn,
          transform: `translateY(${(1 - headerIn) * -16}px)`,
        }}
      >
        <div
          style={{
            display: "inline-block",
            background: "rgba(52, 211, 153, 0.16)",
            border: "1px solid rgba(52, 211, 153, 0.55)",
            borderRadius: 999,
            padding: "7px 20px",
            fontSize: 15,
            fontWeight: 900,
            letterSpacing: "0.2em",
            color: "#6EE7B7",
          }}
        >
          WORLD SETUP · 240×240 SIX-BIOME 3D CONTINENT
        </div>
        <div style={{ fontSize: 50, fontWeight: 900, marginTop: 10, lineHeight: 1.05 }}>
          One Finite Continent. Four Rules of Survival.
        </div>
      </div>

      {/* Two-Column Layout: 6 Biomes + 4 Survival Rules */}
      <div style={{ display: "grid", gridTemplateColumns: "0.95fr 1.15fr", gap: 30 }}>
        {/* Left: 6 Biomes */}
        <div
          style={{
            background: "rgba(11, 16, 30, 0.88)",
            border: "1px solid rgba(56, 189, 248, 0.28)",
            borderRadius: 20,
            padding: "22px 26px",
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          <div style={{ fontSize: 16, fontWeight: 900, letterSpacing: "0.16em", color: "#7DD3FC" }}>
            6 DISCOVERABLE BIOMES (FOG OF WAR)
          </div>
          {BIOMES.map((b, idx) => {
            const pop = spring({ frame: localFrame, fps, delay: 6 + idx * 4, config: { damping: 180 } });
            return (
              <div
                key={b.name}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  background: "rgba(30, 41, 59, 0.72)",
                  borderLeft: `4px solid ${b.color}`,
                  borderRadius: "0 10px 10px 0",
                  padding: "10px 14px",
                  opacity: pop,
                }}
              >
                <span style={{ fontSize: 18, fontWeight: 800, color: "#F8FAFC" }}>{b.name}</span>
                <span style={{ fontSize: 15, color: "#CBD5E1", fontWeight: 600 }}>{b.detail}</span>
              </div>
            );
          })}
        </div>

        {/* Right: 4 Survival Constraints */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
          {RULES.map((r, idx) => {
            const pop = spring({ frame: localFrame, fps, delay: 14 + idx * 7, config: { damping: 180 } });
            return (
              <div
                key={r.title}
                style={{
                  background: "rgba(11, 16, 30, 0.92)",
                  border: `1px solid ${r.color}55`,
                  borderTop: `5px solid ${r.color}`,
                  borderRadius: 18,
                  padding: "20px 22px",
                  opacity: pop,
                  transform: `translateY(${(1 - pop) * 18}px)`,
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 900, letterSpacing: "0.16em", color: r.color }}>
                  {r.kicker}
                </div>
                <div style={{ fontSize: 24, fontWeight: 900, color: "#FFFFFF", marginTop: 6 }}>
                  {r.title}
                </div>
                <div style={{ fontSize: 17, color: "#CBD5E1", marginTop: 8, lineHeight: 1.38 }}>
                  {r.body}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
