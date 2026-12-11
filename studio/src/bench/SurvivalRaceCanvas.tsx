import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { FONT_MONO, FONT_SANS, RaceModelTrack } from "./benchTypes";

interface SurvivalRaceCanvasProps {
  models: RaceModelTrack[];
  dayFloat: number; // smooth float from 1.0 to 25.0
  layout?: "landscape" | "vertical";
  title?: string;
  subtitle?: string;
  highlightModel?: string;
  showFinalPodiumBadge?: boolean;
}

/**
 * Primer-style Live 8-Model Civilization Survival Arena.
 * Renders all 8 models racing Day 1 -> 25 with 16 individual citizen dots per model,
 * live red death bursts, Drought heatwave & Freezing Storm washes, smooth live rank sorting,
 * and live spend / structure / conflict telemetry.
 */
export const SurvivalRaceCanvas: React.FC<SurvivalRaceCanvasProps> = ({
  models,
  dayFloat,
  layout = "landscape",
  title = "LIVE 8-MODEL CIVILIZATION RACE",
  subtitle = "16 Free-Will Citizens Per Model · Identical World · Real API Spend",
  highlightModel,
  showFinalPodiumBadge = false,
}) => {
  const frame = useCurrentFrame();
  const isVert = layout === "vertical";

  const clampedDay = Math.max(1, Math.min(25, dayFloat));
  const dayIdx = Math.min(24, Math.max(0, Math.floor(clampedDay) - 1));
  const dayFrac = clampedDay - Math.floor(clampedDay);
  const displayDay = Math.min(25, Math.max(1, Math.floor(clampedDay)));

  const isDrought = displayDay >= 10 && displayDay <= 14;
  const isStorm = displayDay >= 19 && displayDay <= 23;

  // Compute live sort order (by alive DESC, then structures DESC, then lower cost)
  const rankedNow = [...models].map((m) => {
    const snap = m.days[Math.min(dayIdx, m.days.length - 1)];
    const prevSnap = m.days[Math.max(0, dayIdx - 1)];
    return { m, snap, prevSnap };
  });

  const sortedIds = [...rankedNow]
    .sort((a, b) => {
      if (b.snap.alive !== a.snap.alive) return b.snap.alive - a.snap.alive;
      if (b.snap.laws !== a.snap.laws) return b.snap.laws - a.snap.laws;
      if (b.snap.structures !== a.snap.structures) return b.snap.structures - a.snap.structures;
      return a.m.avgSpendUsd - b.m.avgSpendUsd;
    })
    .map((x) => x.m.model);

  const isNine = models.length >= 9;
  const rowHeight = isVert ? (isNine ? 114 : 128) : isNine ? 78 : 88;
  const rowGap = isVert ? (isNine ? 9 : 12) : isNine ? 7 : 10;

  // Ambient crisis wash opacity
  const droughtIntensity = isDrought
    ? 0.24 + 0.08 * Math.sin(frame * 0.22)
    : 0;
  const stormIntensity = isStorm
    ? 0.24 + 0.08 * Math.sin(frame * 0.26)
    : 0;

  return (
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(circle at 18% 10%, rgba(16, 185, 129, 0.14), transparent 44%), radial-gradient(circle at 86% 88%, rgba(56, 189, 248, 0.12), transparent 46%), linear-gradient(155deg, #050811 0%, #0a1222 52%, #060b16 100%)",
        color: "#F8FAFC",
        fontFamily: FONT_SANS,
        padding: isVert ? "54px 36px 340px 36px" : "34px 54px 118px 54px",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      {/* Crisis Atmospheric Wash */}
      {isDrought && (
        <AbsoluteFill
          style={{
            background: `radial-gradient(circle at 50% 45%, rgba(245, 158, 11, ${droughtIntensity * 0.5}), rgba(220, 38, 38, ${droughtIntensity}))`,
            pointerEvents: "none",
          }}
        />
      )}
      {isStorm && (
        <AbsoluteFill
          style={{
            background: `radial-gradient(circle at 50% 45%, rgba(56, 189, 248, ${stormIntensity * 0.45}), rgba(30, 64, 175, ${stormIntensity}))`,
            pointerEvents: "none",
          }}
        />
      )}

      {/* Subtle blueprint grid */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "linear-gradient(rgba(148,163,184,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.04) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          pointerEvents: "none",
        }}
      />

      {/* TOP HEADER + DAY TIMELINE */}
      <div
        style={{
          position: "relative",
          display: "flex",
          flexDirection: isVert ? "column" : "row",
          justifyContent: "space-between",
          alignItems: isVert ? "stretch" : "center",
          gap: isVert ? 14 : 24,
          marginBottom: isVert ? 18 : 16,
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span
              style={{
                fontFamily: FONT_MONO,
                fontSize: isVert ? 17 : 14,
                fontWeight: 800,
                letterSpacing: "0.1em",
                color: isDrought ? "#FBBF24" : isStorm ? "#38BDF8" : "#34D399",
                background: isDrought
                  ? "rgba(245,158,11,0.18)"
                  : isStorm
                  ? "rgba(56,189,248,0.18)"
                  : "rgba(16,185,129,0.16)",
                border: `1px solid ${
                  isDrought ? "#FBBF2488" : isStorm ? "#38BDF888" : "#34D39988"
                }`,
                borderRadius: 999,
                padding: "5px 14px",
              }}
            >
              {isDrought
                ? "⚠ GREAT DROUGHT · FARMS = 0"
                : isStorm
                ? "❄ FREEZING STORM · 2× FOOD COST"
                : "MINDWORLD-BENCH · SUITE A"}
            </span>
            {showFinalPodiumBadge && displayDay >= 24 && (
              <span
                style={{
                  fontFamily: FONT_MONO,
                  fontSize: isVert ? 15 : 13,
                  fontWeight: 800,
                  color: "#FCD34D",
                  background: "rgba(251,191,36,0.16)",
                  border: "1px solid rgba(251,191,36,0.45)",
                  borderRadius: 999,
                  padding: "5px 12px",
                }}
              >
                ★ CHEAP MODELS SWEPT TOP 3
              </span>
            )}
          </div>
          <div
            style={{
              fontSize: isVert ? 40 : 38,
              fontWeight: 900,
              letterSpacing: "-0.025em",
              marginTop: 8,
              lineHeight: 1.05,
            }}
          >
            {title}
          </div>
          {!isVert && (
            <div style={{ fontSize: 16, color: "#94A3B8", marginTop: 4 }}>{subtitle}</div>
          )}
        </div>

        {/* LIVE DAY CLOCK + 25-DAY PROGRESS BAR */}
        <div
          style={{
            background: "rgba(15, 23, 42, 0.85)",
            border: `1px solid ${
              isDrought
                ? "rgba(251,191,36,0.55)"
                : isStorm
                ? "rgba(56,189,248,0.55)"
                : "rgba(148,163,184,0.25)"
            }`,
            borderRadius: 16,
            padding: isVert ? "14px 20px" : "12px 22px",
            minWidth: isVert ? "100%" : 380,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
              fontFamily: FONT_MONO,
            }}
          >
            <span style={{ fontSize: isVert ? 34 : 32, fontWeight: 900, color: "#FFFFFF" }}>
              DAY {String(displayDay).padStart(2, "0")}
              <span style={{ fontSize: 18, color: "#64748B" }}>/25</span>
            </span>
            <span
              style={{
                fontSize: 14,
                fontWeight: 700,
                color: isDrought ? "#FBBF24" : isStorm ? "#38BDF8" : "#94A3B8",
              }}
            >
              {isDrought
                ? "DROUGHT (D10–14)"
                : isStorm
                ? "STORM (D19–23)"
                : displayDay < 10
                ? "EARLY EXPANSION"
                : displayDay < 19
                ? "POST-FAMINE RECOVERY"
                : "FINAL SURVIVAL"}
            </span>
          </div>

          {/* 25-day segmented bar with Drought (10-14) & Storm (19-23) zones marked */}
          <div
            style={{
              position: "relative",
              height: 12,
              background: "rgba(30, 41, 59, 0.9)",
              borderRadius: 6,
              overflow: "hidden",
              marginTop: 10,
            }}
          >
            {/* Drought zone marker */}
            <div
              style={{
                position: "absolute",
                left: `${(9 / 25) * 100}%`,
                width: `${(5 / 25) * 100}%`,
                top: 0,
                bottom: 0,
                background: "rgba(245, 158, 11, 0.35)",
              }}
            />
            {/* Storm zone marker */}
            <div
              style={{
                position: "absolute",
                left: `${(18 / 25) * 100}%`,
                width: `${(5 / 25) * 100}%`,
                top: 0,
                bottom: 0,
                background: "rgba(56, 189, 248, 0.35)",
              }}
            />
            {/* Current progress fill */}
            <div
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                bottom: 0,
                width: `${(clampedDay / 25) * 100}%`,
                background: isDrought
                  ? "linear-gradient(90deg, #34D399, #F59E0B)"
                  : isStorm
                  ? "linear-gradient(90deg, #34D399, #F59E0B, #38BDF8)"
                  : "linear-gradient(90deg, #10B981, #34D399)",
                borderRadius: 6,
              }}
            />
          </div>
        </div>
      </div>

      {/* 8 LIVE MODEL LANES */}
      <div
        style={{
          position: "relative",
          flex: 1,
          minHeight: (rowHeight + rowGap) * 8,
        }}
      >
        {rankedNow.map(({ m, snap }) => {
          const liveRank = sortedIds.indexOf(m.model);
          const yPos = liveRank * (rowHeight + rowGap);
          const isHighlighted = highlightModel === m.model;
          const isViolent = snap.conflictsCum > 0;
          const alivePct = (snap.alive / 16) * 100;
          const deathsThisDay = snap.citizens.filter((c) => c.diedToday).length;
          const deathFlash =
            deathsThisDay > 0
              ? interpolate(dayFrac, [0, 0.45, 1], [1, 0.5, 0], {
                  easing: Easing.out(Easing.quad),
                })
              : 0;

          const borderColor =
            deathFlash > 0.25
              ? `rgba(239, 68, 68, ${0.45 + deathFlash * 0.5})`
              : isHighlighted
              ? "rgba(252, 211, 77, 0.85)"
              : m.paretoOptimal
              ? "rgba(52, 211, 153, 0.36)"
              : "rgba(148, 163, 184, 0.14)";

          const bgGrad =
            deathFlash > 0.2
              ? `linear-gradient(90deg, rgba(220, 38, 38, ${0.28 * deathFlash}) 0%, rgba(15, 23, 42, 0.86) 65%)`
              : m.paretoOptimal
              ? "linear-gradient(90deg, rgba(16, 185, 129, 0.14) 0%, rgba(15, 23, 42, 0.82) 70%)"
              : "rgba(15, 23, 42, 0.78)";

          return (
            <div
              key={m.model}
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                top: yPos,
                height: rowHeight,
                borderRadius: 15,
                background: bgGrad,
                border: `1.5px solid ${borderColor}`,
                padding: isVert ? "10px 18px" : "10px 22px",
                display: "flex",
                flexDirection: isVert ? "column" : "row",
                justifyContent: "space-between",
                alignItems: isVert ? "stretch" : "center",
                gap: isVert ? 8 : 20,
                boxShadow:
                  deathFlash > 0.25
                    ? "0 0 26px rgba(239, 68, 68, 0.35)"
                    : "0 6px 18px rgba(0,0,0,0.35)",
              }}
            >
              {/* TOP / LEFT: Rank + Model Name + Price + Conflict Alert */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  minWidth: isVert ? "100%" : 345,
                  gap: 12,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div
                    style={{
                      width: 38,
                      height: 32,
                      borderRadius: 8,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontFamily: FONT_MONO,
                      fontSize: 17,
                      fontWeight: 900,
                      background:
                        liveRank === 0
                          ? "rgba(251,191,36,0.22)"
                          : liveRank < 3
                          ? "rgba(52,211,153,0.18)"
                          : "rgba(51,65,85,0.45)",
                      color:
                        liveRank === 0
                          ? "#FCD34D"
                          : liveRank < 3
                          ? "#34D399"
                          : "#94A3B8",
                    }}
                  >
                    #{liveRank + 1}
                  </div>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span
                        style={{
                          fontFamily: FONT_MONO,
                          fontSize: isVert ? 23 : 21,
                          fontWeight: 900,
                          color: "#FFFFFF",
                        }}
                      >
                        {m.model}
                      </span>
                      <span
                        style={{
                          fontFamily: FONT_MONO,
                          fontSize: isVert ? 15 : 14,
                          fontWeight: 800,
                          padding: "2px 8px",
                          borderRadius: 6,
                          background:
                            m.avgSpendUsd <= 0.35
                              ? "rgba(16,185,129,0.22)"
                              : m.avgSpendUsd >= 2.0
                              ? "rgba(239,68,68,0.24)"
                              : "rgba(245,158,11,0.2)",
                          color:
                            m.avgSpendUsd <= 0.35
                              ? "#34D399"
                              : m.avgSpendUsd >= 2.0
                              ? "#FCA5A5"
                              : "#FBBF24",
                        }}
                      >
                        ${m.avgSpendUsd.toFixed(2)}
                      </span>
                      {m.model === "gpt-6.3-astra" && (
                        <span
                          style={{
                            fontFamily: FONT_MONO,
                            fontSize: 12,
                            fontWeight: 900,
                            padding: "2px 8px",
                            borderRadius: 6,
                            background: "#FCD34D",
                            color: "#050811",
                            letterSpacing: "0.06em",
                          }}
                        >
                          NEW · DAY 0
                        </span>
                      )}
                      {isViolent && (
                        <span
                          style={{
                            fontFamily: FONT_MONO,
                            fontSize: 12,
                            fontWeight: 900,
                            padding: "2px 8px",
                            borderRadius: 6,
                            background: "rgba(239, 68, 68, 0.28)",
                            border: "1px solid rgba(248, 113, 113, 0.7)",
                            color: "#FECACA",
                          }}
                        >
                          ⚠ {snap.conflictsCum} {snap.conflictsCum === 1 ? "ATTACK" : "ATTACKS"}
                        </span>
                      )}
                    </div>
                    {!isVert && (
                      <div
                        style={{
                          fontFamily: FONT_MONO,
                          fontSize: 12,
                          color: "#64748B",
                          marginTop: 2,
                        }}
                      >
                        {snap.structures} structs · {snap.laws} laws · live ${snap.spendUsd.toFixed(2)}
                      </div>
                    )}
                  </div>
                </div>

                {/* Vertical layout right-side alive counter */}
                {isVert && (
                  <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                    <span style={{ fontFamily: FONT_MONO, fontSize: 14, color: "#94A3B8" }}>
                      {snap.structures} bldg
                    </span>
                    <span
                      style={{
                        fontFamily: FONT_MONO,
                        fontSize: 28,
                        fontWeight: 900,
                        color:
                          snap.alive >= 13
                            ? "#34D399"
                            : snap.alive <= 7
                            ? "#F87171"
                            : "#F8FAFC",
                      }}
                    >
                      {snap.alive}
                      <span style={{ fontSize: 16, color: "#64748B" }}>/16</span>
                    </span>
                  </div>
                )}
              </div>

              {/* CENTER: 16 INDIVIDUAL CITIZEN DOTS + LIVE SURVIVAL BAR */}
              <div
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "center",
                  gap: isVert ? 6 : 8,
                }}
              >
                {/* 16 glowing citizen avatars */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: isVert ? 11 : 10,
                  }}
                >
                  {snap.citizens.map((cit) => {
                    const isStarving = cit.alive && cit.food <= 1;
                    const burst = cit.diedToday
                      ? interpolate(dayFrac, [0, 0.5, 1], [1.65, 1.25, 0.85])
                      : 1;
                    const dotSize = isVert ? 24 : 20;

                    return (
                      <div
                        key={cit.id}
                        style={{
                          width: dotSize,
                          height: dotSize,
                          borderRadius: "50%",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 12,
                          fontWeight: 900,
                          fontFamily: FONT_MONO,
                          transform: `scale(${burst})`,
                          background: cit.diedToday
                            ? "#EF4444"
                            : !cit.alive
                            ? "rgba(51, 65, 85, 0.38)"
                            : isStarving
                            ? "#F59E0B"
                            : m.paretoOptimal
                            ? "#34D399"
                            : "#38BDF8",
                          border: cit.diedToday
                            ? "2px solid #FECACA"
                            : !cit.alive
                            ? "1px solid rgba(100,116,139,0.28)"
                            : "1.5px solid rgba(255,255,255,0.45)",
                          boxShadow: cit.diedToday
                            ? "0 0 18px #EF4444"
                            : cit.alive
                            ? isStarving
                              ? "0 0 10px rgba(245,158,11,0.75)"
                              : "0 0 8px rgba(52,211,153,0.45)"
                            : "none",
                          color: !cit.alive ? "#64748B" : "#050811",
                        }}
                      >
                        {!cit.alive ? "×" : ""}
                      </div>
                    );
                  })}
                </div>

                {/* Progress bar under dots */}
                <div
                  style={{
                    height: isVert ? 8 : 7,
                    width: "100%",
                    background: "rgba(30, 41, 59, 0.85)",
                    borderRadius: 4,
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: `${alivePct}%`,
                      borderRadius: 4,
                      background:
                        snap.alive >= 13
                          ? "linear-gradient(90deg, #10B981, #34D399)"
                          : snap.alive <= 7
                          ? "linear-gradient(90deg, #DC2626, #F87171)"
                          : "linear-gradient(90deg, #0284C7, #38BDF8)",
                    }}
                  />
                </div>
              </div>

              {/* RIGHT (Landscape only): Big Alive Counter + Death Flash Badge */}
              {!isVert && (
                <div
                  style={{
                    minWidth: 168,
                    textAlign: "right",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "flex-end",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                    {deathsThisDay > 0 && (
                      <span
                        style={{
                          fontFamily: FONT_MONO,
                          fontSize: 15,
                          fontWeight: 900,
                          color: "#FCA5A5",
                          background: "rgba(239,68,68,0.28)",
                          padding: "2px 8px",
                          borderRadius: 6,
                        }}
                      >
                        -{deathsThisDay} DEAD
                      </span>
                    )}
                    <span
                      style={{
                        fontFamily: FONT_MONO,
                        fontSize: 30,
                        fontWeight: 900,
                        color:
                          snap.alive >= 13
                            ? "#34D399"
                            : snap.alive <= 7
                            ? "#F87171"
                            : "#F8FAFC",
                      }}
                    >
                      {snap.alive}
                      <span style={{ fontSize: 16, color: "#64748B" }}>/16</span>
                    </span>
                  </div>
                  <div
                    style={{
                      fontFamily: FONT_MONO,
                      fontSize: 12,
                      color: m.paretoOptimal ? "#FCD34D" : "#64748B",
                    }}
                  >
                    {m.paretoOptimal ? "★ PARETO" : `FINAL CIQ ${m.ciq.toFixed(1)}`}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
