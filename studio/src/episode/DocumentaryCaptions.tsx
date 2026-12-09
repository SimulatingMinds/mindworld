import React from "react";

export interface CaptionChunk {
  startSec: number;
  endSec: number;
  text: string;
}

interface DocumentaryCaptionsProps {
  captions: CaptionChunk[];
  voElapsedSec: number;
  layout?: "landscape" | "vertical";
}

/** Crisp 1-line high-contrast documentary subtitles synced to the narrator's voiceover. */
export const DocumentaryCaptions: React.FC<DocumentaryCaptionsProps> = ({
  captions,
  voElapsedSec,
  layout = "landscape",
}) => {
  if (!captions || voElapsedSec < 0) return null;
  const active = captions.find(
    (c) => voElapsedSec >= c.startSec && voElapsedSec <= c.endSec + 0.12
  );
  if (!active) return null;

  return (
    <div
      style={{
        position: "absolute",
        left: layout === "vertical" ? 42 : 180,
        right: layout === "vertical" ? 42 : 180,
        bottom: layout === "vertical" ? 86 : 44,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
      }}
    >
      <div
        style={{
          background: "rgba(6, 10, 18, 0.86)",
          border: "1px solid rgba(148, 163, 184, 0.25)",
          borderRadius: 12,
          padding: layout === "vertical" ? "12px 22px" : "10px 26px",
          fontSize: layout === "vertical" ? 28 : 26,
          fontWeight: 750,
          letterSpacing: "0.01em",
          color: "#F8FAFC",
          textAlign: "center",
          lineHeight: 1.28,
          textShadow: "0 2px 10px rgba(0, 0, 0, 0.9)",
          boxShadow: "0 10px 28px rgba(0, 0, 0, 0.55)",
        }}
      >
        {active.text}
      </div>
    </div>
  );
};
