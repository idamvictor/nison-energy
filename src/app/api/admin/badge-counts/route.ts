import { NextResponse } from "next/server";

import { checkPermission } from "@/lib/auth/session";
import { getAdminBadgeCounts } from "@/lib/admin/badges";

/** Live numbers for the admin sidebar badges (polled by the sidebar). */
export async function GET() {
  const user = await checkPermission("admin.access");
  if (!user) return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  const counts = await getAdminBadgeCounts(user.role);
  return NextResponse.json(counts, { headers: { "Cache-Control": "no-store" } });
}
