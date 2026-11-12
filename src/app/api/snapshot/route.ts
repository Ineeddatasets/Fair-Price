import { NextResponse } from "next/server";
import { buildSnapshot } from "@/server/queries";

export const dynamic = "force-dynamic";

/** Full dataset for the mobile app's offline mode. */
export async function GET() {
  const snapshot = await buildSnapshot();
  return NextResponse.json(snapshot, {
    headers: { "cache-control": "public, max-age=60, stale-while-revalidate=600" },
  });
}
