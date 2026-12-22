"use client";

import { useEffect, useState } from "react";

import type { InstallPricingConfig } from "@/lib/installation/pricing";

// One fetch per page load, shared by every component that shows an installation price.
let pending: Promise<InstallPricingConfig | null> | null = null;
let loaded: InstallPricingConfig | null = null;

function load(): Promise<InstallPricingConfig | null> {
  pending ??= fetch("/api/installation-pricing")
    .then((res) => (res.ok ? (res.json() as Promise<InstallPricingConfig>) : null))
    .then((config) => (loaded = config))
    .catch(() => {
      pending = null; // try again next time
      return null;
    });
  return pending;
}

/** The local installation price + covered districts, or null while loading. */
export function useInstallPricing(): InstallPricingConfig | null {
  const [config, setConfig] = useState<InstallPricingConfig | null>(loaded);
  useEffect(() => {
    if (loaded) return;
    let cancelled = false;
    load().then((c) => {
      if (!cancelled && c) setConfig(c);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return config ?? loaded;
}
