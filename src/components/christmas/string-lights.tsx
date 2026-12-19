/**
 * A swagged string of twinkling Christmas lights. Fixed-width segments in a
 * clipped row, so it fills any width without stretching. Decorative only.
 */
const COLOURS = ["#ef4444", "#22c55e", "#facc15", "var(--accent)", "#38bdf8"];
const SEGMENTS = 90; // 90 × 30px covers ultra-wide screens

export function StringLights({ tone = "light", className = "" }: { tone?: "light" | "dark"; className?: string }) {
  const wire = tone === "dark" ? "rgb(255 255 255 / 0.35)" : "#2f3b36";
  return (
    <div aria-hidden className={`pointer-events-none flex select-none overflow-hidden ${className}`}>
      {Array.from({ length: SEGMENTS }, (_, i) => {
        const colour = COLOURS[i % COLOURS.length];
        return (
          <svg key={i} viewBox="0 0 30 20" width="30" height="20" className="shrink-0 overflow-visible">
            <path d="M0 1.5 Q15 9 30 1.5" fill="none" stroke={wire} strokeWidth="1.2" />
            <rect x="13.4" y="5.2" width="3.2" height="3.4" rx="0.8" fill={wire} />
            <ellipse
              className="xmas-bulb"
              cx="15"
              cy="12.6"
              rx="3.3"
              ry="4.6"
              fill={colour}
              style={{
                filter: `drop-shadow(0 0 3px ${colour})`,
                animationDelay: `${-((i * 0.37) % 1.8).toFixed(2)}s`,
                animationDuration: `${1.4 + (i % 3) * 0.35}s`,
              }}
            />
            <ellipse cx="13.9" cy="11" rx="0.9" ry="1.6" fill="#ffffff" opacity="0.55" />
          </svg>
        );
      })}
    </div>
  );
}
