"use client";

import { useMemo, useState } from "react";
import { SlidersHorizontal } from "lucide-react";

import type { Product } from "@/lib/catalog/types";
import { ProductCard } from "@/components/shared/product-card";
import { DealFeatureCard, type DealFeature } from "@/components/home-charging/deal-feature-card";
import { CompareBar } from "@/components/home-charging/compare-bar";
import { CompareDialog } from "@/components/home-charging/compare-dialog";
import { Reveal } from "@/components/shared/reveal";
import { Button } from "@/components/ui/button";
import { Accordion } from "@/components/ui/accordion";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  FilterGroup,
  toggle,
  useFilterParam,
  useSortParam,
} from "@/components/shared/filter-group";
import {
  groupByVariant,
  groupedFacetCounts,
  groupedBucketCounts,
} from "@/lib/catalog/variant-grouping";
import { tariffOf, tariffSortOptions, type TariffSortValue } from "@/lib/catalog/tariff-options";

const priceBuckets = [
  { key: "under-400", label: "Under £400", test: (p: number) => p < 400 },
  { key: "400-500", label: "£400 – £500", test: (p: number) => p >= 400 && p < 500 },
  { key: "500-600", label: "£500 – £600", test: (p: number) => p >= 500 && p < 600 },
  { key: "600-plus", label: "£600+", test: (p: number) => p >= 600 },
];

