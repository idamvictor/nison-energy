"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Cookie, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { OPEN_EVENT, readCookieChoice, saveCookieChoice, subscribeCookieChoice } from "@/lib/analytics";

/**
 * Asks for consent to analytics cookies (Google Analytics) until the visitor
 * chooses. Their choice is remembered on this device; "Cookie settings" in
 * the footer reopens it. Not shown in the admin.
 */
export function CookieBanner() {
  const pathname = usePathname();
  // undefined on the server / first render, so the HTML matches; then the stored choice.
  const choice = useSyncExternalStore(subscribeCookieChoice, readCookieChoice, () => undefined);
  const [reopened, setReopened] = useState(false);

  useEffect(() => {
    const open = () => setReopened(true);
    window.addEventListener(OPEN_EVENT, open);
    return () => window.removeEventListener(OPEN_EVENT, open);
  }, []);

  if (choice === undefined || pathname.startsWith("/admin")) return null;
  if (choice !== null && !reopened) return null;

  const decide = (value: "granted" | "denied") => {
    saveCookieChoice(value);
    setReopened(false);
  };

  return (
    <div
      role="region"
      aria-label="Cookie consent"
      // z-45: above the sticky header and WhatsApp button (z-40), below open
      // sheets / dialogs (z-50) — it must never sit on top of the mobile menu.
      className="fixed inset-x-4 bottom-4 z-45 sm:right-auto sm:max-w-md"
    >
      {/* Never taller than the screen (short in-app browsers, e.g. Facebook on iPhone). */}
      <div className="relative max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl border border-border bg-background p-4 shadow-2xl sm:p-5">
        {/* Always-visible close (= Reject: no consent) in case the buttons sit behind a browser toolbar. */}
        <button
          type="button"
          onClick={() => decide("denied")}
          aria-label="Close"
          className="absolute top-2 right-2 flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <X className="size-4.5" />
        </button>
        <div className="flex items-start gap-3 pr-7">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary-ink">
            <Cookie className="size-4.5" />
          </span>
          <div>
            <p className="font-heading text-sm font-semibold text-foreground">We use cookies</p>
            <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
              We&apos;d like to use analytics cookies (Google Analytics) to understand how the site is used and
              improve it. Essential cookies for your basket and account are always on.{" "}
              <Link href="/privacy-policy" className="font-medium text-primary-ink underline-offset-2 hover:underline">
                Privacy policy
              </Link>
            </p>
          </div>
        </div>
        <div className="mt-3 flex gap-2 sm:mt-4">
          <Button className="flex-1" onClick={() => decide("granted")}>
            Accept
          </Button>
          <Button variant="outline" className="flex-1" onClick={() => decide("denied")}>
            Reject
          </Button>
        </div>
      </div>
    </div>
  );
}
