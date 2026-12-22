"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatCurrency } from "@/lib/currency";
import { deleteInstallArea, saveInstallArea, saveInstallPricing } from "@/lib/installation/actions";
import { isUkDistrict, quoteInstallation, splitDistricts, type InstallPricingConfig } from "@/lib/installation/pricing";
import type { AdminInstallArea } from "@/lib/installation/queries";
import { cn } from "@/lib/utils";

type Initial = { localPrice: number; enabled: boolean; areas: AdminInstallArea[] };
type Message = { kind: "ok" | "error" | "warning"; text: string } | null;

const cardClass = "rounded-xl border border-border bg-card p-5";

function Feedback({ message }: { message: Message }) {
  if (!message) return null;
  return (
    <p
      role="status"
      className={cn(
        "text-sm",
        message.kind === "error" ? "text-destructive" : message.kind === "warning" ? "text-amber-700" : "text-success",
      )}
    >
      {message.text}
    </p>
  );
}

export function InstallPricingEditor({ initial }: { initial: Initial }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const config: InstallPricingConfig = {
    enabled: initial.enabled,
    localPrice: initial.localPrice,
    areas: initial.areas.filter((a) => a.active).map((a) => ({ name: a.name, districts: a.districts })),
  };
  const totalDistricts = config.areas.reduce((n, a) => n + a.districts.length, 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 lg:grid-cols-2">
        <SettingsCard initial={initial} onSaved={() => router.refresh()} />
        <TestCard config={config} />
      </div>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-heading text-base font-semibold text-foreground">Local areas</h3>
            <p className="text-sm text-muted-foreground">
              {config.areas.length} active areas, {totalDistricts} postcode districts. Use the first half of a postcode,
              for example SG1 or SW1A.
            </p>
          </div>
          {!adding && (
            <Button variant="outline" onClick={() => setAdding(true)}>
              <Plus className="size-4" /> Add area
            </Button>
          )}
        </div>
        {adding && (
          <AreaCard
            area={null}
            onDone={(saved) => {
              setAdding(false);
              if (saved) router.refresh();
            }}
          />
        )}
        {initial.areas.map((area) => (
          <AreaCard key={`${area.id}-${area.districts.join(",")}-${area.active}`} area={area} onDone={() => router.refresh()} />
        ))}
      </section>
    </div>
  );
}

function SettingsCard({ initial, onSaved }: { initial: Initial; onSaved: () => void }) {
  const [price, setPrice] = useState(String(initial.localPrice));
  const [enabled, setEnabled] = useState(initial.enabled);
  const [message, setMessage] = useState<Message>(null);
  const [pending, startTransition] = useTransition();
  const amount = Number(price);

  return (
    <form
      className={cn(cardClass, "flex flex-col gap-4")}
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const result = await saveInstallPricing({ localPrice: amount, enabled });
          setMessage(result.ok ? { kind: "ok", text: "Saved. The site uses the new price straight away." } : { kind: "error", text: result.error });
          if (result.ok) onSaved();
        });
      }}
    >
      <h3 className="font-heading text-base font-semibold text-foreground">Local price</h3>
      <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
        Price per charger installed (£ inc VAT)
        <Input
          inputMode="decimal"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          className="h-10 max-w-40"
        />
        <span className="font-normal text-muted-foreground">
          {Number.isFinite(amount) && amount > 0
            ? `${formatCurrency(Math.round((amount / 1.2) * 100) / 100)} ex VAT`
            : "Enter an amount in pounds."}{" "}
          Never charged above a charger&apos;s own installation fee.
        </span>
      </label>
      <label className="flex items-center gap-2 text-sm text-foreground">
        <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} className="size-4" />
        Local pricing is on (untick to charge the standard fee everywhere)
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
        <Feedback message={message} />
      </div>
    </form>
  );
}

