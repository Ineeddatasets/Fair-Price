import { NextResponse } from "next/server";
import { listSummaries, searchCategories } from "@/server/queries";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.slice(0, 80) ?? "";
  const results = q.trim() ? await searchCategories(q) : await listSummaries();
  return NextResponse.json({ results });
}
