import React from "react";
import { interpolate, spring, useVideoConfig } from "remotion";

interface DocumentaryChromeProps {
  shockEvent: "none" | "drought" | "storm";
  chapterLabel?: string;
  headline?: string;
  beatLocalFrame: number;
  globalFrame: number;
  showChapterSting?: boolean;
}

/**
 * Fern / Veritasium sci-fi documentary framing:
 * - Sleek cinema letterbox bars & subtle dark radial vignette
 * - Dynamic Drought (scorched amber) & Freezing Storm (icy blue + falling snow) grading
 * - Animated Chapter Title Sting at the start of each Act
 */
export const DocumentaryChrome: React.FC<DocumentaryChromeProps> = ({
  shockEvent,
  chapterLabel,
  headline,
  beatLocalFrame,
  globalFrame,
  showChapterSting = false,
}) => {
  const { fps } = useVideoConfig();

  const stingIn = spring({ frame: beatLocalFrame, fps, config: { damping: 180 } });
  const stingOut = interpolate(beatLocalFrame, [42, 62], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const stingOpacity = showChapterSting ? stingIn * stingOut : 0;

  const pulse = 0.55 + 0.45 * Math.sin(globalFrame * 0.22);

  // Deterministic lightweight frost snow particles during Freezing Storm
  const snowFlakes =
    shockEvent === "storm"
      ? Array.from({ length: 28 }, (_, i) => {
          const seedX = ((i * 73.1 + globalFrame * (1.8 + (i % 4) * 0.55)) % 1980) - 30;
          const seedY = ((i * 119.7 + globalFrame * (6.2 + (i % 5) * 1.4)) % 1140) - 30;
          const size = 4 + (i % 4) * 2;
          return { x: seedX, y: seedY, size, opacity: 0.28 + (i % 3) * 0.16 };
        })
      : [];

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
      }}
    >
      {/* Subtle dark cinema radial vignette */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse at center, rgba(5,8,16,0) 56%, rgba(5,8,16,0.52) 100%)",
        }}
      />

      {/* Dynamic Crisis Grading */}
      {shockEvent === "drought" && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: `radial-gradient(ellipse at center, rgba(217, 119, 6, 0.05) 38%, rgba(180, 45, 9, ${0.28 + 0.1 * pulse}) 100%)`,
            border: `4px solid rgba(245, 158, 11, ${0.35 + 0.25 * pulse})`,
          }}
        />
      )}

      {shockEvent === "storm" && (
        <>
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: `radial-gradient(ellipse at center, rgba(56, 189, 248, 0.06) 38%, rgba(15, 58, 118, ${0.34 + 0.12 * pulse}) 100%)`,
              border: `4px solid rgba(125, 211, 252, ${0.38 + 0.25 * pulse})`,
            }}
          />
          {snowFlakes.map((f, idx) => (
            <div
              key={idx}
              style={{
                position: "absolute",
                left: f.x,
                top: f.y,
                width: f.size,
                height: f.size,
                borderRadius: 999,
                background: "#E0F2FE",
                opacity: f.opacity,
              }}
            />
          ))}
        </>
      )}

      {/* Sleek 28px Cinema Letterbox Bars */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 26,
          background: "#04070E",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: 26,
          background: "#04070E",
        }}
      />

      {/* Chapter Title Sting */}
      {stingOpacity > 0.01 && chapterLabel && headline && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            opacity: stingOpacity,
            transform: `scale(${0.94 + 0.06 * stingIn})`,
          }}
        >
          <div
            style={{
              background: "rgba(6, 10, 20, 0.84)",
              border:
                shockEvent === "drought"
                  ? "1px solid rgba(245, 158, 11, 0.65)"
                  : shockEvent === "storm"
                    ? "1px solid rgba(125, 211, 252, 0.7)"
                    : "1px solid rgba(56, 189, 248, 0.45)",
              borderRadius: 18,
              padding: "22px 46px",
              textAlign: "center",
              boxShadow: "0 18px 60px rgba(0, 0, 0, 0.7)",
            }}
          >
            <div
              style={{
                fontSize: 18,
                fontWeight: 800,
                letterSpacing: "0.26em",
                color:
                  shockEvent === "drought"
                    ? "#FBBF24"
                    : shockEvent === "storm"
                      ? "#7DD3FC"
                      : "#38BDF8",
              }}
            >
              {chapterLabel}
            </div>
            <div
              style={{
                fontSize: 54,
                fontWeight: 900,
                letterSpacing: "-0.01em",
                color: "#F8FAFC",
                marginTop: 6,
                textShadow: "0 4px 20px rgba(0,0,0,0.85)",
              }}
            >
              {headline}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
