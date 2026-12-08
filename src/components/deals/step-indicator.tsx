"use client";

import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * 01 Charger · 02 Details · 03 Your home · 04 Payment — a segmented bar of
 * flat blocks; an orange rule slides under the active block. Finished steps
 * can be revisited.
 */
export function StepIndicator({
  steps,
  current,
  onGo,
  tone = "light",
}: {
  steps: readonly string[];
  current: number;
  onGo: (index: number) => void;
  /** "dark" for the solid ink band at the top of /deals. */
  tone?: "light" | "dark";
}) {
  const dark = tone === "dark";
  return (
    <nav aria-label="Checkout progress">
      <ol className="relative grid gap-1" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
        {steps.map((label, i) => {
          const done = i < current;
          const active = i === current;
          return (
            <li key={label}>
              <button
                type="button"
                disabled={!done}
                onClick={() => onGo(i)}
                aria-current={active ? "step" : undefined}
                className={cn(
                  "flex h-12 w-full items-center gap-2 px-2.5 text-left transition-[background-color,color,box-shadow] duration-300 ease-[var(--ease-reveal)] disabled:cursor-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-ink sm:h-14 sm:gap-3 sm:px-4",
                  active && (dark ? "bg-white text-ink" : "bg-foreground text-background"),
                  done && "bg-accent text-accent-foreground hover:bg-accent-strong",
                  !active &&
                    !done &&
                    (dark ? "text-white/50 ring-1 ring-white/20 ring-inset" : "text-muted-foreground ring-1 ring-[var(--deal-line-strong)] ring-inset"),
                )}
              >
                <span className="deal-num shrink-0 font-mono text-[12px] font-bold sm:text-[13px]">
                  {done ? <Check key="d" className="deal-check-in size-4" strokeWidth={3} /> : String(i + 1).padStart(2, "0")}
                </span>
                <span className="truncate font-mono text-[10.5px] tracking-[0.08em] uppercase sm:text-xs">{label}</span>
              </button>
            </li>
          );
        })}
        {/* Sliding rule under the active block */}
        <span
          aria-hidden
          className="absolute -bottom-2 left-0 h-[3px] bg-accent transition-transform duration-500 ease-[var(--ease-reveal)]"
          style={{
            width: `calc((100% - ${(steps.length - 1) * 0.25}rem) / ${steps.length})`,
            transform: `translateX(calc(${Math.min(current, steps.length - 1)} * (100% + 0.25rem)))`,
          }}
        />
      </ol>
    </nav>
  );
}
