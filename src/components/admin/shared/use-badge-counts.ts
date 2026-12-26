"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

import type { AdminBadgeCounts } from "@/lib/admin/badge-types";

const POLL_MS = 60_000;

/** Fire on window to make the sidebar refetch now (e.g. after marking seen). */
export const BADGES_REFRESH_EVENT = "admin-badges-refresh";

/**
 * Sidebar badge numbers, kept live: starts from the layout's server counts,
 * then refetches on every page change (so opening a record drops its badge),
 * when the tab regains focus, and every minute (new enquiries / orders).
 */
export function useBadgeCounts(initial: AdminBadgeCounts): AdminBadgeCounts {
  const pathname = usePathname();
  const [counts, setCounts] = useState(initial);

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      fetch("/api/admin/badge-counts", { cache: "no-store" })
        .then((res) => (res.ok ? (res.json() as Promise<AdminBadgeCounts>) : null))
        .then((next) => {
          if (next && !cancelled) setCounts(next);
        })
        .catch(() => {});
    };
    load();
    const timer = window.setInterval(load, POLL_MS);
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    window.addEventListener(BADGES_REFRESH_EVENT, onFocus);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener(BADGES_REFRESH_EVENT, onFocus);
    };
  }, [pathname]);

  return counts;
}
