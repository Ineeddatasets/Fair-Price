import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { askAssistant, aiEnabled } from "@/server/ai";
import { allow, deviceKey } from "@/server/limit";

const Body = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(2000) }))
    .min(1)
    .max(30),
  lang: z.string().max(5).default("en"),
  area: z.string().max(40).optional(),
  visitor: z.boolean().optional(),
});

export async function GET() {
  return NextResponse.json({ enabled: aiEnabled() });
}

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success || parsed.data.messages.at(-1)?.role !== "user") {
    return NextResponse.json({ error: "Type a question first." }, { status: 400 });
  }
  if (!allow(`chat:${deviceKey(req)}`, 30, 60 * 60_000)) {
    return NextResponse.json({ error: "You've asked a lot this hour. Try again a little later." }, { status: 429 });
  }
  const { messages, lang, area, visitor } = parsed.data;
  try {
    return NextResponse.json(await askAssistant(messages, { lang, area, visitor }));
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) {
      return NextResponse.json({ error: "The assistant is busy. Try again in a minute." }, { status: 503 });
    }
    if (err instanceof Anthropic.AuthenticationError) {
      console.error("Assistant: invalid ANTHROPIC_API_KEY");
      return NextResponse.json({ error: "The assistant isn't set up correctly yet." }, { status: 503 });
    }
    console.error("Assistant failed", err);
    return NextResponse.json({ error: "The assistant couldn't answer right now. Try again." }, { status: 502 });
  }
}
