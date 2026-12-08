"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Counts up to `target` (pence-accurate) the first time the element scrolls into view. */
export function useCountUp<T extends HTMLElement>(target: number, duration = 900) {
  const ref = useRef<T>(null);
  const [value, setValue] = useState(target);
  const played = useRef(false);

  useEffect(() => {
    const node = ref.current;
    if (!node || played.current || prefersReducedMotion()) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || played.current) return;
        played.current = true;
        observer.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - t, 3);
          setValue(Math.round(target * 100 * eased) / 100);
          if (t < 1) requestAnimationFrame(tick);
        };
        setValue(0);
        requestAnimationFrame(tick);
      },
      { threshold: 0.5 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [target, duration]);

  return [ref, value] as const;
}

/** Square white panel section with an optional heading. */
export function Panel({ title, aside, children, className }: { title?: ReactNode; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("border border-[var(--deal-line)] bg-white p-5 sm:p-6", className)}>
      {(title || aside) && (
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          {title && <h2 className="font-heading text-lg font-semibold tracking-[-0.02em] text-foreground sm:text-xl">{title}</h2>}
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

/** Small square tick used across the deal lists. */
export function TickMark({ className }: { className?: string }) {
  return (
    <span className={cn("grid size-5.5 shrink-0 place-items-center bg-success/15 text-success", className)}>
      <Check className="size-3.5" strokeWidth={3} />
    </span>
  );
}

/** Square selectable tile (radio-like) with a check marker that pops in when chosen. */
export function ChoiceTile({
  selected,
  onSelect,
  title,
  hint,
  icon,
  className,
}: {
  selected: boolean;
  onSelect: () => void;
  title: string;
  hint?: string;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "deal-press group relative flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left transition-[box-shadow,background-color] duration-300 ease-[var(--ease-reveal)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-ink",
        selected ? "bg-secondary/40 shadow-[inset_4px_0_0_var(--accent)]" : "bg-white hover:bg-[var(--deal-wash)]",
        className,
      )}
    >
      {icon && <span className={cn("grid size-9 shrink-0 place-items-center transition-colors", selected ? "bg-foreground text-background" : "bg-[var(--deal-wash)] text-foreground")}>{icon}</span>}
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold text-foreground">{title}</span>
        {hint && <span className="mt-0.5 block text-[13px] leading-snug text-muted-foreground">{hint}</span>}
      </span>
      <span
        className={cn(
          "grid size-6 shrink-0 place-items-center ring-1 ring-inset transition-colors",
          selected ? "bg-foreground text-background ring-foreground" : "ring-[var(--deal-line-strong)]",
        )}
      >
        {selected && <Check key="on" className="deal-check-in size-3.5" strokeWidth={3} />}
      </span>
    </button>
  );
}

/** A question block for the home step; fades in when revealed. */
export function Question({
  label,
  children,
  note,
  eyebrow,
  description,
  columns = 2,
}: {
  label: string;
  children: ReactNode;
  note?: ReactNode;
  /** e.g. "Question 1 of 3". */
  eyebrow?: string;
  /** Line(s) under the question. */
  description?: ReactNode;
  columns?: 2 | 3;
}) {
  return (
    <fieldset className="deal-reveal">
      {eyebrow && (
        <p className="mb-1.5 font-mono text-[11px] font-semibold tracking-[0.12em] text-primary-ink uppercase">{eyebrow}</p>
      )}
      <legend className={cn("text-[15px] font-semibold text-foreground", description ? "mb-1" : "mb-3")}>{label}</legend>
      {description && <div className="mb-3 flex flex-col gap-1 text-[13.5px] leading-snug text-muted-foreground">{description}</div>}
      {/* List-group rows (columns kept for API compatibility; rows always stack) */}
      <div
        role="radiogroup"
        aria-label={label}
        data-columns={columns}
        className="flex flex-col divide-y divide-[var(--deal-line)] border border-[var(--deal-line-strong)]"
      >
        {children}
      </div>
      {note}
    </fieldset>
  );
}

export function Note({ tone = "info", children }: { tone?: "info" | "warn" | "good"; children: ReactNode }) {
  return (
    <p
      className={cn(
        "deal-reveal mt-3 border-l-2 px-3 py-2 text-[13px] leading-snug",
        tone === "info" && "border-primary-ink bg-secondary/50 text-foreground/80",
        tone === "warn" && "border-accent bg-accent/8 text-foreground/80",
        tone === "good" && "border-success bg-success/8 text-foreground/85",
      )}
    >
      {children}
    </p>
  );
}
