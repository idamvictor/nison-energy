"use client";

import { useEffect } from "react";

import { markRecordSeen, type SeenKind } from "@/lib/admin/seen-actions";
import { BADGES_REFRESH_EVENT } from "@/components/admin/shared/use-badge-counts";

/**
 * Drop on an admin record page: marks it as opened by the team, then tells
 * the sidebar to refetch its unseen numbers.
 */
export function MarkSeen({ kind, id }: { kind: SeenKind; id: string }) {
  useEffect(() => {
    markRecordSeen(kind, id)
      .then(() => window.dispatchEvent(new Event(BADGES_REFRESH_EVENT)))
      .catch(() => {});
  }, [kind, id]);
  return null;
}
