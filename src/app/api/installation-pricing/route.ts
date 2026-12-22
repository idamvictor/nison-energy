import { NextResponse } from "next/server";

import { getInstallPricingConfig } from "@/lib/installation/queries";

/** Public: the local installation price and covered districts, for showing prices. */
export async function GET() {
  const config = await getInstallPricingConfig();
  return NextResponse.json(config, { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" } });
}
