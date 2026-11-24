"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ExternalLink, GripVertical, ImageOff, Plus, Star, X } from "lucide-react";
import {
  CIRCUIT_PROTECTOR_FILTERS,
  type CircuitProtectorFilters,
  cleanCircuitProtectorFilters,
} from "@/lib/catalog/circuit-protector-filters";
import { cableAttrsToFilters, readCableAttrs, type CableAttrs } from "@/lib/catalog/cable-attrs";
import {
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ProductGallery } from "@/components/shared/product-gallery";
import { isVideoUrl } from "@/lib/media/video";
import { ImageUploadField } from "@/components/shared/image-upload-field";
import { DatasheetsField } from "@/components/admin/catalog/datasheet-upload-field";
import { cn } from "@/lib/utils";
import { authClient } from "@/lib/auth/client";
import { formatPercentOff } from "@/lib/catalog/sale";
import { exVatOf, incVatOf } from "@/lib/pricing-review/types";
import { can } from "@/lib/auth/permissions";
import {
  accessoryPhases,
  accessoryStyles,
  adminRoute,
  cableTypes,
  type CableType,
  categoryRoute,
  connectionTypes,
  type ProductCategory,
  type ProductInput,
} from "@/lib/catalog/types";
import { saveProduct } from "@/lib/catalog/actions";
import type { SerializableProductRow } from "@/lib/catalog/queries";

type Spec = { label: string; value: string; section?: string };

function toCsv(values: string[]): string {
  return values.join(", ");
}
function fromCsv(value: string): string[] {
  return value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}
