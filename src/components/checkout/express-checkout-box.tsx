"use client";

import Link from "next/link";

import { ExpressWallets, WalletButtonsWaiting, WalletSkeleton } from "@/components/checkout/express-wallets";
import { StripeCheckoutProvider, stripeConfigured } from "@/components/checkout/stripe-payment";
import { useCheckoutSession } from "@/components/checkout/use-checkout-session";
import { useInView } from "@/components/checkout/use-in-view";
import type { OrderLineInput } from "@/lib/orders/types";
import { InstallPostcodeField } from "@/components/shared/install-postcode-field";

/**
 * Apple Pay / Google Pay / PayPal for a given set of lines — used on the cart
 * and as "buy now" on product pages. Opens its own server-priced wallet
 * session; the wallet supplies name, address and payment. While
 * `disabledReason` is set (e.g. no installation chosen) the buttons show but
 * explain what's missing. Hidden for quote-only items (no online price).
 */
export function ExpressCheckoutBox({
  lines,
  label,
  disabledReason,
  onBlockedAttempt,
  keepCart = false,
  eager = false,
}: {
  lines: OrderLineInput[];
  /** Divider text above the buttons, e.g. "or pay with". */
  label: string;
  disabledReason?: string | null;
  /** Called when a button is tapped while `disabledReason` is set (e.g. highlight the missing field). */
  onBlockedAttempt?: () => void;
  /** Product-page buy-now: don't empty the basket after paying. */
  keepCart?: boolean;
  /** Product pages: open the wallet session straight away (the buttons sit just under "Add to Cart"). */
  eager?: boolean;
}) {
  const payable = lines.length > 0 && lines.every((line) => line.unitPrice != null);
  // Installation is priced by postcode, and wallets only share the address
  // after paying, so ask for the installation postcode before the buttons work.
  const unpricedInstall = lines.find((l) => l.options?.installation === "standard" && !l.options.postcode);
  const askPostcode = Boolean(unpricedInstall) && !disabledReason;
  const waitingReason = disabledReason || (askPostcode ? "Enter your installation postcode to see your price." : null);
  // No Stripe call until the buttons are about to be seen (unless eager).
  const [boxRef, inView] = useInView<HTMLDivElement>();
  const enabled = payable && stripeConfigured && !waitingReason && (eager || inView);
  const { session, error, discard } = useCheckoutSession("wallet", JSON.stringify(lines), enabled, { keepCart });

  if (!payable || !stripeConfigured) return null;

  return (
    <div ref={boxRef} className="flex flex-col gap-2.5">
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        {label}
        <span className="h-px flex-1 bg-border" />
      </div>
      {askPostcode && unpricedInstall && (
        <InstallPostcodeField
          showIncludes={false}
          standardFee={
            (unpricedInstall.options as { standardInstallFee?: number } | undefined)?.standardInstallFee ??
            unpricedInstall.options?.installFee ??
            0
          }
        />
      )}
      {waitingReason ? (
        <WalletButtonsWaiting reason={waitingReason} onAttempt={onBlockedAttempt} />
      ) : error ? (
        <p className="text-center text-xs text-destructive">{error}</p>
      ) : session ? (
        <StripeCheckoutProvider key={session.clientSecret} clientSecret={session.clientSecret} onSessionError={discard}>
          <ExpressWallets />
        </StripeCheckoutProvider>
      ) : (
        <WalletSkeleton />
      )}
      <p className="text-center text-xs text-muted-foreground">
        By paying you agree to our{" "}
        <Link
          href="/terms-of-sale"
          target="_blank"
          className="font-medium text-primary-ink underline underline-offset-2"
        >
          Terms and Conditions of Sale
        </Link>
        .
      </p>
    </div>
  );
}