const sortOptions = [
  { value: "featured", label: "Featured" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
] as const;

type SortValue = (typeof sortOptions)[number]["value"] | TariffSortValue;

const filterKeys = [
  "brand",
  "price",
  "connection",
  "cable",
  "colour",
  "power",
];

// Featured row: the most-viewed chargers, after the Deal of the Month.
const FEATURED = [/hypervolt home pro 3/i, /ohme epod/i];
const FEATURED_BADGE = "Supply Only or Fully Installed";

export function HomeChargingCatalog({ products, deal = null }: { products: Product[]; deal?: DealFeature | null }) {
  const [brands, setBrands] = useFilterParam("brand");
  const [connectionTypes, setConnectionTypes] = useFilterParam("connection");
  const [cableLengths, setCableLengths] = useFilterParam("cable");
  const [colours, setColours] = useFilterParam("colour");
  const [powerOutputs, setPowerOutputs] = useFilterParam("power");
  const [buckets, setBuckets] = useFilterParam("price");
  const [sort, setSort] = useSortParam<SortValue>("featured");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const toggleCompare = (id: string) => {
    setCompareIds((current) => {
      if (current.includes(id)) return current.filter((c) => c !== id);
      if (current.length >= 3) return current;
      return [...current, id];
    });
  };

  const typeOf = (p: Product) => p.connectionType;
  const lengthOf = (p: Product) => p.cableLength;
  const brandCounts = useMemo(
    () => groupedFacetCounts(products, typeOf, lengthOf, (p) => p.brand),
    [products]
  );
  const connectionCounts = useMemo(
    () => groupedFacetCounts(products, typeOf, lengthOf, (p) => p.connectionType),
    [products]
  );
  const colourCounts = useMemo(
    () => groupedFacetCounts(products, typeOf, lengthOf, (p) => p.colour),
    [products]
  );
  const powerCounts = useMemo(
    () => groupedFacetCounts(products, typeOf, lengthOf, (p) => p.powerOutput),
    [products]
  );
  const cableLengthCounts = useMemo(
    () => groupedFacetCounts(products, typeOf, lengthOf, (p) => p.cableLength),
    [products]
  );
  const bucketCounts = useMemo(
    () => groupedBucketCounts(products, typeOf, lengthOf, priceBuckets),
    [products]
  );

  // Only offer a "Works with" tariff when at least one charger here has it.
  const tariffChoices = useMemo(
    () => tariffSortOptions.filter((o) => products.some((p) => p.compatibleTariffs?.includes(o.tariff))),
    [products]
  );

  const filtered = useMemo(() => {
    const tariff = tariffOf(sort);
    let list = products.filter((p: Product) => {
      if (tariff && !p.compatibleTariffs?.includes(tariff)) return false;
      if (brands.size > 0 && !brands.has(p.brand)) return false;
      if (connectionTypes.size > 0 && !connectionTypes.has(p.connectionType))
        return false;
      if (
        cableLengths.size > 0 &&
        (!p.cableLength || !cableLengths.has(p.cableLength))
      )
        return false;
      if (colours.size > 0 && !colours.has(p.colour)) return false;
      if (powerOutputs.size > 0 && !powerOutputs.has(p.powerOutput))
        return false;
      if (
        buckets.size > 0 &&
        !priceBuckets.some((b) => buckets.has(b.key) && b.test(p.price))
      )
        return false;
      return true;
    });

    list = [...list].sort((a, b) => {
      if (sort === "price-asc") return a.price - b.price;
      if (sort === "price-desc") return b.price - a.price;
      return 0;
    });

    return list;
  }, [
    products,
    brands,
    connectionTypes,
    cableLengths,
    colours,
    powerOutputs,
    buckets,
    sort,
  ]);

  const groups = useMemo(
    () => groupByVariant(filtered, typeOf, lengthOf, products),
    [filtered, products]
  );

  // Only on the unfiltered, Featured-sorted view; one card per variant group.
  const filtersActive =
    [brands, connectionTypes, cableLengths, colours, powerOutputs, buckets].some((s) => s.size > 0) || sort !== "featured";
  const featuredGroups = useMemo(() => {
    const all = groupByVariant(products, typeOf, lengthOf, products);
    return FEATURED.map((re) => all.find((g) => g.variants.some((v) => re.test(v.name)))).filter(
      (g): g is (typeof all)[number] => g !== undefined,
    );
  }, [products]);
  const showFeatured = !filtersActive && (deal !== null || featuredGroups.length > 0);

  const filterGroups = (
    <Accordion multiple defaultValue={filterKeys}>
      <FilterGroup
        value="brand"
        title="Brand"
        items={[...brandCounts.entries()].map(([value, count]) => ({
          value,
          label: value,
          count,
        }))}
        selected={brands}
        onToggle={(v) => setBrands((s) => toggle(s, v))}
      />
      <FilterGroup
        value="price"
        title="Price"
        // Empty ranges are hidden (unless ticked) so a price never shows 0 results.
        items={priceBuckets
          .map((b) => ({
            value: b.key,
            label: b.label,
            count: bucketCounts.get(b.key) ?? 0,
          }))
          .filter((b) => b.count > 0 || buckets.has(b.value))}
        selected={buckets}
        onToggle={(v) => setBuckets((s) => toggle(s, v))}
      />
      <FilterGroup
        value="colour"
        title="Colour"
        items={[...colourCounts.entries()].map(([value, count]) => ({
          value,
          label: value,
          count,
        }))}
        selected={colours}
        onToggle={(v) => setColours((s) => toggle(s, v))}
      />
      <FilterGroup
        value="connection"
        title="Connection Type"
        items={[...connectionCounts.entries()].map(([value, count]) => ({
          value,
          label: value,
          count,
        }))}
        selected={connectionTypes}
        onToggle={(v) => setConnectionTypes((s) => toggle(s, v))}
      />
      <FilterGroup
        value="cable"
        title="Cable Length"
        items={[...cableLengthCounts.entries()]
          .sort((a, b) => parseFloat(a[0]) - parseFloat(b[0]))
          .map(([value, count]) => ({
            value,
            label: value,
            count,
          }))}
        selected={cableLengths}
        onToggle={(v) => setCableLengths((s) => toggle(s, v))}
      />
      <FilterGroup
        value="power"
        title="Power Output"
        items={[...powerCounts.entries()].map(([value, count]) => ({
          value,
          label: value,
          count,
        }))}
        selected={powerOutputs}
        onToggle={(v) => setPowerOutputs((s) => toggle(s, v))}
      />
    </Accordion>
  );

  return (
    <section className="bg-background">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
          <aside className="hidden w-64 shrink-0 lg:sticky lg:top-24 lg:block lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
            {filterGroups}
          </aside>

          <div id="catalog-results" className="min-w-0 flex-1 scroll-mt-24">
            <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
              <p className="text-sm text-muted-foreground">
                {groups.length}{" "}
                {groups.length === 1 ? "product" : "products"}
              </p>
              <div className="flex items-center gap-2">
                <Sheet open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
                  <SheetTrigger
                    render={
                      <Button variant="outline" size="sm" className="gap-1.5 lg:hidden" />
                    }
                  >
                    <SlidersHorizontal className="size-3.5" />
                    Filters
                  </SheetTrigger>
                  <SheetContent side="left" className="w-80 overflow-y-auto">
                    <SheetHeader>
                      <SheetTitle>Filters</SheetTitle>
                    </SheetHeader>
                    <div className="px-4 pb-6">{filterGroups}</div>
                  </SheetContent>
                </Sheet>

                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value as SortValue)}
                  className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                  aria-label="Sort products"
                >
                  {sortOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                  {tariffChoices.length > 0 && (
                    <optgroup label="Works with">
                      {tariffChoices.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>
            </div>

            {showFeatured && (
              <div className="mt-8 border-b border-border pb-8">
                <h2 className="text-sm font-semibold tracking-wide text-foreground/70 uppercase">Top picks</h2>
                <div className="mt-4 grid grid-cols-1 gap-7 sm:grid-cols-2 xl:grid-cols-3">
                  {deal && <DealFeatureCard deal={deal} />}
                  {featuredGroups.map((group) => (
                    <ProductCard
                      key={`featured-${group.key}`}
                      variants={group.variants}
                      compareIds={compareIds}
                      onToggleCompare={toggleCompare}
                      badge={FEATURED_BADGE}
                    />
                  ))}
                </div>
              </div>
            )}

            {groups.length === 0 ? (
              <p className="py-16 text-center text-muted-foreground">
                No chargers match those filters. Try clearing one or two.
              </p>
            ) : (
              <div className="mt-8 grid grid-cols-1 gap-7 pb-20 sm:grid-cols-2 xl:grid-cols-3">
                {groups.map((group, index) => (
                  <Reveal key={group.key} delay={(index % 3) * 60}>
                    <ProductCard
                      variants={group.variants}
                      compareIds={compareIds}
                      onToggleCompare={toggleCompare}
                    />
                  </Reveal>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <CompareBar
        products={products}
        productIds={compareIds}
        onRemove={toggleCompare}
        onClear={() => setCompareIds([])}
        onCompare={() => setCompareOpen(true)}
      />
      <CompareDialog
        products={products}
        open={compareOpen}
        onOpenChange={setCompareOpen}
        productIds={compareIds}
        onRemove={toggleCompare}
      />
    </section>
  );
}
