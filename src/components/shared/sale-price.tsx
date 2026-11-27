import { formatCurrency } from "@/lib/currency";
import { formatPercentOff, type Sale } from "@/lib/catalog/sale";
import { installWas } from "@/lib/orders/installation-sale";
import { cn } from "@/lib/utils";

/**
 * Black Friday switch: while true, every product on sale (compareAtPrice above
 * price — the admin sale toggle) also shows a "BLACK FRIDAY" badge. Set to
 * false and deploy to switch it off.
 */
export const BLACK_FRIDAY = true;

/** Black "BLACK FRIDAY" pill, shown with the % off pill while BLACK_FRIDAY is on. */
export function BlackFridayBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center rounded-full bg-black px-2.5 py-1 text-xs font-extrabold tracking-wide text-white shadow-sm ring-1 ring-white/20",
        className,
      )}
    >
      <span aria-hidden className="mr-1">⚡️</span>
      Black Friday deal
    </span>
  );
}

/**
 * Red "16% off" pill (product image corner, price block), with the Black
 * Friday badge above it on cards, or beside it (`inline`) in price rows.
 */
export function SaleBadge({ sale, inline, className }: { sale: Sale; inline?: boolean; className?: string }) {
  const percent = (
    <span
      className={cn(
        "inline-flex w-fit items-center rounded-full bg-[#b3122e] px-2.5 py-1 text-xs font-bold text-white shadow-sm",
        className,
      )}
    >
      {formatPercentOff(sale.was, sale.was - sale.off)}
    </span>
  );
  if (!BLACK_FRIDAY) return percent;
  return (
    <span className={inline ? "inline-flex flex-wrap items-center gap-2" : "inline-flex flex-col items-start gap-1.5"}>
      <BlackFridayBadge />
      {percent}
    </span>
  );
}

/**
 * "+£499.00" for an installation option — plus the slashed pre-sale price
 * and an orange "Sale" pill while the installation sale runs.
 */
export function InstallFee({ fee, className }: { fee: number; className?: string }) {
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
