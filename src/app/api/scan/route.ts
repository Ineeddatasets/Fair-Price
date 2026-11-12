import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { scanImage } from "@/server/ai";
import { allow, deviceKey } from "@/server/limit";

export const maxDuration = 60;

const Body = z.object({
  image: z.string().min(100).max(7_000_000), // base64, roughly 5 MB of image
  mediaType: z.enum(["image/jpeg", "image/png", "image/webp"]).default("image/jpeg"),
  lang: z.string().max(5).default("en"),
  area: z.string().max(40).optional(),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "That photo couldn't be sent. Try a smaller one." }, { status: 400 });
  if (!allow(`scan:${deviceKey(req)}`, 15, 60 * 60_000)) {
    return NextResponse.json({ error: "That's a lot of scans this hour. Try again a little later." }, { status: 429 });
  }
  const { image, mediaType, lang, area } = parsed.data;
  try {
    return NextResponse.json(await scanImage(image, mediaType, lang, area));
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) return NextResponse.json({ error: "Scanning is busy. Try again in a minute." }, { status: 503 });
    console.error("Scan failed", err);
    return NextResponse.json({ error: "Couldn't read that photo right now. Try again." }, { status: 502 });
  }
}
