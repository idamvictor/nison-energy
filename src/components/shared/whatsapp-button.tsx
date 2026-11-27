"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";

import { WhatsAppIcon } from "@/components/shared/social-icons";
import { cn } from "@/lib/utils";
import { contextualMessage, rememberWhatsAppClick, whatsappUrl } from "@/lib/whatsapp";

// Pages where a floating chat bubble would get in the way.
const HIDDEN_PREFIXES = ["/admin", "/sign-in", "/forgot-password", "/reset-password", "/price-review"];
// Pages where the timed nudge would distract (paying).
const NO_NUDGE_PREFIXES = ["/checkout", "/cart"];

const NUDGE_DELAY_MS = 2000;
const NUDGE_TEXT = "Need help with an order, EV charger installation, or the OZEV grant?";

/** Builds the link at click time so the message names the current page. */
function openWithPageMessage(e: React.MouseEvent<HTMLAnchorElement>) {
  e.currentTarget.href = whatsappUrl(contextualMessage(document.title));
  rememberWhatsAppClick();
}

/**
 * Floating "WhatsApp" pill — the site's main direct line to the team.
 * Always labelled (collapses to the icon while scrolling down on phones), a
 * pulse every ~10s, and a nudge bubble on every page load / refresh (closing
 * it lasts until the next full load; in-site navigation keeps it closed).
 */
export function WhatsAppButton() {
  const pathname = usePathname();
  const hidden = HIDDEN_PREFIXES.some((p) => pathname.startsWith(p));
  const nudgeAllowed = !hidden && !NO_NUDGE_PREFIXES.some((p) => pathname.startsWith(p));

  const [collapsed, setCollapsed] = useState(false);
  const [nudge, setNudge] = useState(false);

  // Phones: tuck the label away while scrolling down, bring it back on scroll-up or stop.
  useEffect(() => {
    if (hidden) return;
    let lastY = window.scrollY;
    let idle: ReturnType<typeof setTimeout> | undefined;
    const onScroll = () => {
      const y = window.scrollY;
      if (y > lastY + 4 && y > 160) setCollapsed(true);
      else if (y < lastY - 4) setCollapsed(false);
      lastY = y;
      clearTimeout(idle);
      idle = setTimeout(() => setCollapsed(false), 900);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      clearTimeout(idle);
    };
  }, [hidden]);

  // Nudge shortly after every full page load (mount happens once per load).
  useEffect(() => {
    const timer = setTimeout(() => setNudge(true), NUDGE_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  if (hidden) return null;
  const showNudge = nudge && nudgeAllowed;

  return (
    <div className="fixed right-[max(1.25rem,env(safe-area-inset-right))] bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-40 flex flex-col items-end transition-[bottom] duration-300 [[data-compare-bar]_&]:bottom-[calc(var(--compare-bar-h,5rem)+0.75rem)]">
      {showNudge && (
        <div
          role="status"
          className="relative mb-3 w-[min(17rem,calc(100vw-2.5rem))] rounded-2xl bg-white p-4 pr-9 text-sm text-foreground shadow-[0_16px_40px_-12px_rgb(0_0_0/0.35)] ring-1 ring-black/5 motion-safe:animate-[whatsapp-nudge-in_0.35s_cubic-bezier(0.22,1,0.36,1)_both]"
        >
          <a
            href={whatsappUrl()}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              openWithPageMessage(e);
              setNudge(false);
            }}
            className="block focus-visible:outline-none"
          >
            <span className="mb-1 flex items-center gap-1.5 font-semibold">
              <span aria-hidden className="size-2 rounded-full bg-[#25D366]" />
              Ocunio Energy team
            </span>
            <span className="text-foreground/75">{NUDGE_TEXT}</span>
            <span className="mt-2 block font-semibold text-[#128C7E]">Chat with us on whatsapp →</span>
          </a>
          <button
            type="button"
            onClick={() => setNudge(false)}
            aria-label="Dismiss"
            className="absolute top-2 right-2 flex size-7 items-center justify-center rounded-full text-foreground/50 transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <X className="size-4" />
          </button>
          {/* Tail pointing at the button. */}
          <span aria-hidden className="absolute -bottom-1.5 right-6 size-3 rotate-45 bg-white" />
        </div>
      )}

      <a
        href={whatsappUrl()}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with us on WhatsApp"
        onClick={(e) => {
          openWithPageMessage(e);
          setNudge(false);
        }}
        className="group flex h-12 items-center rounded-full bg-[#25D366] text-white shadow-[0_10px_28px_-6px_rgba(37,211,102,0.7)] ring-4 ring-white transition-transform duration-200 hover:scale-[1.03] focus-visible:ring-[#128C7E]/60 focus-visible:outline-none active:scale-95"
      >
        <span
          className={cn(
            "overflow-hidden pl-4 text-sm font-semibold whitespace-nowrap transition-[max-width,opacity,padding] duration-300 motion-reduce:transition-none",
            collapsed ? "max-w-60 max-sm:max-w-0 max-sm:pl-0 max-sm:opacity-0" : "max-w-60",
          )}
        >
          WhatsApp
        </span>
        <span className="relative flex size-12 shrink-0 items-center justify-center">
          <span
            aria-hidden
            className="absolute inset-1 rounded-full bg-[#25D366] opacity-0 motion-safe:animate-[whatsapp-pulse_10s_ease-out_1.5s_infinite]"
          />
          <WhatsAppIcon className="relative size-6" />
          {/* "We're online" dot. */}
          <span aria-hidden className="absolute top-2.5 right-2.5 size-2.5 rounded-full bg-white ring-2 ring-[#25D366]" />
        </span>
      </a>
    </div>
  );
}
