import Link from "next/link";
import { ClipboardCheck } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * "Start your virtual survey" for charger purchase panels — sits under the
 * WhatsApp CTA with the same outline shape, in ink.
 */
export function SurveyCta({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Link
        href="/virtual-survey"
        className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-ink bg-ink/[0.04] px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-ink hover:text-white focus-visible:ring-3 focus-visible:ring-ink/30 focus-visible:outline-none"
      >
        <ClipboardCheck className="size-5" />
        Start your virtual survey
      </Link>
      <p className="text-center text-xs text-muted-foreground">
        Photos of your fuse board &amp; parking — about 10 minutes. Get your installation confirmed before you order.
      </p>
    </div>
  );
}
