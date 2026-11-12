import { NextResponse } from "next/server";
import { getCategory, getStats } from "@/server/queries";
import { filtersFromParams } from "@/server/filters";

export async function GET(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const cat = await getCategory(slug);
  if (!cat) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const stats = await getStats(cat, filtersFromParams(new URL(req.url).searchParams));
  return NextResponse.json(stats);
}
