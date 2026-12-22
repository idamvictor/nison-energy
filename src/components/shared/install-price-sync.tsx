"use client";

import { useEffect, useRef, useState } from "react";

import { useCart } from "@/lib/cart/store";
import { quoteInstallation } from "@/lib/installation/pricing";
import { useInstallPostcode } from "@/lib/installation/store";
import { useInstallPricing } from "@/lib/installation/use-install-pricing";

/**
 * Keeps every installation line in the basket priced for the customer's
 * installation postcode (local or standard), wherever it was added from or
 * whenever the postcode changes. Mounted once, in AppHydration.
 */
export function InstallPriceSync() {
  const config = useInstallPricing();
  const postcode = useInstallPostcode((s) => s.postcode);
  const setPostcode = useInstallPostcode((s) => s.set);
  const items = useCart((s) => s.items);
  const reprice = useCart((s) => s.repriceInstallation);
  const [ready, setReady] = useState(false);
  const adopted = useRef(false);

  // Wait for the saved postcode, so a basket isn't briefly re-priced as if there were none.
  useEffect(() => {
    const stop = useInstallPostcode.persist.onFinishHydration(() => setReady(true));
    void useInstallPostcode.persist.rehydrate();
    return stop;
  }, []);

  useEffect(() => {
    if (!ready || !config) return;
    const installing = items.filter((i) => i.options?.installation === "standard");
    if (installing.length === 0) return;
    if (!adopted.current) {
      adopted.current = true;
      // A new visit with a basket from before: adopt the postcode it was priced for.
      const saved = installing.find((i) => i.options?.postcode)?.options?.postcode;
      if (!postcode && saved) {
        setPostcode(saved);
        return;
      }
    }
    reprice(postcode, (standard) => quoteInstallation(standard, postcode, config));
  }, [ready, config, postcode, items, reprice, setPostcode]);

  return null;
}
