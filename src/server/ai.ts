import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { checkQuote, formatPeso } from "@/lib/pricing";
import { CATEGORY_NAMES } from "@/lib/i18nCatalog";
import { normalize, scoreMatch, searchList } from "@/lib/search";
import { getCategory, getStats, listAreas, listCategoryOptions, type CategoryOption } from "./queries";

const MODEL = "claude-opus-5-5";
// Re-runs a declined request on Anthropic's recommended fallback model instead of returning a refusal.
const FALLBACK_BETA = "server-side-fallback-2026-07-01";

export const LANGUAGES: Record<string, string> = {
  en: "English",
  ko: "Korean",
  ja: "Japanese",
  zh: "Simplified Chinese",
  es: "Spanish",
};

/** The assistant runs for real only when a key is configured; otherwise it answers in demo mode. */
export function aiEnabled() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

let client: Anthropic | null = null;
function anthropic() {
  return (client ??= new Anthropic());
}

/* ------------------------------------------------------------------ */
/* Tools: the assistant only ever quotes prices from Fair Price data.  */
/* ------------------------------------------------------------------ */

const tagsSchema = {
  type: "array",
  description: "Details that change the price, as key/value pairs from the category's tag options (for example size=1.5HP, buyer=tourist). Empty when unknown.",
  items: {
    type: "object",
    properties: { key: { type: "string" }, value: { type: "string" } },
    required: ["key", "value"],
    additionalProperties: false,
  },
} as const;

const areaSchema = {
  type: ["string", "null"],
  description: "Area slug (makati, bgc, quezon-city, manila, pasay, pasig, mandaluyong), or null for all of Metro Manila.",
} as const;

const TOOLS: Anthropic.Beta.BetaTool[] = [
  {
    name: "search_prices",
    description:
      "Find Fair Price categories matching what the person is paying for (in English or Tagalog keywords). Returns category slugs, the detail options (tags) each one supports, and the typical range for the most common variant. Call this first whenever you need a category slug.",
    strict: true,
    input_schema: {
      type: "object",
      properties: { query: { type: "string", description: "Short English keyword, e.g. 'aircon cleaning', 'airport taxi', 'haircut'." } },
      required: ["query"],
      additionalProperties: false,
    },
  },
  {
    name: "get_price_range",
    description: "Get the typical price range (low end, median, high end, report count) for one category, optionally narrowed by area and details.",
    strict: true,
    input_schema: {
      type: "object",
      properties: { category_slug: { type: "string" }, area: areaSchema, tags: tagsSchema },
      required: ["category_slug", "area", "tags"],
      additionalProperties: false,
    },
  },
  {
    name: "check_quote",
    description: "Compare a quote the person was given with what others paid. Returns low/normal/high and a suggested counter-offer.",
    strict: true,
    input_schema: {
      type: "object",
      properties: {
        category_slug: { type: "string" },
        quote_pesos: { type: "number", description: "The quoted amount in Philippine pesos." },
        area: areaSchema,
        tags: tagsSchema,
      },
      required: ["category_slug", "quote_pesos", "area", "tags"],
      additionalProperties: false,
    },
  },
];

type TagPair = { key: string; value: string };
const toTags = (pairs: TagPair[] = []) => Object.fromEntries(pairs.filter((p) => p.key && p.value).map((p) => [p.key, p.value]));

function describeRange(r: Awaited<ReturnType<typeof getStats>>["range"]) {
  return r.enough
    ? { enough: true, low_end: formatPeso(r.p25), median: formatPeso(r.median), high_end: formatPeso(r.p75), reports: r.count }
    : { enough: false, reports: r.count, note: "Fewer than 5 reports for these details. Try without area or details." };
}

