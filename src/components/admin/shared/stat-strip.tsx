"use client";

import { cn } from "@/lib/utils";

export type StatCard = {
  label: string;
  /** Short line under the number, e.g. "not contacted yet". */
  hint?: string;
  value: number;
  /** Highlight when > 0 (things waiting on the team). */
  attention?: boolean;
  /** Click to filter the list; `active` shows it's applied. */
  onClick?: () => void;
  active?: boolean;
};

/** "Needs action" numbers above an admin list. */
export function StatStrip({ cards }: { cards: StatCard[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map((card) => {
        const hot = card.attention && card.value > 0;
        const body = (
          <>
            <span className="text-xs font-medium text-muted-foreground">{card.label}</span>
            <span className={cn("font-heading text-2xl font-semibold", hot ? "text-primary-ink" : "text-foreground")}>
              {card.value}
            </span>
            {card.hint && <span className="text-xs text-muted-foreground">{card.hint}</span>}
          </>
        );
        const className = cn(
          "flex flex-col gap-0.5 rounded-xl border bg-card px-4 py-3 text-left transition-colors",
          hot ? "border-primary/40" : "border-border",
          card.active && "ring-2 ring-primary/40",
        );
        return card.onClick ? (
          <button
            key={card.label}
            type="button"
            onClick={card.onClick}
            aria-pressed={card.active}
            className={cn(className, "hover:bg-muted/50")}
          >
            {body}
          </button>
        ) : (
          <div key={card.label} className={className}>
            {body}
          </div>
        );
      })}
    </div>
  );
}

/** Small dot + label for a row nobody on the team has opened yet. */
export function UnseenDot() {
  return (
    <span className="mr-1.5 inline-block size-2 shrink-0 rounded-full bg-primary align-middle" aria-label="Not opened yet" title="Not opened yet" />
  );
}
