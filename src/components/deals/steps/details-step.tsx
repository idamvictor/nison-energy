"use client";

import { useId, type InputHTMLAttributes } from "react";
import Link from "next/link";

import { cn } from "@/lib/utils";

/** Basic contact details — saved as a lead, then pre-filled at checkout. */
export type DealDetails = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
};

export const EMPTY_DETAILS: DealDetails = { firstName: "", lastName: "", email: "", phone: "" };

export type DetailErrors = Partial<Record<keyof DealDetails, string>>;

/** Field-level errors; empty object = valid. Mirrors saveDealLead's server checks. */
export function validateDetails(d: DealDetails): DetailErrors {
  const e: DetailErrors = {};
  if (!d.firstName.trim()) e.firstName = "Enter your first name.";
  if (!d.lastName.trim()) e.lastName = "Enter your last name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) e.email = "Enter a valid email address.";
  if (d.phone.replace(/\D/g, "").length < 10) e.phone = "Enter a valid UK phone number.";
  return e;
}

/** Step 03 — who to contact. Delivery and installation address are taken at checkout. */
export function DetailsStep({
  value,
  onChange,
  errors,
  website,
  onWebsite,
}: {
  value: DealDetails;
  onChange: (next: DealDetails) => void;
  errors: DetailErrors;
  /** Honeypot value (hidden from people). */
  website: string;
  onWebsite: (v: string) => void;
}) {
  const field = (key: keyof DealDetails) => ({
    value: value[key],
    onChange: (v: string) => onChange({ ...value, [key]: v }),
    error: errors[key],
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="font-heading text-[26px] leading-tight font-semibold tracking-[-0.025em] text-foreground sm:text-[30px]">
          Your details
        </h2>
        <p className="mt-2 text-[15px] text-muted-foreground">
          How can we reach you? You&apos;ll add your installation address at checkout.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="First name" autoComplete="given-name" {...field("firstName")} />
        <Field label="Last name" autoComplete="family-name" {...field("lastName")} />
        <Field label="Email" type="email" autoComplete="email" inputMode="email" {...field("email")} />
        <Field label="Phone" type="tel" autoComplete="tel" inputMode="tel" {...field("phone")} />
      </div>

      {/* Honeypot: invisible to people, tempting to bots. */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => onWebsite(e.target.value)} />
        </label>
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground">
        We&apos;ll use these details to process your order and may contact you about this deal. See our{" "}
        <Link href="/privacy-policy" target="_blank" className="font-semibold text-foreground underline underline-offset-2">
          privacy policy
        </Link>
        .
      </p>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  error,
  ...rest
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
} & Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  const id = useId();
  return (
    <label htmlFor={id} className="flex flex-col gap-1.5">
      <span className="text-[13px] font-semibold text-foreground">{label}</span>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(error) || undefined}
        className={cn(
          "h-12 w-full bg-white px-3.5 text-base text-foreground ring-1 ring-inset outline-none transition-shadow duration-200 focus:ring-2 focus:ring-foreground",
          error ? "ring-destructive" : "ring-[var(--deal-line-strong)] hover:ring-foreground/40",
        )}
        {...rest}
      />
      {error && (
        <span role="alert" className="deal-reveal text-xs font-medium text-destructive">
          {error}
        </span>
      )}
    </label>
  );
}