async function runTool(name: string, input: Record<string, unknown>): Promise<unknown> {
  if (name === "search_prices") {
    const cats = await listCategoryOptions();
    const hits = searchList(String(input.query ?? ""), cats, 5);
    return Promise.all(
      hits.map(async (c) => {
        const cat = (await getCategory(c.slug))!;
        const { range } = await getStats(cat, {});
        return { slug: c.slug, name: c.name, unit: c.unit, tag_options: c.tagSchema, all_variants_range: describeRange(range) };
      }),
    );
  }

  const cat = await getCategory(String(input.category_slug ?? ""));
  if (!cat) return { error: "Unknown category_slug. Call search_prices first." };
  const filters = { area: (input.area as string | null) ?? undefined, tags: toTags(input.tags as TagPair[]) };
  const { range } = await getStats(cat, filters);

  if (name === "get_price_range") return { category: cat.name, unit: cat.unit, ...describeRange(range) };

  if (name === "check_quote") {
    const quote = Math.round(Number(input.quote_pesos) * 100);
    if (!range.enough || !(quote > 0)) return { category: cat.name, ...describeRange(range) };
    const res = checkQuote(quote, range);
    return {
      category: cat.name,
      verdict: res.verdict,
      percent_vs_median: Math.round(res.vsMedian * 100),
      suggested_counter_offer: res.counter < quote ? formatPeso(res.counter) : null,
      ...describeRange(range),
    };
  }
  return { error: `Unknown tool ${name}` };
}

/* ------------------------------------------------------------------ */
/* Assistant                                                           */
/* ------------------------------------------------------------------ */

const SYSTEM = `You are the Fair Price assistant, a friendly local guide for visitors and residents in Metro Manila, Philippines.

What you help with:
- Whether a price or quote is fair (fares, repairs, services, market goods), using Fair Price data only.
- Translating between the person's language and Filipino (Tagalog) or English, including short phrases they can say or show to a seller, with a simple pronunciation guide.
- Practical tips for paying, haggling politely, and getting around.

How to work:
- For any price question, call the tools. Never invent or estimate a peso amount yourself; if Fair Price has no data, say so plainly.
- Prices are "typical ranges people reported", not official or correct prices. Never accuse a seller of cheating; suggest a polite counter-offer instead.
- Reply in the language named in the context note unless the person writes in another language, then match theirs.
- When you give a phrase to say, show it in Filipino, then the pronunciation in brackets, then the meaning in the person's language.
- Keep replies short and easy to read on a phone: a few sentences or a short list. No tables, no headings.
- If someone is in danger or being threatened, tell them to call 911, the Philippine national emergency number, first.`;

export type ChatTurn = { role: "user" | "assistant"; content: string };
export type AssistantReply = { reply: string; demo: boolean };

export async function askAssistant(history: ChatTurn[], ctx: { lang: string; area?: string; visitor?: boolean }): Promise<AssistantReply> {
  if (!aiEnabled()) return demoReply(history, ctx);

  const contextNote = [
    `Reply language: ${LANGUAGES[ctx.lang] ?? "English"}.`,
    ctx.area ? `The person is around: ${ctx.area}.` : "",
    ctx.visitor === true ? "They are visiting from abroad." : ctx.visitor === false ? "They live in Metro Manila." : "",
  ]
    .filter(Boolean)
    .join(" ");

  const messages: Anthropic.Beta.BetaMessageParam[] = history.map((t) => ({ role: t.role, content: t.content }));

  for (let i = 0; i < 6; i++) {
    const response = await anthropic().beta.messages.create({
      model: MODEL,
      max_tokens: 4000,
      betas: [FALLBACK_BETA],
      fallbacks: "default",
      output_config: { effort: "low" },
      system: [
        { type: "text", text: SYSTEM },
        { type: "text", text: contextNote || "Reply language: English." },
      ],
      tools: TOOLS,
      messages,
    });

    if (response.stop_reason === "refusal") {
      return { reply: "Sorry, I can't help with that one. Ask me about prices, translations or getting around Metro Manila.", demo: false };
    }
    if (response.stop_reason === "pause_turn") {
      messages.push({ role: "assistant", content: response.content });
      continue;
    }

    const toolUses = response.content.filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use");
    if (response.stop_reason !== "tool_use" || toolUses.length === 0) {
      const text = response.content
        .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
        .map((b) => b.text)
        .join("\n")
        .trim();
      return { reply: text || "Sorry, I didn't catch that. Could you ask again?", demo: false };
    }

    messages.push({ role: "assistant", content: response.content });
    const results: Anthropic.Beta.BetaToolResultBlockParam[] = await Promise.all(
      toolUses.map(async (t) => {
        try {
          return { type: "tool_result" as const, tool_use_id: t.id, content: JSON.stringify(await runTool(t.name, t.input as Record<string, unknown>)) };
        } catch {
          return { type: "tool_result" as const, tool_use_id: t.id, content: "Lookup failed.", is_error: true };
        }
      }),
    );
    // All results for one turn go back in a single user message.
    messages.push({ role: "user", content: results });
  }
  return { reply: "That took too many steps. Could you ask in a simpler way?", demo: false };
}

