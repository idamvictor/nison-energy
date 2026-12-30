import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export type HeroHighlight = {
  /** Icon chip content (a lucide icon, star row, badge logos…). */
  icon: ReactNode;
  title: ReactNode;
  /** Makes the whole card a link. */
  href?: string;
};

/**
 * Category hero for Residential / Commercial chargers: full-bleed photo under a
 * layered ink gradient, eyebrow pill, title, CTAs (children) and the trust
 * strip as frosted "highlight" cards stacked on the right (under the text on mobile).
 */
export function ChargerHero({
  image,
  imageAlt,
  eyebrow,
  title,
  subtitle,
  highlights,
  imagePosition = "center",
  imageRight = false,
  children,
}: {
  image: string;
  imageAlt: string;
  eyebrow: ReactNode;
  title: string;
  subtitle: ReactNode;
  highlights: HeroHighlight[];
  /** CSS object-position, to keep the subject in frame on narrow screens. */
  imagePosition?: string;
  /**
   * Desktop: the photo fills only the right ~60% (less cropping, so a squarer
   * photo shows more of itself), blending into the ink on its left edge.
   */
  imageRight?: boolean;
  children?: ReactNode;
}) {
  return (
    <section className="relative isolate overflow-hidden bg-ink text-white">
      <div className={cn("absolute inset-y-0 right-0 -z-20 w-full", imageRight && "lg:w-[60%]")}>
        <Image
          src={image}
          alt={imageAlt}
          fill
          priority
          sizes={imageRight ? "(min-width: 1024px) 60vw, 100vw" : "100vw"}
          className="object-cover"
          style={{ objectPosition: imagePosition }}
        />
        {imageRight && (
          <div aria-hidden className="absolute inset-y-0 left-0 hidden w-2/5 bg-linear-to-r from-ink to-transparent lg:block" />
        )}
      </div>
      {/* Readable on the left, photo shows through on the right; fades at the bottom. */}
      <div
        aria-hidden
        className={cn(
          "absolute inset-0 -z-10 bg-linear-to-r from-ink max-lg:via-ink/80 max-lg:to-ink/55",
          imageRight ? "lg:via-ink/40 lg:to-transparent" : "via-ink/85 to-ink/10",
        )}
      />
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-2/5 bg-linear-to-t from-ink/90 to-transparent" />
      <div aria-hidden className="absolute -top-32 -left-24 -z-10 size-[420px] rounded-full bg-primary/15 blur-[110px]" />

      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-6 px-4 py-9 sm:px-6 sm:py-10 lg:min-h-[340px] lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-12 lg:px-8">
        <div className="max-w-xl">
          <p className="inline-flex flex-wrap items-center gap-x-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-medium tracking-wide text-white/90 ring-1 ring-white/20 backdrop-blur-sm sm:text-xs">
            <span aria-hidden className="size-1.5 rounded-full bg-primary" />
            {eyebrow}
          </p>
          <h1 className="mt-3.5 font-heading text-3xl leading-[1.1] font-semibold tracking-[-0.025em] sm:text-4xl">
            {title}
          </h1>
          <div className="mt-2.5 max-w-lg text-sm leading-relaxed text-white/75 sm:text-[15px]">{subtitle}</div>
          {children}
        </div>

        <ul className="flex flex-col gap-2.5">
          {highlights.map((item, index) => {
            const body = (
              <>
                <span className="flex h-9 min-w-9 shrink-0 items-center justify-center rounded-lg bg-white/12 px-1.5 text-primary ring-1 ring-white/15">
                  {item.icon}
                </span>
                <span className="text-[13px] leading-snug font-medium text-white">{item.title}</span>
              </>
            );
            const cardClass =
              "flex items-center gap-3 rounded-xl bg-ink/45 px-3 py-2.5 ring-1 ring-white/15 backdrop-blur-md";
            return (
              <li key={index}>
                {item.href ? (
                  <Link href={item.href} className={cn(cardClass, "transition-colors hover:bg-ink/60")}>
                    {body}
                  </Link>
                ) : (
                  <div className={cardClass}>{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
