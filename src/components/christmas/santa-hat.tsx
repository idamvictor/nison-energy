/** Santa hat perched on the logo's round plug icon. Decorative only. */
export function SantaHat({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 64 56"
      className={`xmas-hat pointer-events-none absolute select-none ${className}`}
    >
      <defs>
        <linearGradient id="xmas-hat-red" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e5383b" />
          <stop offset="1" stopColor="#a4161a" />
        </linearGradient>
      </defs>
      {/* Body, flopping over to the right */}
      <path
        d="M9 43 C12 25 24 9 42 6 C51 4.5 58 9 60 18 C55 14.5 49.5 14 46 17.5 C40.5 23 45 34 54 43 Z"
        fill="url(#xmas-hat-red)"
      />
      <path d="M20 40 C23 28 31 17 41 12" fill="none" stroke="#ffffff" strokeOpacity="0.22" strokeWidth="2.5" strokeLinecap="round" />
      {/* Pompom sways */}
      <g className="xmas-pompom">
        <circle cx="60" cy="21" r="6.5" fill="#ffffff" />
        <circle cx="58" cy="19" r="2.2" fill="#e9eef2" />
      </g>
      {/* Fur trim */}
      <rect x="4" y="39" width="56" height="13" rx="6.5" fill="#ffffff" />
      <path d="M10 47 h44" stroke="#dfe6ea" strokeWidth="2" strokeLinecap="round" strokeDasharray="0.1 5" />
    </svg>
  );
}
