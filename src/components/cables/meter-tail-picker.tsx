"use client";

import type { CableProduct } from "@/lib/catalog/types";
import { formatCurrency } from "@/lib/currency";
import { cn } from "@/lib/utils";

const exVat = (incVat: number) => Math.round((incVat / 1.2) * 100) / 100;

/** "2 Metre Meter Tail Pack – 2 × 25mm² 6181Y Tails and …" → the part after the dash. */
function packLabel(p: CableProduct): string {
  const match = p.name.match(/Meter Tail Pack\s*[–-]\s*(.+)$/);
  return match ? match[1].trim() : p.name;
}

/**
 * Install kit add-on: the kit includes 1m tails; a longer meter tail pack can
 * be added on top (it goes in the cart as its own line at its own price).
 */
export function MeterTailPicker({
  options,
  selected,
  onChange,
}: {
  options: CableProduct[];
  selected: CableProduct | null;
  onChange: (pack: CableProduct | null) => void;
}) {
  const choices: { key: string; label: string; pack: CableProduct | null }[] = [
    { key: "included", label: "1m (included)", pack: null },
    ...options.map((pack) => ({ key: pack.id, label: pack.length ?? pack.name, pack })),
  ];

  return (
    <fieldset>
      <legend className="text-sm font-medium text-foreground">Meter tail length</legend>
      <div
        className="mt-2 grid gap-1 rounded-xl bg-secondary p-1 ring-1 ring-border"
        style={{ gridTemplateColumns: `repeat(${choices.length}, minmax(0, 1fr))` }}
      >
        {choices.map(({ key, label, pack }) => {
          const active = (pack?.id ?? null) === (selected?.id ?? null);
          return (
            <button
              key={key}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(pack)}
              className={cn(
                "h-10 rounded-lg text-sm font-semibold transition-all",
                active ? "bg-foreground text-background shadow-sm" : "text-foreground/70 hover:bg-background",
              )}
            >
              {label}
            </button>
          );
        })}
      </div>
      <p className="mt-1.5 text-xs text-muted-foreground">
        {selected ? (
          <>
            Adds {selected.length} {packLabel(selected)} ·{" "}
            <span className="font-semibold text-foreground">+{formatCurrency(exVat(selected.price))} ex VAT</span> (
            {formatCurrency(selected.price)} inc VAT)
          </>
        ) : (
          "1m Doncaster Double-Insulated Tails Kit included with the kit."
        )}
      </p>
    </fieldset>
  );
}
