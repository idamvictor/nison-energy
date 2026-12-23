"use client";

import { useId, useState } from "react";

import { formatCurrency } from "@/lib/currency";
import { parseInstallPostcode, quoteInstallation } from "@/lib/installation/pricing";
import { useInstallPostcode } from "@/lib/installation/store";
import { useInstallPricing } from "@/lib/installation/use-install-pricing";
import { cn } from "@/lib/utils";

/**
 * Installation postcode: shows the local installation price where it applies.
 * The price starts at the product's standard fee and only ever comes down.
 * The postcode is remembered for the visit (useInstallPostcode), so the basket
 * and checkout use it too.
 */
export function InstallPostcodeField({
  standardFee,
  showIncludes = true,
  tone = "light",
  className,
}: {
  /** The product's normal installation fee (inc VAT). */
  standardFee: number;
  /** The "Includes up to 10m of cable…" line above the input. */
  showIncludes?: boolean;
  /** "dark" for the checkout form panel. */
  tone?: "light" | "dark";
  className?: string;
}) {
  const id = useId();
  const config = useInstallPricing();
  const saved = useInstallPostcode((s) => s.postcode);
  const setSaved = useInstallPostcode((s) => s.set);
  // What's typed; null = show the remembered postcode.
  const [draft, setDraft] = useState<string | null>(null);
  const [blurred, setBlurred] = useState(false);
  const text = draft ?? saved;

  const parsed = parseInstallPostcode(text, config ?? undefined);
  const quote = quoteInstallation(standardFee, text, config);

  function update(value: string) {
    setDraft(value);
    setBlurred(false);
    const next = parseInstallPostcode(value, config ?? undefined);
    setSaved("error" in next ? "" : next.formatted);
  }

  function commit() {
    setBlurred(true);
    if (!("error" in parsed)) setDraft(parsed.formatted);
  }

  const showError = "error" in parsed && blurred && text.trim() !== "";
  const status = !("error" in parsed)
    ? quote.local
      ? `✓ Local price applied: ${formatCurrency(quote.fee)}`
      : `✓ Your price for ${parsed.outward}: ${formatCurrency(quote.fee)}`
    : showError
      ? parsed.error
      : "Enter your postcode to check your price.";

  return (
    <div className={cn("flex flex-col gap-2 font-normal", className)}>
      {showIncludes && (
        <p className="text-[13px] leading-snug text-muted-foreground">
          Includes up to 10m of cable, its own consumer unit, surge protection, DNO paperwork, testing and certificate.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <input
          id={id}
          type="text"
          value={text}
          onChange={(e) => update(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commit();
            }
          }}
          placeholder="Postcode"
          aria-label="Installation postcode"
          aria-describedby={`${id}-status`}
          aria-invalid={showError || undefined}
          autoComplete="postal-code"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={10}
          className={cn(
            "h-10 w-38 rounded-lg border border-input bg-background px-3 text-foreground text-sm uppercase outline-none placeholder:normal-case placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
            showError && "border-destructive ring-1 ring-destructive/30",
          )}
        />
        <p
          id={`${id}-status`}
          role="status"
          className={cn(
            "min-w-40 flex-1 text-[13px] leading-snug",
            !("error" in parsed)
              ? tone === "dark" ? "font-semibold text-[#7fe3a1]" : "font-semibold text-success"
              : showError
                ? tone === "dark" ? "text-[#ffb4ab]" : "text-destructive"
                : tone === "dark" ? "text-white/70" : "text-muted-foreground",
          )}
        >
          {status}
        </p>
      </div>
    </div>
  );
}

/**
 * The installation fee to show for `standardFee` at the remembered postcode.
 * `fromPrice` is the local price to advertise ("from £420") while no postcode
 * is known and the local price is lower; null once a postcode is set.
 */
export function useQuotedInstallFee(standardFee: number) {
  const config = useInstallPricing();
  const postcode = useInstallPostcode((s) => s.postcode);
  const fromPrice =
    !postcode && config?.enabled && config.localPrice < standardFee ? config.localPrice : null;
  return { ...quoteInstallation(standardFee, postcode, config), postcode, fromPrice };
}
