"use client";

import { useEffect, useState } from "react";

const pad = (n: number) => String(n).padStart(2, "0");

/** Live "12d 04h 31m 08s" to the deal's end. Empty until mounted (no hydration mismatch). */
export function DealCountdown({ endsAt }: { endsAt: string }) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);

  const left = now === null ? null : Math.max(0, new Date(endsAt).getTime() - now);
  const units =
    left === null
      ? [["--", "d"], ["--", "h"], ["--", "m"], ["--", "s"]]
      : [
          [String(Math.floor(left / 86_400_000)), "d"],
          [pad(Math.floor(left / 3_600_000) % 24), "h"],
          [pad(Math.floor(left / 60_000) % 60), "m"],
          [pad(Math.floor(left / 1000) % 60), "s"],
        ];

  return (
    <div className="flex items-center gap-3">
      <span className="font-mono text-[11px] tracking-[0.12em] text-white/55 uppercase">
        {left === 0 ? "Ends today" : "Ends in"}
      </span>
      {left !== 0 && (
        <span className="flex gap-1.5" aria-live="off">
          {units.map(([value, unit]) => (
            <span key={unit} className="flex items-baseline gap-0.5 bg-white/[0.07] px-2 py-1 ring-1 ring-white/10 ring-inset">
              <span className="deal-num font-mono text-[15px] font-bold text-white tabular-nums">{value}</span>
              <span className="font-mono text-[10px] text-white/50">{unit}</span>
            </span>
          ))}
        </span>
      )}
    </div>
  );
}
