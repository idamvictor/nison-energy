import { formatCurrency } from "@/lib/currency";
import { formatPercentOff, type Sale } from "@/lib/catalog/sale";
import { installWas } from "@/lib/orders/installation-sale";
import { cn } from "@/lib/utils";

/**
 * Red "16% off" pill (product image corner, price block). `inline` is accepted
 * for price-row callers but no longer changes the layout.
 */
export function SaleBadge({ sale, className }: { sale: Sale; inline?: boolean; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center rounded-full bg-[#b3122e] px-2.5 py-1 text-xs font-bold text-white shadow-sm",
        className,
      )}
    >
      {formatPercentOff(sale.was, sale.was - sale.off)}
    </span>
  );
}

/**
 * "+£499.00" for an installation option — plus the slashed pre-sale price
 * and an orange "Sale" pill while the installation sale runs. With `from`
 * (no postcode yet, local price lower) it reads "from £420" instead.
 */
export function InstallFee({ fee, from, className }: { fee: number; from?: number | null; className?: string }) {
  if (from != null) {
    return (
      <span className={cn("whitespace-nowrap", className)}>
        from {formatCurrency(from).replace(/\.00$/, "")}
      </span>
    );
  }
  const was = installWas(fee);
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap", className)}>
      +{formatCurrency(fee)}
      {was != null && (
        <>
          <WasPrice amount={was} className="text-xs" />
          <span className="rounded-full bg-accent-strong px-1.5 py-px text-[10px] font-semibold uppercase leading-4 text-accent-foreground">
            Sale
          </span>
        </>
      )}
    </span>
  );
}

/** The slashed pre-sale price, shown next to the current price. */
export function WasPrice({ amount, className }: { amount: number; className?: string }) {
  return (
    <s className={cn("font-normal text-muted-foreground decoration-1", className)}>
      <span className="sr-only">Was </span>
      {formatCurrency(amount)}
    </s>
  );
}