function toLines(values: string[]): string {
  return values.join("\n");
}
function fromLines(value: string): string[] {
  return value
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
}
function toParas(values: string[]): string {
  return values.join("\n\n");
}
function fromParas(value: string): string[] {
  return value
    .split(/\n\s*\n/)
    .map((s) => s.trim())
    .filter(Boolean);
}
function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function ProductForm({
  category,
  row,
}: {
  category: ProductCategory;
  row: SerializableProductRow | null;
}) {
  const router = useRouter();
  const isNew = row === null;
  // Staff can edit products but not prices — the server ignores price changes
  // from them anyway; this just makes it obvious in the form.
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const pricingLocked = !sessionPending && !can(session?.user.role, "products.pricing");
  const priceNote = pricingLocked && (
    <p className="text-xs text-muted-foreground sm:col-span-2">
      Prices are set by an admin.
    </p>
  );
  const originalId = row?.id ?? "";
  const adminBack = adminRoute[category];
  const storefrontBase = categoryRoute[category];

  // Only chargers have connection type, power, cable length and install fee.
  const isCharger = category === "Residential" || category === "Commercial";
  // Solar kits and circuit protectors: just a price (no install fee, cable
  // options or energy-tariff badges).
  const isSimple =
    category === "Solar" ||
    category === "CircuitProtection" ||
    category === "Cable" ||
    category === "Cover" ||
    category === "Mount";

  const [slug, setSlug] = useState(row?.id ?? "");
  const [slugTouched, setSlugTouched] = useState(false);
  const [name, setName] = useState(row?.name ?? "");
  // Auto-follows the name (slugified) until the admin edits the slug field
  // directly, at which point it locks to whatever they typed — same pattern
  // used for brand-new products, now applied to edits of existing ones too.
  const currentSlug = slugTouched ? slug : slugify(name);
  const [brand, setBrand] = useState(row?.brand ?? "");
  const [sku, setSku] = useState(row?.sku ?? "");
  const [colour, setColour] = useState(row?.colour ?? "");
  const [cardImage, setCardImage] = useState(row?.cardImage ?? "");
  const [tags, setTags] = useState(toCsv(row?.tags ?? []));
  const [variantGroup, setVariantGroup] = useState(row?.variantGroup ?? "");
  const [active, setActive] = useState(row?.active ?? true);
  const [featured, setFeatured] = useState(row?.featured ?? false);
  const [sortOrder, setSortOrder] = useState(String(row?.sortOrder ?? 0));

  const [spec, setSpec] = useState(row?.spec ?? "");
  const [connectionType, setConnectionType] = useState(row?.connectionType ?? "");
  const [cableLength, setCableLength] = useState(row?.cableLength ?? "");
  const [powerOutput, setPowerOutput] = useState(row?.powerOutput ?? "");
  // Sales: "Price" is always the normal price. Ticking "On sale" reveals a
  // sale price; saved as price = sale price, compareAtPrice = normal price
  // (the shop then shows the normal price slashed with "£X off").
  const savedOnSale =
    row?.price != null && row.compareAtPrice != null && row.compareAtPrice > row.price;
  const [price, setPrice] = useState(
    savedOnSale ? String(row.compareAtPrice) : row?.price != null ? String(row.price) : "",
  );
  const [onSale, setOnSale] = useState(savedOnSale);
  const [salePrice, setSalePrice] = useState(savedOnSale ? String(row.price) : "");
  const [installFee, setInstallFee] = useState(
    row?.installFee != null ? String(row.installFee) : "",
  );
  const [cableLengthOptions, setCableLengthOptions] = useState(
    toCsv(row?.cableLengthOptions ?? []),
  );
  const [octopusPartner, setOctopusPartner] = useState(
    (row?.compatibleTariffs ?? []).includes("Octopus Energy"),
  );
  const [ovoPartner, setOvoPartner] = useState(
    (row?.compatibleTariffs ?? []).includes("OVO Energy"),
  );

  const [style, setStyle] = useState(row?.style ?? "");
  const [phase, setPhase] = useState(row?.phase ?? "");
  const [lengthOptions, setLengthOptions] = useState(
    toCsv(row?.lengthOptions ?? []),
  );

  const [gallery, setGallery] = useState<{ id: string; url: string }[]>(() => {
    const g = row?.gallery ?? [];
    const urls = g.length > 0 ? g : [row?.cardImage ?? ""];
    return urls.map((url) => ({ id: crypto.randomUUID(), url }));
  });
  const [description, setDescription] = useState(toParas(row?.description ?? []));
  const [features, setFeatures] = useState(toLines(row?.features ?? []));
  const [specs, setSpecs] = useState<Spec[]>(() => {
    const s = (row?.specs as Spec[] | null) ?? [];
    return s.length > 0 ? s : [{ label: "", value: "" }];
  });
  const [warranty, setWarranty] = useState(row?.warranty ?? "");
  const [datasheets, setDatasheets] = useState<string[]>(row?.datasheets ?? []);
  const [filters, setFilters] = useState<CircuitProtectorFilters>(() =>
    cleanCircuitProtectorFilters(row?.filters),
  );
  // Cables: type / pack size (stored in filters) and the family title (tagline).
  const [cableAttrs, setCableAttrs] = useState<CableAttrs>(() => readCableAttrs(row?.filters));
  const [familyTitle, setFamilyTitle] = useState(category === "Cable" ? (row?.tagline ?? "") : "");
  const toggleFilter = (key: string, value: string) =>
    setFilters((prev) => {
      const current = prev[key] ?? [];
      const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
      return cleanCircuitProtectorFilters({ ...prev, [key]: next });
    });

  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const galleryImages = gallery.map((g) => g.url).filter((s) => s.trim() !== "");

  function pricing(): Pick<ProductInput, "price" | "compareAtPrice"> {
    const normal = price.trim() !== "" ? Number(price) : null;
    const sale = onSale && salePrice.trim() !== "" ? Number(salePrice) : null;
    return sale != null ? { price: sale, compareAtPrice: normal } : { price: normal, compareAtPrice: null };
  }

  function buildInput(): ProductInput {
    return {
      category,
      name,
      brand,
      sku: sku.trim() || null,
      colour,
      cardImage,
      tags: fromCsv(tags),
      variantGroup: variantGroup.trim() || null,
      active,
      featured,
      sortOrder: Number(sortOrder) || 0,
      spec: isCharger ? spec.trim() || null : null,
      connectionType: isCharger ? connectionType || null : null,
      cableLength: isCharger ? cableLength.trim() || null : null,
      powerOutput: isCharger ? powerOutput.trim() || null : null,
      ...pricing(),
      installFee: isCharger && installFee.trim() !== "" ? Number(installFee) : null,
      cableLengthOptions:
        category === "Residential" ? fromCsv(cableLengthOptions) : [],
      compatibleTariffs: [
        ...(octopusPartner ? ["Octopus Energy"] : []),
        ...(ovoPartner ? ["OVO Energy"] : []),
      ],
      style: category === "Accessory" ? style || null : null,
      phase: category === "Accessory" ? phase || null : null,
      lengthOptions: category === "Accessory" ? fromCsv(lengthOptions) : [],
      tagline: category === "Cable" ? familyTitle.trim() || null : null,
      gallery: galleryImages,
      description: fromParas(description),
      features: fromLines(features),
      specs: specs
        .filter((s) => s.label.trim() && s.value.trim())
        .map((s) => ({
          label: s.label,
          value: s.value,
          // Optional heading the row is grouped under (e.g. "Panel").
          ...(s.section?.trim() ? { section: s.section.trim() } : {}),
        })),
      warranty: warranty.trim() || null,
      datasheets,
      ...(category === "CircuitProtection" ? { filters } : {}),
      ...(category === "Cable" ? { filters: cableAttrsToFilters(cableAttrs) } : {}),
    };
  }

  const [baseline, setBaseline] = useState(() => JSON.stringify(buildInput()));
  const isDirty =
    isNew || currentSlug !== originalId || JSON.stringify(buildInput()) !== baseline;

  const dndSensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleGalleryDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setGallery((prev) => {
      const oldIndex = prev.findIndex((g) => g.id === active.id);
      const newIndex = prev.findIndex((g) => g.id === over.id);
      if (oldIndex === -1 || newIndex === -1) return prev;
      return arrayMove(prev, oldIndex, newIndex);
    });
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaved(false);

    if (onSale && !pricingLocked) {
      if (salePrice.trim() === "") {
        setError("Enter the sale price, or untick \"On sale\".");
        return;
      }
      if (price.trim() === "" || Number(salePrice) >= Number(price)) {
        setError("The sale price must be lower than the normal price.");
        return;
      }
    }

    const input = buildInput();
    const finalSlug = currentSlug.trim();

    startTransition(async () => {
      const result = await saveProduct(category, originalId, finalSlug, isNew, input);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      if (isNew) {
        router.push(adminBack);
        router.refresh();
        return;
      }
      if (result.id !== originalId) {
        // The slug/id changed — the current URL no longer resolves to this
        // product, so follow it to its new edit URL instead of refreshing
        // in place.
        router.replace(`${adminBack}/${result.id}`);
        return;
      }
      setBaseline(JSON.stringify(input));
      setSaved(true);
      router.refresh();
    });
  }

  return (
    <form className="flex flex-col gap-6" onSubmit={handleSubmit}>
      <div className="flex items-center justify-between gap-4">
        <Link
          href={adminBack}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back
        </Link>
        <div className="flex items-center gap-4">
          {error && <p className="text-sm font-medium text-destructive">{error}</p>}
          {row && (
            <Link
              href={`${storefrontBase}/${row.id}`}
              className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
            >
              View on site
              <ExternalLink className="size-4" />
            </Link>
          )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Images</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]">
          {galleryImages.length > 0 ? (
            <ProductGallery
              images={galleryImages}
              name={name || "Preview"}
              thumbnailImage={cardImage}
              onSelectThumbnail={setCardImage}
            />
          ) : (
            <div className="flex aspect-square items-center justify-center rounded-2xl border border-dashed border-border bg-muted">
              <ImageOff className="size-8 text-muted-foreground" />
            </div>
          )}
          <div className="flex flex-col gap-2.5">
            <Field label="Card / thumbnail image">
              <ImageUploadField
                value={cardImage}
                onChange={setCardImage}
                label="Card image"
                scope={category}
              />
            </Field>
            <p className="pt-1 text-xs font-medium text-muted-foreground">
              Gallery images (detail page)
            </p>
            <DndContext
              sensors={dndSensors}
              collisionDetection={closestCenter}
              onDragEnd={handleGalleryDragEnd}
            >
              <SortableContext
                items={gallery.map((g) => g.id)}
                strategy={verticalListSortingStrategy}
              >
                {gallery.map((item, index) => (
                  <SortableGalleryItem
                    key={item.id}
                    id={item.id}
                    url={item.url}
                    index={index}
                    scope={category}
                    removable={gallery.length > 1}
                    isThumbnail={item.url.trim() !== "" && item.url === cardImage}
                    onChange={(url) =>
                      setGallery((prev) =>
                        prev.map((g) => (g.id === item.id ? { ...g, url } : g)),
                      )
                    }
                    onRemove={() =>
                      setGallery((prev) => prev.filter((g) => g.id !== item.id))
                    }
                    onSetThumbnail={() => setCardImage(item.url)}
                  />
                ))}
              </SortableContext>
            </DndContext>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-fit"
              onClick={() =>
                setGallery((prev) => [...prev, { id: crypto.randomUUID(), url: "" }])
              }
            >
              <Plus />
              Add gallery image or YouTube video
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Details</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="URL slug">
            <Input
              required
              value={currentSlug}
              onChange={(e) => {
                setSlug(e.target.value);
                setSlugTouched(true);
              }}
              placeholder="e.g. easee-one"
            />
            {!isNew && currentSlug !== originalId && (
              <p className="text-xs font-normal text-muted-foreground">
                Changing this changes the product&apos;s URL — old links to it
                will stop working.
              </p>
            )}
          </Field>
          <Field label="Product name">
            <Input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          <Field label="Brand">
            <Input
              required
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
            />
          </Field>
          <Field label="SKU">
            <Input value={sku} onChange={(e) => setSku(e.target.value)} />
          </Field>
          <Field label="Colour (optional)">
            <Input
              value={colour}
              onChange={(e) => setColour(e.target.value)}
            />
          </Field>
          <Field label="Variant group (optional)">
            <Input
              value={variantGroup}
              onChange={(e) => setVariantGroup(e.target.value)}
              placeholder="Colour/variant siblings share this"
            />
          </Field>
          <Field label="Tags (comma separated)">
            <Input value={tags} onChange={(e) => setTags(e.target.value)} />
          </Field>
          <Field label="Sort order">
            <Input
              type="number"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
            />
          </Field>
          <div className="flex items-center gap-6 pt-6">
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
              />
              Active (visible on storefront)
            </label>
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
              />
              Featured on home page
            </label>
            {!isSimple && (
              <>
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={octopusPartner}
                onChange={(e) => setOctopusPartner(e.target.checked)}
              />
              Octopus Energy partner
            </label>
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={ovoPartner}
                onChange={(e) => setOvoPartner(e.target.checked)}
              />
              OVO Energy partner
            </label>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {isCharger && (
        <Card>
          <CardHeader>
            <CardTitle>Specification</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Spec summary" className="sm:col-span-2">
              <Input
                value={spec}
                onChange={(e) => setSpec(e.target.value)}
                placeholder="e.g. 7.4kW · Type 2 tethered · 5m cable"
              />
            </Field>
            <Field label="Connection type">
              <Select
                value={connectionType}
                onValueChange={(v) => v && setConnectionType(v)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select connection type" />
                </SelectTrigger>
                <SelectContent>
                  {connectionTypes.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Power output">
              <Input
                value={powerOutput}
                onChange={(e) => setPowerOutput(e.target.value)}
                placeholder="e.g. 7.4kW"
              />
            </Field>
            <Field label="Cable length (optional)">
              <Input
                value={cableLength}
                onChange={(e) => setCableLength(e.target.value)}
                placeholder="e.g. 5m"
              />
            </Field>
            <VatPriceFields label="Price" value={price} onChange={setPrice} locked={pricingLocked} />
            <SaleFields
              onSale={onSale}
              setOnSale={setOnSale}
              salePrice={salePrice}
              setSalePrice={setSalePrice}
              normalPrice={price}
              locked={pricingLocked}
            />
            <Field label="Installation fee (£)">
              <Input
                type="number"
                min={0}
                step="0.01"
                value={installFee}
                onChange={(e) => setInstallFee(e.target.value)}
                readOnly={pricingLocked}
                className={pricingLocked ? "bg-muted" : undefined}
              />
            </Field>
            {priceNote}
            {category === "Residential" && (
              <Field label="Cable length options (comma separated)">
                <Input
                  value={cableLengthOptions}
                  onChange={(e) => setCableLengthOptions(e.target.value)}
                  placeholder="5m, 7.5m, 10m"
                />
              </Field>
            )}
          </CardContent>
        </Card>
      )}

      {category === "Accessory" && (
        <Card>
          <CardHeader>
            <CardTitle>Cable options</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Style">
              <Select value={style} onValueChange={(v) => v && setStyle(v)}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select style" />
                </SelectTrigger>
                <SelectContent>
                  {accessoryStyles.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Phase">
              <Select value={phase} onValueChange={(v) => v && setPhase(v)}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select phase" />
                </SelectTrigger>
                <SelectContent>
                  {accessoryPhases.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field
              label="Length options (comma separated)"
              className="sm:col-span-2"
            >
              <Input
                value={lengthOptions}
                onChange={(e) => setLengthOptions(e.target.value)}
                placeholder="5m, 10m"
              />
            </Field>
            <VatPriceFields label="Price" value={price} onChange={setPrice} locked={pricingLocked} />
            <SaleFields
              onSale={onSale}
              setOnSale={setOnSale}
              salePrice={salePrice}
              setSalePrice={setSalePrice}
              normalPrice={price}
              locked={pricingLocked}
            />
            {priceNote}
          </CardContent>
        </Card>
      )}

      {isSimple && (
        <Card>
          <CardHeader>
            <CardTitle>Pricing</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <VatPriceFields label="Price" value={price} onChange={setPrice} locked={pricingLocked} />
            <SaleFields
              onSale={onSale}
              setOnSale={setOnSale}
              salePrice={salePrice}
              setSalePrice={setSalePrice}
              normalPrice={price}
              locked={pricingLocked}
            />
            {priceNote}
          </CardContent>
        </Card>
      )}

      {category === "Cable" && (
        <Card>
          <CardHeader>
            <CardTitle>Cable type &amp; pack size</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Type (Cables menu)">
              <select
                value={cableAttrs.type}
                onChange={(e) => setCableAttrs((a) => ({ ...a, type: e.target.value as CableType }))}
                className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm"
              >
                {cableTypes.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Family title (shown on the card when sizes are grouped)">
              <Input value={familyTitle} onChange={(e) => setFamilyTitle(e.target.value)} placeholder="e.g. Doncaster Cables Meter Tail Pack …" />
            </Field>
            <Field label="Length (meter tails, e.g. 1m)">
              <Input
                value={cableAttrs.length ?? ""}
                onChange={(e) => setCableAttrs((a) => ({ ...a, length: e.target.value || undefined }))}
              />
            </Field>
            <Field label="Tails size (meter tails, e.g. 2 × 16mm²)">
              <Input
                value={cableAttrs.core ?? ""}
                onChange={(e) => setCableAttrs((a) => ({ ...a, core: e.target.value || undefined }))}
              />
            </Field>
            <p className="text-xs text-muted-foreground sm:col-span-2">
              Meter tail packs sharing a Variant group show as one card, with a length / tails picker and a price grid.
            </p>
          </CardContent>
        </Card>
      )}

      {category === "CircuitProtection" && (
        <Card>
          <CardHeader>
            <CardTitle>Filters</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <p className="text-xs text-muted-foreground sm:col-span-2">
              Tick everything that applies — shoppers use these to filter the
              Circuit Protection page.
            </p>
            {CIRCUIT_PROTECTOR_FILTERS.map((def) => (
              <fieldset key={def.key} className="flex flex-col gap-2">
                <legend className="mb-1 text-sm font-medium">{def.title}</legend>
                {(def.values as readonly string[]).map((value) => (
                  <label key={value} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      className="size-4 accent-primary"
                      checked={(filters[def.key] ?? []).includes(value)}
                      onChange={() => toggleFilter(def.key, value)}
                    />
                    {value}
                  </label>
                ))}
              </fieldset>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Detail page content</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Field label="Description (blank line between paragraphs)">
            <Textarea
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </Field>
          <Field label="Features (one per line)">
            <Textarea
              rows={6}
              value={features}
              onChange={(e) => setFeatures(e.target.value)}
            />
          </Field>
          <Field label="Warranty">
            <Input
              value={warranty}
              onChange={(e) => setWarranty(e.target.value)}
            />
          </Field>

          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium text-foreground">
              Specification table
            </p>
            {specs.map((spec, index) => (
              <div key={index} className="flex items-center gap-2">
                <Input
                  value={spec.section ?? ""}
                  onChange={(e) =>
                    setSpecs((prev) =>
                      prev.map((s, i) =>
                        i === index ? { ...s, section: e.target.value } : s,
                      ),
                    )
                  }
                  placeholder="Section (optional)"
                  aria-label="Section"
                  className="w-40 shrink-0"
                />
                <Input
                  value={spec.label}
                  onChange={(e) =>
                    setSpecs((prev) =>
                      prev.map((s, i) =>
                        i === index ? { ...s, label: e.target.value } : s,
                      ),
                    )
                  }
                  placeholder="Label"
                />
                <Input
                  value={spec.value}
                  onChange={(e) =>
                    setSpecs((prev) =>
                      prev.map((s, i) =>
                        i === index ? { ...s, value: e.target.value } : s,
                      ),
                    )
                  }
                  placeholder="Value"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="shrink-0 text-muted-foreground hover:text-destructive"
                  disabled={specs.length === 1}
                  onClick={() =>
                    setSpecs((prev) => prev.filter((_, i) => i !== index))
                  }
                >
                  <X />
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-fit"
              onClick={() =>
                setSpecs((prev) => [...prev, { label: "", value: "" }])
              }
            >
              <Plus />
              Add spec row
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Datasheets</CardTitle>
        </CardHeader>
        <CardContent>
          <DatasheetsField value={datasheets} onChange={setDatasheets} />
        </CardContent>
      </Card>

      <div className="sticky bottom-0 -mx-4 flex items-center justify-end gap-3 border-t border-border bg-background/95 px-4 py-3 backdrop-blur-sm supports-backdrop-filter:bg-background/80 sm:-mx-6 sm:px-6">
        {!pending && saved && !isDirty && (
          <p className="text-sm font-medium text-success">Saved</p>
        )}
        <Button
          type="button"
          variant="outline"
          nativeButton={false}
          render={<Link href={adminBack} />}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={pending || !isDirty}>
          {pending ? "Saving…" : isNew ? "Create product" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}

function SortableGalleryItem({
  id,
  url,
  index,
  scope,
  removable,
  isThumbnail,
  onChange,
  onRemove,
  onSetThumbnail,
}: {
  id: string;
  url: string;
  index: number;
  scope: ProductCategory;
  removable: boolean;
  isThumbnail: boolean;
  onChange: (url: string) => void;
  onRemove: () => void;
  onSetThumbnail: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex items-start gap-2 ${isDragging ? "z-10 opacity-70" : ""}`}
    >
      <button
        type="button"
        aria-label="Drag to reorder"
        className="mt-2.5 shrink-0 cursor-grab touch-none text-muted-foreground hover:text-foreground active:cursor-grabbing"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-4" />
      </button>
      <div className="flex-1">
        <ImageUploadField
          value={url}
          onChange={onChange}
          label={`Gallery image ${index + 1}`}
          scope={scope}
        />
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className={cn(
          "mt-0.5 shrink-0",
          isThumbnail
            ? "text-primary hover:text-primary"
            : "text-muted-foreground hover:text-primary"
        )}
        // A YouTube video can sit in the gallery but can't be the card image.
        disabled={!url.trim() || isVideoUrl(url)}
        onClick={onSetThumbnail}
        title={isThumbnail ? "Current thumbnail image" : "Set as thumbnail image"}
        aria-label={isThumbnail ? "Current thumbnail image" : "Set as thumbnail image"}
      >
        <Star className={cn("size-4", isThumbnail && "fill-current")} />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="mt-0.5 shrink-0 text-muted-foreground hover:text-destructive"
        disabled={!removable}
        onClick={onRemove}
      >
        <X />
      </Button>
    </div>
  );
}

/**
 * Ex VAT + Inc VAT inputs side by side; typing in either fills the other.
 * The inc-VAT text (`value`) is what's saved; the ex-VAT text is kept as typed
 * so it isn't rewritten mid-typing.
 */
function VatPriceFields({
  label,
  value,
  onChange,
  locked,
  compact,
}: {
  label: string;
  value: string;
  onChange: (incVat: string) => void;
  locked: boolean;
  /** Inside the sale toggle: placeholders instead of field labels. */
  compact?: boolean;
}) {
  const toEx = (inc: string) => (inc.trim() === "" || Number.isNaN(Number(inc)) ? "" : exVatOf(Number(inc)).toFixed(2));
  const [exText, setExText] = useState(() => toEx(value));

  const onEx = (text: string) => {
    setExText(text);
    onChange(text.trim() === "" || Number.isNaN(Number(text)) ? "" : incVatOf(Number(text)).toFixed(2));
  };
  const onInc = (text: string) => {
    onChange(text);
    setExText(toEx(text));
  };

  const inputProps = {
    type: "number" as const,
    min: 0,
    step: "0.01",
    readOnly: locked,
    className: locked ? "bg-muted" : undefined,
  };
  const exLabel = `${label} (£, ex. VAT)`;
  const incLabel = `${label} (£, inc. VAT)`;

  if (compact) {
    return (
      <>
        <Input {...inputProps} value={exText} onChange={(e) => onEx(e.target.value)} placeholder={exLabel} aria-label={exLabel} />
        <Input {...inputProps} value={value} onChange={(e) => onInc(e.target.value)} placeholder={incLabel} aria-label={incLabel} />
      </>
    );
  }
  return (
    <>
      <Field label={exLabel}>
        <Input {...inputProps} value={exText} onChange={(e) => onEx(e.target.value)} />
      </Field>
      <Field label={incLabel}>
        <Input {...inputProps} value={value} onChange={(e) => onInc(e.target.value)} />
      </Field>
    </>
  );
}

/** "On sale" toggle + the sale price it reveals (product pricing cards). */
function SaleFields({
  onSale,
  setOnSale,
  salePrice,
  setSalePrice,
  normalPrice,
  locked,
}: {
  onSale: boolean;
  setOnSale: (on: boolean) => void;
  salePrice: string;
  setSalePrice: (value: string) => void;
  normalPrice: string;
  locked: boolean;
}) {
  const off = Number(normalPrice) - Number(salePrice);
  return (
    <div className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
      <label className="flex h-5 items-center gap-2">
        <input
          type="checkbox"
          className="size-4 accent-primary"
          checked={onSale}
          disabled={locked}
          onChange={(e) => setOnSale(e.target.checked)}
        />
        On sale
      </label>
      {onSale && (
        <>
          <div className="grid grid-cols-2 gap-2">
            <VatPriceFields label="Sale price" value={salePrice} onChange={setSalePrice} locked={locked} compact />
          </div>
          <p className="text-xs font-normal text-muted-foreground">
            {salePrice.trim() !== "" && off > 0
              ? `Shop shows the price slashed with "${formatPercentOff(Number(normalPrice), Number(salePrice))}".`
              : "Sale price (inc. VAT) — must be lower than the price."}
          </p>
        </>
      )}
    </div>
  );
}

function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label
      className={`flex flex-col gap-1.5 text-sm font-medium text-foreground ${className ?? ""}`}
    >
      {label}
      {children}
    </label>
  );
}
