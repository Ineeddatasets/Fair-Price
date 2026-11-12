/**
 * Pure category matching, shared by the web API and the mobile app (offline search).
 */

export type Searchable = { name: string; aliases: string[]; group: string };

/** Lowercase, strip accents and punctuation; keeps letters from any script so Korean, Japanese and Chinese search works. */
export function normalize(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKC")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N} ]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Scripts written without spaces between words, where a short name inside a sentence is a real match.
const CJK = /[぀-ヿ㐀-鿿가-힯ᄀ-ᇿ]/;

export function scoreMatch(query: string, cat: Searchable): number {
  const q = normalize(query);
  if (!q) return 0;
  const fields = [cat.name, ...cat.aliases].map(normalize);
  let best = 0;
  for (const f of fields) {
    if (f === q) best = Math.max(best, 100);
    else if (f.startsWith(q)) best = Math.max(best, 80);
    else if (f.includes(q)) best = Math.max(best, 60);
    // The question contains the whole name, e.g. "エアコン清掃は2000ペソ" or "how much is aircon cleaning".
    else if ((f.length >= 4 || CJK.test(f)) && q.includes(f)) best = Math.max(best, 55);
    else {
      const words = q.split(" ");
      const hits = words.filter((w) => w.length > 1 && f.includes(w)).length;
      if (hits) best = Math.max(best, (40 * hits) / words.length);
    }
  }
  if (normalize(cat.group).includes(q)) best = Math.max(best, 30);
  return best;
}

export function searchList<T extends Searchable>(query: string, items: T[], limit = 12): T[] {
  return items
    .map((c) => ({ c, s: scoreMatch(query, c) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((x) => x.c);
}
