"use client";

import Link from "next/link";

import { cableTypes, cableTypeSlug, type CableType } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

/** What's selected: a cable type, "all", or the Circuit Protection page. */
export type TradeCounterTab = CableType | "all" | "circuit-protection";

const tabClass = (active: boolean) =>
  cn(
    "inline-flex h-9 items-center rounded-full px-4 text-sm font-medium ring-1 transition-colors",
    active
      ? "bg-foreground text-background ring-foreground"
      : "bg-background text-foreground/75 ring-border hover:bg-secondary",
  );

/**
 * Trade Counter tab row: All · Meter Tails · EV Ultra Install Kit · Cable
 * Management · Circuit Protection. On /cables pass `onSelectType` so the cable
 * tabs switch in place (?type=); elsewhere (/circuit-protection) every tab is
 * a link. Circuit Protection always links to its own page (it has filters).
 */
export function TradeCounterTabs({
  active,
  onSelectType,
}: {
  active: TradeCounterTab;
  onSelectType?: (type: CableType | null) => void;
}) {
  const cableTabs: { label: string; type: CableType | null }[] = [
    { label: "All", type: null },
    ...cableTypes.map((type) => ({ label: type, type })),
  ];

  return (
    <div role="tablist" aria-label="Trade Counter category" className="flex flex-wrap gap-2">
      {cableTabs.map(({ label, type }) => {
        const isActive = (type ?? "all") === active;
        const href = type ? `/cables?type=${cableTypeSlug[type]}` : "/cables";
        return onSelectType ? (
          <button
            key={label}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelectType(type)}
            className={tabClass(isActive)}
          >
            {label}
          </button>
        ) : (
          <Link key={label} href={href} role="tab" aria-selected={isActive} className={tabClass(isActive)}>
            {label}
          </Link>
        );
      })}
      <Link
        href="/circuit-protection"
        role="tab"
        aria-selected={active === "circuit-protection"}
        className={tabClass(active === "circuit-protection")}
      >
        Circuit Protection
      </Link>
    </div>
  );
}
