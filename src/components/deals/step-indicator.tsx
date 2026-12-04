"use client";

import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * 01 Charger · 02 Your home · 03 Details · 04 Payment — square numbered markers
 * joined by a line that fills as you progress. Finished steps can be revisited.
 */
export function StepIndicator({
  steps,
  current,
  onGo,
}: {
  steps: readonly string[];
  current: number;
  onGo: (index: number) => void;
}) {
  return (
    <nav aria-label="Checkout progress" className="mx-auto max-w-[720px]">
      <ol className="flex items-start">
        {steps.map((label, i) => {
          const done = i < current;
          const active = i === current;
          return (
            <li key={label} className="relative flex flex-1 flex-col items-center">
              {i > 0 && (
                <span aria-hidden className="absolute top-4 right-1/2 h-0.5 w-full -translate-y-1/2 overflow-hidden bg-[var(--deal-line)]">
                  <span
                    className="deal-progress-fill block h-full bg-foreground"
                    style={{ transform: `scaleX(${i <= current ? 1 : 0})` }}
                  />
                </span>
              )}
              <button
                type="button"
                disabled={!done}
                onClick={() => onGo(i)}
                aria-current={active ? "step" : undefined}
                className="group relative z-10 flex min-h-11 flex-col items-center gap-2 disabled:cursor-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-ink"
              >
                <span
                  className={cn(
                    "deal-num grid size-8 place-items-center font-mono text-[13px] transition-[background-color,color,box-shadow] duration-300 ease-[var(--ease-reveal)]",
                    active && "bg-foreground text-background ring-4 ring-foreground/15",
                    done && "bg-accent text-accent-foreground group-hover:bg-accent-strong",
                    !active && !done && "bg-white text-muted-foreground ring-1 ring-inset ring-[var(--deal-line-strong)]",
                  )}
                >
                  {done ? <Check key="d" className="deal-check-in size-4" strokeWidth={3} /> : String(i + 1).padStart(2, "0")}
                </span>
                <span
                  className={cn(
                    "font-mono text-[11px] tracking-[0.08em] uppercase sm:text-xs",
                    active || done ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  {label}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