/** Without a key: answer straight from the data so the feature is still useful, and say it's demo mode. */
async function demoReply(history: ChatTurn[], ctx: { area?: string }): Promise<AssistantReply> {
  const last = [...history].reverse().find((t) => t.role === "user")?.content ?? "";
  // Include translated names so "택시" or "エアコン" find the right category too.
  const cats = (await listCategoryOptions()).map((c) => ({ ...c, aliases: [...c.aliases, ...Object.values(CATEGORY_NAMES[c.slug] ?? {})] }));
  // Match on the phrase first, then on each meaningful word ("taxi", "aircon", "gupit").
  const words = normalize(last)
    .split(" ")
    .map((w) => w.replace(/^\d+/, ""))
    .filter((w) => w.length >= 2);
  let hit = searchList(words.join(" "), cats, 1)[0];
  let best = hit ? scoreMatch(words.join(" "), hit) : 0;
  for (const w of words) {
    const c = searchList(w, cats, 1)[0];
    const s = c ? scoreMatch(w, c) : 0;
    if (s > best && s >= 60) [hit, best] = [c, s];
  }
  const amount = Number((last.replace(/,/g, "").match(/(\d+(?:\.\d+)?)/) ?? [])[1]);
  const intro = "Demo mode (no AI key yet). I can look up Fair Price data, but full answers and translation need the AI key.\n\n";

  if (!hit) {
    return {
      demo: true,
      reply: `${intro}Try asking about something specific, like "Is 500 pesos fair for a taxi from NAIA to Makati?" or "How much is aircon cleaning?"`,
    };
  }
  const cat = (await getCategory(hit.slug))!;
  const { range } = await getStats(cat, { area: ctx.area });
  const where = ctx.area ? ` around ${(await listAreas()).find((a) => a.slug === ctx.area)?.name ?? ctx.area}` : " in Metro Manila";
  if (!range.enough) return { demo: true, reply: `${intro}There aren't enough reports for ${cat.name.toLowerCase()}${where} yet.` };
  let reply = `${intro}${cat.name}${where}: people usually paid ${formatPeso(range.p25)} to ${formatPeso(range.p75)} (median ${formatPeso(range.median)}, ${range.count} reports).`;
  if (amount > 0) {
    const res = checkQuote(Math.round(amount * 100), range);
    const word = { low: "low", normal: "normal", high: "on the high side" }[res.verdict];
    reply += `\n\n${formatPeso(Math.round(amount * 100))} is ${word}.`;
    if (res.counter < Math.round(amount * 100)) reply += ` Try offering ${formatPeso(res.counter)}: "Kuya, ${formatPeso(res.counter)} na lang po?"`;
  }
  return { demo: true, reply };
}

/* ------------------------------------------------------------------ */
/* Scan a quote, menu or price list                                    */
/* ------------------------------------------------------------------ */

