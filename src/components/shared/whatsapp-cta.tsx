"use client";

import type { CSSProperties } from "react";

import { WhatsAppIcon } from "@/components/shared/social-icons";
import { cn } from "@/lib/utils";
import { contextualMessage, rememberWhatsAppClick, whatsappUrl } from "@/lib/whatsapp";

/**
 * Inline "ask us on WhatsApp" button for the places customers decide (product
 * panels, cart, checkout, hero). Pass `message` for a fixed pre-fill (e.g.
 * productMessage(name)); without it the message names the current page.
 */
export function WhatsAppCta({
  message,
  label = "Questions? Ask us on WhatsApp",
  variant = "outline",
  className,
  iconClassName,
  style,
}: {
  message?: string;
  label?: string;
  /** outline: full-width green outline button; link: compact text link. */
  variant?: "outline" | "link";
  className?: string;
  iconClassName?: string;
  style?: CSSProperties;
}) {
  return (
    <a
      href={whatsappUrl(message)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => {
        if (!message) e.currentTarget.href = whatsappUrl(contextualMessage(document.title));
        rememberWhatsAppClick();
      }}
      style={style}
      className={cn(
        variant === "outline"
          ? "flex w-full items-center justify-center gap-2 rounded-lg border-2 border-[#25D366] bg-[#25D366]/8 px-4 py-2.5 text-sm font-semibold text-[#128C7E] transition-colors hover:bg-[#25D366] hover:text-white focus-visible:ring-3 focus-visible:ring-[#25D366]/40 focus-visible:outline-none"
          : "inline-flex items-center gap-1.5 text-sm font-semibold text-[#128C7E] underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none",
        className,
      )}
    >
      <WhatsAppIcon className={cn(variant === "outline" ? "size-5" : "size-4", iconClassName)} />
      {label}
    </a>
  );
}
