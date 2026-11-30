import type { ReactNode } from "react";
import { Download } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Building blocks for the grant guides' Steps 2 & 3 (the client's designs):
// numbered step cards, document cards, callouts, downloads, the GOV.UK portal
// checklist with Ocunio's installer details, and feature cards.

/** White step card with the orange number badge. */
export function GuideStepCard({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="mb-5 flex flex-col gap-4.5 rounded-xl border border-border bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-center gap-3">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground shadow-[0_0_0_4px] shadow-accent/15">
          {n}
        </span>
        <h3 className="font-heading text-lg font-semibold text-foreground">{title}</h3>
      </div>
      {children}
    </section>
  );
}

/** Small uppercase section label ("Have these ready"). */
export function StepLabel({ children }: { children: ReactNode }) {
  return <p className="text-xs font-semibold tracking-[0.06em] text-foreground/60 uppercase">{children}</p>;
}

export function DocGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">{children}</div>;
}

/** Light-grey document card; `tag` is the grey suffix (e.g. "renters only"). */
export function DocCard({
  title,
  tag,
  wide,
  children,
}: {
  title: string;
  tag?: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={cn("rounded-[10px] border border-border bg-[#f8fafb] px-3.5 py-3", wide && "sm:col-span-2")}>
      <p className="mb-1 text-sm font-semibold text-foreground">
        {title}
        {tag && <span className="text-xs font-normal text-foreground/60"> · {tag}</span>}
      </p>
      <p className="text-[13px] leading-[1.45] text-foreground/75">{children}</p>
    </div>
  );
}

/** Card with a title and orange-dot bullet list (landlord property types). */
export function DocListCard({ title, items }: { title: string; items: { label: string; detail: string }[] }) {
  return (
    <div className="flex flex-col gap-2 rounded-[10px] border border-border px-3.5 py-3">
      <p className="text-sm font-semibold text-foreground">{title}</p>
      <ul className="flex flex-col gap-1.5">
        {items.map((item) => (
          <li key={item.label} className="flex gap-2 text-[13px] leading-[1.45]">
            <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent" />
            <span>
              <strong className="font-semibold text-foreground">{item.label}</strong>{" "}
              <span className="text-foreground/75">{item.detail}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Tinted callout: info = brand cyan, warn = brand orange. */
export function Callout({ tone, icon, children }: { tone: "info" | "warn"; icon: ReactNode; children: ReactNode }) {
  return (
    <div
      className={cn(
        "flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-[13px] leading-[1.45] text-foreground/80 [&_strong]:font-semibold [&_strong]:text-foreground",
        tone === "info" ? "border-primary/30 bg-[#eef8fc]" : "border-accent/30 bg-accent/5",
      )}
    >
      <span className={cn("mt-px shrink-0 [&_svg]:size-4", tone === "info" ? "text-primary-ink" : "text-accent-strong")}>
        {icon}
      </span>
      <p>{children}</p>
    </div>
  );
}

/** Dashed download row (Word / PDF). */
export function DownloadLink({
  href,
  download,
  label,
  note,
  kind,
}: {
  href: string;
  download: string;
  label: string;
  note?: string;
  kind: "Word" | "PDF";
}) {
  return (
    <a
      href={href}
      download={download}
      className="flex min-h-11 items-center gap-2.5 rounded-lg border border-dashed border-border px-3.5 py-3 text-sm text-primary-ink transition-colors hover:border-primary/40 hover:bg-primary/5"
    >
      <Download className="size-4 shrink-0" />
      <span className="flex-1 font-medium">
        {label}
        {note && <span className="font-normal text-foreground/60"> · {note}</span>}
      </span>
      <span className="text-xs text-foreground/55">{kind}</span>
    </a>
  );
}

/** Numbered checklist of what the GOV.UK portal asks for. */
export function PortalSteps({ items }: { items: { title: string; detail: string; extra?: ReactNode }[] }) {
  return (
    <ol className="flex flex-col gap-2.5">
      {items.map((item, i) => (
        <li key={item.title} className="flex gap-3 text-sm leading-[1.45]">
          <span className="flex size-5.5 shrink-0 items-center justify-center rounded-full border-[1.5px] border-accent text-xs font-semibold text-accent-strong">
            {i + 1}
          </span>
          <span className="min-w-0 flex-1">
            <strong className="font-semibold text-foreground">{item.title}</strong>{" "}
            <span className="text-foreground/75">— {item.detail}</span>
            {item.extra}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Ocunio's installer details, to enter exactly on the portal. */
export function InstallerDetails() {
  const rows = [
    ["Business name", "Nison Limited"],
    ["OZEV installer no.", "13528"],
    ["Primary email", "nisonenergy@gmail.com"],
    ["Secondary email", "info@ocunioenergy.com"],
  ];
  return (
    <span className="mt-2 grid grid-cols-[minmax(0,auto)_1fr] gap-x-3 gap-y-1.5 rounded-lg bg-[#f2f5f6] px-3 py-2.5 text-[13px] sm:grid-cols-[130px_1fr]">
      {rows.map(([label, value]) => (
        <span key={label} className="contents">
          <span className="text-foreground/60">{label}</span>
          <span className="font-semibold break-all text-foreground">{value}</span>
        </span>
      ))}
    </span>
  );
}

export function FeatureCards({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">{children}</div>;
}

export function FeatureCard({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 rounded-[10px] border border-border p-3.5">
      <span className="text-primary-ink [&_svg]:size-5">{icon}</span>
      <p className="text-sm font-semibold text-foreground">{title}</p>
      <p className="text-[13px] leading-[1.45] text-foreground/75">{children}</p>
    </div>
  );
}

/** Small grey footnote. */
export function StepNote({ children }: { children: ReactNode }) {
  return <p className="text-xs leading-[1.45] text-foreground/60">{children}</p>;
}

/** Full-width orange Apply button to the external GOV.UK service. */
export function ApplyButton({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Button
      variant="cta"
      className="h-11.5 w-full rounded-xl text-base"
      nativeButton={false}
      render={<a href={href} target="_blank" rel="noopener noreferrer" />}
    >
      {children}
    </Button>
  );
}
