import { NextResponse } from "next/server";
import { z } from "zod";
import { getCategory, runQuoteCheck } from "@/server/queries";

const Body = z.object({
  category: z.string().min(1).max(80),
  area: z.string().max(40).optional(),
  tags: z.record(z.string(), z.string().max(40)).default({}),
  /** Pesos. */
  quote: z.number().positive().max(1_000_000),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter the quote you were given." }, { status: 400 });

  const { category, area, tags, quote } = parsed.data;
  const cat = await getCategory(category);
  if (!cat) return NextResponse.json({ error: "Pick a category from the list." }, { status: 404 });

  const result = await runQuoteCheck(cat, { area: area || undefined, tags }, Math.round(quote * 100));
  return NextResponse.json(result);
}
