import Link from "next/link";
import { ArrowRight, Camera } from "lucide-react";

import { cn } from "@/lib/utils";

/** Slim inline CTA on the residential grant pages: start the virtual survey. */
export function SurveyCtaCard({ className }: { className?: string }) {
  return (
    <aside
      className={cn(
        "relative flex flex-col gap-3 overflow-hidden rounded-xl border border-border bg-card py-3 pr-3 pl-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:gap-4",
        className,
      )}
    >
      <span aria-hidden className="absolute inset-y-0 left-0 w-1 bg-linear-to-b from-primary to-accent" />
      <div className="flex items-center gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary-ink">
          <Camera className="size-4" aria-hidden />
        </span>
        <p className="text-sm leading-snug text-foreground/80">
          <strong className="font-semibold text-foreground">Think you qualify?</strong> Upload a quick photo of your
          parking spot &amp; fuse box and get your installation confirmed before you order.
        </p>
      </div>
      <Link
        href="/virtual-survey"
        className="group inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-ink px-4 text-sm font-semibold text-white transition-colors hover:bg-ink/90 focus-visible:ring-3 focus-visible:ring-ink/30 focus-visible:outline-none"
      >
        Start your virtual survey
        <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
      </Link>
    </aside>
  );
}