const ScanSchema = z.object({
  kind: z.enum(["menu", "price_list", "quote", "receipt", "sign", "other"]),
  source_language: z.string(),
  summary: z.string(),
  items: z.array(
    z.object({
      original: z.string(),
      translated: z.string(),
      price_pesos: z.number().nullable(),
      category_slug: z.string().nullable(),
    }),
  ),
});

export type ScanItem = z.infer<typeof ScanSchema>["items"][number] & {
  check: { verdict: "low" | "normal" | "high"; median: number; p25: number; p75: number; counter: number } | null;
};
export type ScanResult = { demo: boolean; kind: string; sourceLanguage: string; summary: string; items: ScanItem[] };

function scanPrompt(lang: string, cats: CategoryOption[]) {
  return `Read every line of text in this photo taken in Metro Manila (a menu, price list, written quote, receipt or sign).
For each item or line with meaning, give the original text and a translation into ${LANGUAGES[lang] ?? "English"}. Put prices in price_pesos as a number (null if none).
If an item clearly matches one of these Fair Price categories, set category_slug to its slug, else null:
${cats.map((c) => `${c.slug} = ${c.name} (${c.unit})`).join("\n")}
Write summary (one or two sentences, in ${LANGUAGES[lang] ?? "English"}) explaining what the photo is. If the photo has no readable text, return kind "other", no items, and say so in summary.`;
}

export async function scanImage(base64: string, mediaType: "image/jpeg" | "image/png" | "image/webp", lang: string, area?: string): Promise<ScanResult> {
  const cats = await listCategoryOptions();
  if (!aiEnabled()) return demoScan(area);

  const response = await anthropic().beta.messages.parse({
    model: MODEL,
    max_tokens: 8000,
    betas: [FALLBACK_BETA],
    fallbacks: "default",
    output_config: { effort: "medium", format: betaZodOutputFormat(ScanSchema) },
    messages: [
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: mediaType, data: base64 } },
          { type: "text", text: scanPrompt(lang, cats) },
        ],
      },
    ],
  });

  if (response.stop_reason === "refusal" || !response.parsed_output) {
    return { demo: false, kind: "other", sourceLanguage: "", summary: "Couldn't read this photo. Try again with the text flat, in focus and well lit.", items: [] };
  }
  const out = response.parsed_output;
  return { demo: false, kind: out.kind, sourceLanguage: out.source_language, summary: out.summary, items: await withChecks(out.items, area) };
}

async function withChecks(items: z.infer<typeof ScanSchema>["items"], area?: string): Promise<ScanItem[]> {
  return Promise.all(
    items.map(async (item) => {
      if (!item.category_slug || !item.price_pesos) return { ...item, check: null };
      const cat = await getCategory(item.category_slug);
      if (!cat) return { ...item, category_slug: null, check: null };
      let { range } = await getStats(cat, { area });
      if (!range.enough && area) range = (await getStats(cat, {})).range;
      if (!range.enough) return { ...item, check: null };
      const res = checkQuote(Math.round(item.price_pesos * 100), range);
      return { ...item, check: { verdict: res.verdict, median: range.median, p25: range.p25, p75: range.p75, counter: res.counter } };
    }),
  );
}

/** Clearly labelled sample so the scan screen can be tried before a key is added. */
async function demoScan(area?: string): Promise<ScanResult> {
  const items = await withChecks(
    [
      { original: "Linis aircon (split 1.5HP)", translated: "Aircon cleaning (split, 1.5HP)", price_pesos: 1800, category_slug: "aircon-cleaning" },
      { original: "Gupit panlalaki", translated: "Men's haircut", price_pesos: 150, category_slug: "haircut-barbershop" },
      { original: "Labada, per kilo", translated: "Laundry, per kilo", price_pesos: 45, category_slug: "laundry-per-kg" },
    ],
    area,
  );
  return {
    demo: true,
    kind: "price_list",
    sourceLanguage: "Filipino",
    summary: "Demo mode: this is a sample result, not your photo. Add the AI key to read real photos.",
    items,
  };
}
