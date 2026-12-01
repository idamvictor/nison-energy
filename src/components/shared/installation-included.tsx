"use client";

import { Check, Info } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

// The client's write-up, word for word. The last point has no title.
const ITEMS: { title?: string; body: string }[] = [
  {
    title: "Up to 10m Doncaster EV Ultra Cable",
    body: "Neat surface-clipped EV Ultra 3-core power and Cat5e cable from your consumer unit to the charger.",
  },
  {
    title: "Type A RCBO & Surge Protection",
    body: "Dedicated 40A mini consumer unit with SPD & built-in PEN fault protection to BS 7671. Including containment and fixings.",
  },
  {
    title: "DNO Notification Paperwork",
    body: "We handle all Distribution Network Operator (DNO) notifications and EIC safety certificates.",
  },
  {
    title: "Mobile App & Tariff Handover",
    body: "Full Wi-Fi commissioning, CT clamp load-balancing setup, and smart tariff pairing.",
  },
  {
    title: "5-Year NAPIT Workmanship Warranty",
    body: "Complete peace of mind: a 5-year NAPIT workmanship guarantee alongside your manufacturer's hardware warranty.",
  },
  {
    body: "Full BS 7671 electrical testing and certification, plus full Wi-Fi and app configuration so your system is ready to use before we leave.",
  },
];

/** "What's included in a standard installation?" link that opens the breakdown popup. */
export function InstallationIncludedLink() {
  return (
    <Dialog>
      <DialogTrigger
        render={
          <button
            type="button"
            className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-primary-ink underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
          />
        }
      >
        <Info className="size-4 shrink-0" />
        What&apos;s included in a standard installation?
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] gap-0 overflow-y-auto p-6 sm:max-w-3xl sm:p-8">
        <DialogTitle className="pr-8 font-heading text-2xl leading-tight font-extrabold tracking-[-0.02em] text-foreground sm:text-3xl">
          What’s Included in Your Standard Installation
        </DialogTitle>
        <DialogDescription className="mt-2 text-base text-muted-foreground">
          Installed nationwide within 5–7 working days by our certified EV engineers.
        </DialogDescription>
        <div className="my-6 h-px bg-border" />
        <ul className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
          {ITEMS.map((item) => (
            <li key={item.body} className="flex gap-3">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-success/15 text-success">
                <Check className="size-4" strokeWidth={2.5} />
              </span>
              <div className="min-w-0">
                {item.title ? (
                  <>
                    <p className="text-sm font-bold text-foreground">{item.title}</p>
                    <p className="mt-1 text-[13px] leading-snug text-muted-foreground">{item.body}</p>
                  </>
                ) : (
                  <p className="text-[13px] leading-snug font-medium text-foreground">{item.body}</p>
                )}
              </div>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
