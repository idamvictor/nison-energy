/** A few large, faint snowflakes drifting behind the hero content. CSS only. */
const FLAKES = [
  { left: "4%", size: 22, dur: 16, delay: -2 },
  { left: "12%", size: 14, dur: 12, delay: -7 },
  { left: "21%", size: 28, dur: 19, delay: -11 },
  { left: "33%", size: 12, dur: 13, delay: -4 },
  { left: "46%", size: 18, dur: 17, delay: -9 },
  { left: "58%", size: 26, dur: 21, delay: -1 },
  { left: "67%", size: 13, dur: 12, delay: -6 },
  { left: "76%", size: 20, dur: 15, delay: -12 },
  { left: "86%", size: 30, dur: 22, delay: -5 },
  { left: "94%", size: 15, dur: 14, delay: -8 },
];

export function HeroFlurry() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden select-none">
      {FLAKES.map((f, i) => (
        <svg
          key={i}
          viewBox="0 0 24 24"
          width={f.size}
          height={f.size}
          className="xmas-flurry absolute -top-10 text-primary opacity-25"
          style={{ left: f.left, animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s` }}
        >
          <g stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none">
            <path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7" />
            <path d="M9.5 3.5L12 6l2.5-2.5M9.5 20.5L12 18l2.5 2.5" />
            <path d="M3.6 10.6l3.4-.9-.9-3.4M20.4 13.4l-3.4.9.9 3.4M3.6 13.4l3.4.9-.9 3.4M20.4 10.6l-3.4-.9.9-3.4" />
          </g>
        </svg>
      ))}
    </div>
  );
}
