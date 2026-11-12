import { NextResponse } from "next/server";
import { getRates } from "@/server/rates";

export async function GET() {
  return NextResponse.json(await getRates(), { headers: { "cache-control": "public, max-age=3600" } });
}