function TestCard({ config }: { config: InstallPricingConfig }) {
  const [postcode, setPostcode] = useState("");
  const [standard, setStandard] = useState("499");
  const fee = Number(standard) || 0;
  const quote = quoteInstallation(fee, postcode, config);

  return (
    <div className={cn(cardClass, "flex flex-col gap-4")}>
      <h3 className="font-heading text-base font-semibold text-foreground">Test a postcode</h3>
      <div className="flex flex-wrap gap-3">
        <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
          Postcode
          <Input value={postcode} onChange={(e) => setPostcode(e.target.value)} placeholder="SG1 1AB" className="h-10 w-40 uppercase" />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
          Charger&apos;s installation fee (£)
          <Input inputMode="decimal" value={standard} onChange={(e) => setStandard(e.target.value)} className="h-10 w-32" />
        </label>
      </div>
      <p className="text-sm text-foreground" role="status">
        {!postcode.trim()
          ? "Uses the saved settings and active areas."
          : quote.postcode == null
            ? "Not a valid postcode, so the standard fee applies."
            : quote.local
              ? `${quote.postcode} → local (${quote.area}): ${formatCurrency(quote.fee)}`
              : `${quote.postcode} → standard: ${formatCurrency(quote.fee)}`}
      </p>
    </div>
  );
}

function AreaCard({ area, onDone }: { area: AdminInstallArea | null; onDone: (saved: boolean) => void }) {
  const [name, setName] = useState(area?.name ?? "");
  const [districts, setDistricts] = useState(area?.districts.join(" ") ?? "");
  const [note, setNote] = useState(area?.note ?? "");
  const [active, setActive] = useState(area?.active ?? true);
  const [message, setMessage] = useState<Message>(null);
  const [pending, startTransition] = useTransition();
  const codes = splitDistricts(districts);
  const bad = codes.filter((c) => !isUkDistrict(c));

  return (
    <form
      className={cn(cardClass, "flex flex-col gap-3", !active && "opacity-70")}
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const result = await saveInstallArea({ id: area?.id, name, districts, note, active });
          if (!result.ok) return setMessage({ kind: "error", text: result.error });
          setMessage(result.warning ? { kind: "warning", text: `Saved. ${result.warning}` } : { kind: "ok", text: "Saved." });
          onDone(true);
        });
      }}
    >
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-1 flex-col gap-1.5 text-sm font-medium text-foreground">
          Area name (customers see this)
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Stevenage" className="h-10" />
        </label>
        <label className="flex items-center gap-2 pb-2.5 text-sm text-foreground">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="size-4" />
          Active
        </label>
      </div>
      <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
        Postcode districts ({codes.length})
        <Textarea
          value={districts}
          onChange={(e) => setDistricts(e.target.value)}
          rows={Math.min(8, Math.max(2, Math.ceil(codes.length / 14)))}
          placeholder="SG1 SG2"
          className="font-mono text-sm uppercase"
        />
        {bad.length > 0 && (
          <span className="font-normal text-destructive">Not postcode districts: {bad.join(", ")}</span>
        )}
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
        Note (staff only)
        <Input value={note} onChange={(e) => setNote(e.target.value)} className="h-10" />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : area ? "Save area" : "Add area"}
        </Button>
        {area ? (
          <Button
            type="button"
            variant="ghost"
            className="text-destructive"
            disabled={pending}
            onClick={() => {
              if (!window.confirm(`Delete “${area.name}”? Its districts go back to the standard price.`)) return;
              startTransition(async () => {
                const result = await deleteInstallArea(area.id);
                if (!result.ok) return setMessage({ kind: "error", text: result.error });
                onDone(true);
              });
            }}
          >
            <Trash2 className="size-4" /> Delete
          </Button>
        ) : (
          <Button type="button" variant="ghost" onClick={() => onDone(false)}>
            Cancel
          </Button>
        )}
        <Feedback message={message} />
      </div>
    </form>
  );
}
