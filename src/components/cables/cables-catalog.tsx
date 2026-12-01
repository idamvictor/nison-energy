"use client";

import { useMemo, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import type { CableProduct, CableType, CircuitProtectorProduct } from "@/lib/catalog/types";
import { cableTypes, cableTypeSlug } from "@/lib/catalog/types";
import { useSortParam } from "@/components/shared/filter-group";
import { CableCard } from "@/components/cables/cable-card";
import { CircuitProtectorCard } from "@/components/circuit-protectors/circuit-protector-card";
import { TradeCounterTabs } from "@/components/cables/trade-counter-tabs";

const sortOptions = [
  { value: "featured", label: "Featured" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
] as const;

type SortValue = (typeof sortOptions)[number]["value"];

/** One product family on the grid (a card), cable or circuit protection. */
type Entry = { key: string; price: number; card: ReactNode };

/** Groups products sharing a variantGroup (one card per family). */
function families<T extends { id: string; variantGroup?: string | null }>(products: T[]): T[][] {
  const byFamily = new Map<string, T[]>();
  for (const p of products) {
    const key = p.variantGroup || p.id;
    byFamily.set(key, [...(byFamily.get(key) ?? []), p]);
  }
  return [...byFamily.values()];
}

const cheapest = (group: { price: number }[]) => Math.min(...group.map((p) => p.price));

/**
 * /cables — the Trade Counter. All shows every cable family plus Circuit
 * Protection; the cable tabs (?type=) narrow to one type; the Circuit
 * Protection tab opens its own page (it has filters).
 */
export function CablesCatalog({
  products,
  circuitProtectors = [],
}: {
  products: CableProduct[];
  circuitProtectors?: CircuitProtectorProduct[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const typeSlug = searchParams.get("type");
  const activeType = cableTypes.find((t) => cableTypeSlug[t] === typeSlug) ?? null;
  const [sort, setSort] = useSortParam<SortValue>("featured");

  const setType = (type: CableType | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (type) params.set("type", cableTypeSlug[type]);
    else params.delete("type");
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const entries = useMemo(() => {
    const cables: Entry[] = families(products.filter((p) => !activeType || p.type === activeType)).map((group) => ({
      key: group[0].variantGroup || group[0].id,
      price: cheapest(group),
      card: <CableCard variants={group} />,
    }));
    // All also lists Circuit Protection (after the cables in Featured order).
    const circuits: Entry[] = activeType
      ? []
      : families(circuitProtectors).map((group) => ({
          key: `cp-${group[0].variantGroup || group[0].id}`,
          price: cheapest(group),
          card: <CircuitProtectorCard variants={group} />,
        }));
    const list = [...cables, ...circuits];
    if (sort === "price-asc") list.sort((a, b) => a.price - b.price);
    if (sort === "price-desc") list.sort((a, b) => b.price - a.price);
    return list;
  }, [products, circuitProtectors, activeType, sort]);

  return (
    <section className="bg-background">
      <div id="catalog-results" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
          <TradeCounterTabs active={activeType ?? "all"} onSelectType={setType} />
          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <p className="text-sm whitespace-nowrap text-muted-foreground">
              {entries.length} {entries.length === 1 ? "product" : "products"}
            </p>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortValue)}
              aria-label="Sort products"
              className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {sortOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {entries.length > 0 ? (
          <div className="mt-8 grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {entries.map((entry) => (
              <div key={entry.key} className="contents">
                {entry.card}
              </div>
            ))}
          </div>
        ) : (
          <p className="py-16 text-center text-muted-foreground">New products are coming soon.</p>
        )}
      </div>
    </section>
  );
}
