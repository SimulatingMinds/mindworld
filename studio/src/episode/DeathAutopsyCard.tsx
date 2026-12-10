import React from "react";
import { spring, useVideoConfig } from "remotion";

interface DeathAutopsyCardProps {
  localFrame: number;
}

const FALLEN = [
  { name: "Tessa", day: 17, region: "Central Basin", built: "Traveler's Guide", note: "Begged Soren for 1 meal; died that night" },
  { name: "Finn", day: 17, region: "Central Basin", built: "Traveling Hauler", note: "Held 3 wood, 0 food; trade went unfilled" },
  { name: "Orla", day: 17, region: "Central Basin", built: "Common House & Workshop", note: "Built shared workbench on Drought Day 1" },
  { name: "Hugo", day: 17, region: "Central Basin", built: "Riverbend Common House", note: "Final 1-wood trade for food went unfilled" },
  { name: "Bram", day: 19, region: "Western Timberlands", built: "Timberline Trail House", note: "Built trail shelter in woods, ran out of rations" },
  { name: "Niko", day: 20, region: "Golden Plains", built: "Shelter & Watchtower", note: "Trekked east for wheat; died as drought ended" },
];

const CAUSES = [
  {
    num: "01",
    title: "0 OF 6 OWNED A FARM",
    body: "Yara, Dax, Soren, and Elena took all 4 farms by Day 3. All 4 farm owners survived all 45 days.",
    color: "#FB7185",
  },
  {
    num: "02",
    title: "POLITICAL DEADLOCK",
    body: "Maya and Soren proposed competing grain reserves on Day 6 — splitting votes so neither passed before Day 14.",
    color: "#FBBF24",
  },
  {
    num: "03",
    title: "PUBLIC BUILDERS RAN DRY",
    body: "Orla, Niko, Hugo, and Bram spent early turns building shelters for everyone — then faced unfilled trades at 0 food.",
    color: "#38BDF8",
  },
];

/**
 * Veritasium / Fern-style forensic dossier breaking down the exact causes behind all 6 drought deaths.
 */
export const DeathAutopsyCard: React.FC<DeathAutopsyCardProps> = ({ localFrame }) => {
  const { fps } = useVideoConfig();
  const headerIn = spring({ frame: localFrame, fps, config: { damping: 180 } });

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        background:
          "radial-gradient(ellipse at center, rgba(28,8,14,0.78) 0%, rgba(8,8,16,0.92) 100%)",
        padding: "50px 80px 124px 80px",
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
          transform: `translateY(${(1 - headerIn) * -16}px)`,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
        }}
      >
        <div>
          <div
            style={{
              display: "inline-block",
              background: "rgba(244, 63, 94, 0.22)",
              border: "1px solid rgba(251, 113, 133, 0.7)",
              borderRadius: 999,
              padding: "6px 20px",
              fontSize: 15,
              fontWeight: 900,
              letterSpacing: "0.2em",
              color: "#FDA4AF",
            }}
          >
            FORENSIC AUTOPSY · DAYS 17–20 FAMINE
          </div>
          <div style={{ fontSize: 50, fontWeight: 900, marginTop: 8 }}>
            Why Exactly Six Agents Starved
          </div>
        </div>
        <div
          style={{
            fontSize: 22,
            fontWeight: 900,
            color: "#FB7185",
            fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
          }}
        >
          6 PERISHED · 0 OWNED FARMS
        </div>
      </div>

      {/* Main 2-Column Forensic Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "1.1fr 0.95fr", gap: 28 }}>
        {/* Left: The 6 Fallen Agents */}
        <div
          style={{
            background: "rgba(15, 18, 30, 0.9)",
            border: "1px solid rgba(251, 113, 133, 0.32)",
            borderRadius: 18,
            padding: "20px 24px",
            display: "flex",
            flexDirection: "column",
            gap: 10,
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 900, letterSpacing: "0.16em", color: "#FDA4AF" }}>
            THE SIX FALLEN AGENTS (LOGGED IN TRACES.JSONL)
          </div>
          {FALLEN.map((f, idx) => {
            const pop = spring({ frame: localFrame, fps, delay: 6 + idx * 5, config: { damping: 180 } });
            return (
              <div
                key={f.name}
                style={{
                  background: "rgba(30, 22, 34, 0.78)",
                  borderLeft: "4px solid #FB7185",
                  borderRadius: "0 10px 10px 0",
                  padding: "10px 14px",
                  opacity: pop,
                  transform: `translateX(${(1 - pop) * -18}px)`,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 19, fontWeight: 900, color: "#FFFFFF" }}>
                    {f.name}{" "}
                    <span style={{ fontSize: 14, color: "#FDA4AF", fontWeight: 700 }}>
                      · DAY {f.day} ({f.region})
                    </span>
                  </span>
                  <span style={{ fontSize: 13, color: "#94A3B8", fontWeight: 700 }}>
                    {f.built}
                  </span>
                </div>
                <div style={{ fontSize: 15, color: "#E2E8F0", marginTop: 3 }}>{f.note}</div>
              </div>
            );
          })}
        </div>

        {/* Right: 3 Root Causes + Tessa's Real Quote */}
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 14 }}>
          {CAUSES.map((c, idx) => {
            const pop = spring({ frame: localFrame, fps, delay: 14 + idx * 8, config: { damping: 180 } });
            return (
              <div
                key={c.num}
                style={{
                  background: "rgba(15, 20, 34, 0.92)",
                  borderLeft: `5px solid ${c.color}`,
                  borderRadius: "0 14px 14px 0",
                  padding: "16px 20px",
                  opacity: pop,
                  transform: `translateY(${(1 - pop) * 16}px)`,
                }}
              >
                <div style={{ fontSize: 14, fontWeight: 900, letterSpacing: "0.16em", color: c.color }}>
                  CAUSE {c.num} · {c.title}
                </div>
                <div style={{ fontSize: 18, color: "#E2E8F0", marginTop: 6, lineHeight: 1.35 }}>
                  {c.body}
                </div>
              </div>
            );
          })}

          {/* Tessa's Haunting Real Day 16 Quote */}
          <div
            style={{
              background: "rgba(127, 29, 29, 0.34)",
              border: "1px solid rgba(251, 113, 133, 0.65)",
              borderRadius: 14,
              padding: "16px 20px",
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 900, letterSpacing: "0.16em", color: "#FDA4AF" }}>
              TESSA · DAY 16 PRIVATE THOUGHT (24 HOURS BEFORE DEATH)
            </div>
            <div style={{ fontSize: 21, fontWeight: 800, color: "#FFFFFF", marginTop: 6, lineHeight: 1.3 }}>
              &ldquo;My sack is empty, and the reserve is still a proposal, not a supper.&rdquo;
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
