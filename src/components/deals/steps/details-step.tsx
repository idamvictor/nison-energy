"use client";

import { useId, type InputHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

export type DealDetails = {
  name: string;
  email: string;
  phone: string;
  postcode: string;
  address: string;
  city: string;
  notes: string;
};

export const EMPTY_DETAILS: DealDetails = { name: "", email: "", phone: "", postcode: "", address: "", city: "", notes: "" };

/** Field-level errors; empty object = valid. */
export function validateDetails(d: DealDetails): Partial<Record<keyof DealDetails, string>> {
  const e: Partial<Record<keyof DealDetails, string>> = {};
  if (d.name.trim().length < 2) e.name = "Enter your full name.";
  if (!/^\S+@\S+\.\S+$/.test(d.email.trim())) e.email = "Enter a valid email address.";
  if (d.phone.replace(/\D/g, "").length < 10) e.phone = "Enter a valid UK phone number.";
  if (!/^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i.test(d.postcode.trim())) e.postcode = "Enter a valid UK postcode.";
  if (d.address.trim().length < 3) e.address = "Enter the first line of the address.";
  if (d.city.trim().length < 2) e.city = "Enter the town or city.";
  return e;
}

/** Step 03 — contact and installation address. */
export function DetailsStep({
  value,
  onChange,
  errors,
}: {
  value: DealDetails;
  onChange: (next: DealDetails) => void;
  errors: Partial<Record<keyof DealDetails, string>>;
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
        <p className="mt-2 text-[15px] text-muted-foreground">Where should we install, and how can we reach you?</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" autoComplete="name" className="sm:col-span-2" {...field("name")} />
        <Field label="Email" type="email" autoComplete="email" inputMode="email" {...field("email")} />
        <Field label="Phone" type="tel" autoComplete="tel" inputMode="tel" {...field("phone")} />
        <Field label="Postcode" autoComplete="postal-code" {...field("postcode")} />
        <Field label="Town / city" autoComplete="address-level2" {...field("city")} />
        <Field label="Address line 1" autoComplete="address-line1" className="sm:col-span-2" {...field("address")} />
        <Field label="Anything we should know? (optional)" className="sm:col-span-2" textarea {...field("notes")} />
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  error,
  className,
  textarea,
  ...rest
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  className?: string;
  textarea?: boolean;
} & Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  const id = useId();
  const base = cn(
    "w-full bg-white px-3.5 text-base text-foreground outline-none ring-1 ring-inset transition-shadow duration-200 placeholder:text-muted-foreground/70 focus:ring-2 focus:ring-foreground",
    error ? "ring-destructive" : "ring-[var(--deal-line-strong)] hover:ring-foreground/40",
  );
  return (
    <label htmlFor={id} className={cn("flex flex-col gap-1.5", className)}>
      <span className="text-[13px] font-semibold text-foreground">{label}</span>
      {textarea ? (
        <textarea id={id} rows={3} value={value} onChange={(e) => onChange(e.target.value)} className={cn(base, "py-2.5")} />
      ) : (
        <input
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={Boolean(error) || undefined}
          className={cn(base, "h-12")}
          {...rest}
        />
      )}
      {error && <span role="alert" className="deal-reveal text-xs font-medium text-destructive">{error}</span>}
    </label>
  );
}
