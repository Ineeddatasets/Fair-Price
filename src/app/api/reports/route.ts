import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { addReport } from "@/server/queries";

const Body = z.object({
  category: z.string().min(1).max(80),
  area: z.string().min(1).max(40),
  /** Pesos, as typed by the person. */
  amount: z.number().positive().max(1_000_000),
  tags: z.record(z.string(), z.string().max(40)).default({}),
  haggled: z.boolean().default(false),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Check the price and try again." }, { status: 400 });
  }

  // The mobile app sends its own install id; browsers get a cookie.
  const header = req.headers.get("x-device-id");
  const jar = await cookies();
  let deviceId = header && /^[a-zA-Z0-9-]{16,64}$/.test(header) ? `app-${header}` : jar.get("fp_device")?.value;
  if (!deviceId) {
    deviceId = crypto.randomUUID();
    jar.set("fp_device", deviceId, { httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 365, path: "/" });
  }

  const result = await addReport({
    ...parsed.data,
    amount: Math.round(parsed.data.amount * 100),
    deviceId,
  });

  if (!result.ok) {
    const status = result.code === "rate_limited" ? 429 : result.code === "not_found" ? 404 : 400;
    return NextResponse.json({ error: result.error }, { status });
  }
  return NextResponse.json(result, { status: 201 });
}
