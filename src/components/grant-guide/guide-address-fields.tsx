"use client";

import { useId, useRef } from "react";

import { Input } from "@/components/ui/input";
import { AddressLookup } from "@/components/shared/address-lookup";
import { PostcodeInput } from "@/components/shared/postcode-input";
import { cn } from "@/lib/utils";

export type GuideAddress = { postcode: string; line1: string; line2: string; city: string };

export const EMPTY_GUIDE_ADDRESS: GuideAddress = { postcode: "", line1: "", line2: "", city: "" };

/** One line for the quote PDF / API: "12 High Street, Flat 2, Stevenage, SG1 1AB". */
export function formatGuideAddress(a: GuideAddress): string {
  return [a.line1, a.line2, a.city, a.postcode]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(", ");
}

const UK_POSTCODE_RE = /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i;

function Box({
  label,
  htmlFor,
  className,
  children,
}: {
  label: string;
  htmlFor?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5 text-sm font-medium text-foreground", className)}>
      <label htmlFor={htmlFor}>{label}</label>
      {children}
    </div>
  );
}

/**
 * Checkout-style installation address for the OZEV guide quote forms:
 * Postcode → City → Address (suggestions for that postcode) → optional
 * second line. Controlled by the guide (so it survives the sign-in detour via
 * the guide's draft state). A hidden input named `name` carries the joined
 * address, so the quote submit code reads one field as before.
 */
export function GuideAddressFields({
  value,
  onChange,
  name,
  title,
  line2Label = "Apartment, suite, etc. (optional)",
  className,
}: {
  value: GuideAddress;
  /** The guide's state setter (takes an updater). */
  onChange: React.Dispatch<React.SetStateAction<GuideAddress>>;
  /** Form field name for the joined address ("address" / "site"). */
  name: string;
  /** Heading above the fields, e.g. "Installation address". */
  title: string;
  line2Label?: string;
  className?: string;
}) {
  const id = useId();
  // City typed by hand wins over the town looked up from the postcode.
  const cityTyped = useRef(false);
  const set = (patch: Partial<GuideAddress>) => onChange((prev) => ({ ...prev, ...patch }));
  const postcodeValid = UK_POSTCODE_RE.test(value.postcode.trim());

  return (
    <div className={cn("grid grid-cols-1 gap-4 sm:grid-cols-2", className)}>
      <input type="hidden" name={name} value={formatGuideAddress(value)} />
      <p className="-mb-1 text-sm font-semibold text-foreground sm:col-span-2">{title}</p>
      <Box label="Postcode">
        <PostcodeInput
          name="addrPostcode"
          required
          placeholder="e.g. SG1 1AB"
          value={value.postcode}
          onValueChange={(postcode) => set({ postcode })}
        />
      </Box>
      <Box label="City" htmlFor={`${id}-city`}>
        <Input
          id={`${id}-city`}
          name="addrCity"
          required
          autoComplete="address-level2"
          value={value.city}
          onChange={(e) => {
            cityTyped.current = e.target.value.trim() !== "";
            set({ city: e.target.value });
          }}
        />
      </Box>
      <Box
        label={postcodeValid ? "Address" : "Address (enter your postcode first)"}
        className="sm:col-span-2"
      >
        <AddressLookup
          postcode={value.postcode}
          name="addrLine1"
          required
          autoComplete="address-line1"
          value={value.line1}
          onValueChange={(line1) => set({ line1 })}
          onTown={(town) => {
            if (!cityTyped.current) set({ city: town });
          }}
        />
      </Box>
      <Box label={line2Label} htmlFor={`${id}-line2`} className="sm:col-span-2">
        <Input
          id={`${id}-line2`}
          name="addrLine2"
          autoComplete="address-line2"
          value={value.line2}
          onChange={(e) => set({ line2: e.target.value })}
        />
      </Box>
    </div>
  );
}
