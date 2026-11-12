"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Copy, Check as CheckIcon } from "@phosphor-icons/react";
import type { CategoryOption, QuoteResult } from "@/server/queries";
import { formatPeso } from "@/lib/pricing";
import { CategoryPicker } from "@/components/CategoryPicker";
import { FilterBar, type AreaOption } from "@/components/FilterBar";
import { RangeStrip } from "@/components/RangeStrip";
import { Button, ButtonLink } from "@/components/ui";

type Initial = { category: string; area: string; tags: Record<string, string>; quote: string };

export function CheckView({ options, areas, initial }: { options: CategoryOption[]; areas: AreaOption[]; initial: Initial }) {
  const [category, setCategory] = useState(initial.category);
  const [area, setArea] = useState(initial.area);
  const [tags, setTags] = useState(initial.tags);
  const [quote, setQuote] = useState(initial.quote);
  const [errors, setErrors] = useState<{ category?: string; quote?: string; form?: string }>({});
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<(QuoteResult & { quote: number }) | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const quoteId = useId();
  const reduce = useReducedMotion();

  const cat = options.find((o) => o.slug === category);

  // Changing any input makes an old verdict stale.
  useEffect(() => setResult(null), [category, area, tags]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const amount = Number(quote);
    const next: typeof errors = {};
    if (!cat) next.category = "Pick what the quote is for.";
    if (!quote || !Number.isFinite(amount) || amount <= 0) next.quote = "Enter the amount you were quoted, in pesos.";
    setErrors(next);
    if (next.category || next.quote) return;

    setPending(true);
    try {
      const res = await fetch("/api/check", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ category, area: area || undefined, tags, quote: amount }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setResult({ ...(data as QuoteResult), quote: Math.round(amount * 100) });
      requestAnimationFrame(() =>
        resultRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }),
      );
    } catch (err) {
      setErrors({ form: err instanceof Error && err.message ? err.message : "Something went wrong. Try again." });
    } finally {
      setPending(false);
    }
  }

  const areaName = areas.find((a) => a.slug === area)?.name ?? "Metro Manila";

  return (
    <div>
      <h1 className="text-4xl font-semibold leading-[1.05] tracking-[-0.035em] md:text-5xl">Got a quote?</h1>
      <p className="mt-3 max-w-[48ch] text-ink-2">
        Type in what they asked for. We will compare it with what other people paid nearby.
      </p>

      <form onSubmit={submit} noValidate className="mt-8 flex flex-col gap-7 rounded-[20px] border border-line bg-surface p-5 md:p-8">
        <CategoryPicker
          options={options}
          value={category}
          onChange={(s) => {
            setCategory(s);
            setTags({});
            setErrors((x) => ({ ...x, category: undefined }));
          }}
          label="What is the quote for?"
          error={errors.category}
        />

        <div>
          <label htmlFor={quoteId} className="mb-2 block text-sm font-medium text-ink">
            Quote you were given
          </label>
          <div className="relative">
            <span className="num pointer-events-none absolute left-6 top-1/2 -translate-y-1/2 text-3xl text-ink-2">{"₱"}</span>
            <input
              id={quoteId}
              inputMode="decimal"
              autoComplete="off"
              value={quote}
              onChange={(e) => {
                setQuote(e.target.value.replace(/[^0-9.]/g, ""));
                setResult(null);
                setErrors((x) => ({ ...x, quote: undefined }));
              }}
              placeholder="0"
              aria-invalid={Boolean(errors.quote)}
              aria-describedby={errors.quote ? `${quoteId}-err` : undefined}
              className={`num h-20 w-full rounded-full border bg-[var(--bg)] pl-14 pr-6 text-4xl font-semibold text-ink placeholder:text-ink-3 outline-none transition-[border-color,box-shadow] focus:border-ink focus:shadow-[0_0_0_4px_var(--accent-soft)] ${
                errors.quote ? "border-ink" : "border-line"
              }`}
            />
          </div>
          {errors.quote && (
            <p id={`${quoteId}-err`} className="mt-2 text-sm font-medium text-ink">
              {errors.quote}
            </p>
          )}
        </div>

        {cat && (
          <FilterBar
            areas={areas}
            tagSchema={cat.tagSchema}
            area={area}
            tags={tags}
            onArea={setArea}
            onTag={(k, v) => {
              const next = { ...tags, [k]: v };
              if (!v) delete next[k];
              setTags(next);
            }}
            areaLabel="Where are you?"
            allAreasLabel="Anywhere"
          />
        )}

        {errors.form && <p className="text-sm font-medium text-ink">{errors.form}</p>}

        <div>
          <Button type="submit" size="lg" disabled={pending} className="w-full sm:w-auto">
            {pending ? "Checking" : "Check this quote"}
          </Button>
        </div>
      </form>

      <div ref={resultRef} className="scroll-mt-24">
        <AnimatePresence mode="wait">
          {result && (
            <motion.section
              key={`${result.quote}-${category}-${area}`}
              initial={reduce ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, y: 12 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="mt-6"
              aria-live="polite"
            >
              <Verdict result={result} areaName={areaName} slug={category} area={area} />
            </motion.section>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

const HEADLINE = { low: "That's a low price", normal: "That's a normal price", high: "That's on the high side" };

function Verdict({
  result,
  areaName,
  slug,
  area,
}: {
  result: QuoteResult & { quote: number };
  areaName: string;
  slug: string;
  area: string;
}) {
  const { stats, check, quote } = result;

  if (!check || !stats.range.enough) {
    return (
      <div className="rounded-[20px] border border-dashed border-line px-6 py-10">
        <p className="text-xl font-medium tracking-tight">Not enough reports to judge this one</p>
        <p className="mt-2 max-w-[52ch] text-ink-2">
          Fewer than 5 people reported a price with these details. Try &ldquo;Anywhere&rdquo; or clear a detail, then
          check again.
        </p>
      </div>
    );
  }

  const pct = Math.round(Math.abs(check.vsMedian) * 100);
  const comparison =
    pct < 3
      ? `${formatPeso(quote)} is right at the median.`
      : `${formatPeso(quote)} is ${pct}% ${check.vsMedian > 0 ? "above" : "below"} the median of ${formatPeso(stats.range.median)}.`;
  const showCounter = check.counter < quote;

  return (
    <div className="overflow-hidden rounded-[20px] border border-line bg-surface">
      <div className="p-5 md:p-8">
        <p className="text-sm text-ink-2">{areaName}</p>
        <h2 className="mt-1 text-3xl font-semibold leading-[1.1] tracking-[-0.03em] md:text-[44px]">{HEADLINE[check.verdict]}</h2>
        <p className="mt-2 text-ink-2">{comparison}</p>
        <RangeStrip range={stats.range} quote={quote} className="mt-12" />
        <p className="mt-6 text-xs text-ink-2">
          Based on {stats.range.count} reports. This is what people paid, not a fixed rate.
        </p>
      </div>

      <div className="bg-accent p-5 text-accent-ink md:p-8">
        {showCounter ? (
          <>
            <p className="text-sm font-medium">Try offering</p>
            <p className="num mt-1 text-5xl font-semibold tracking-[-0.04em]">{formatPeso(check.counter)}</p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <Script text={`Kuya, ${formatPeso(check.counter)} na lang po?`} hint="Taglish" />
              <Script text={`Could you do ${formatPeso(check.counter)}?`} hint="English" />
            </div>
          </>
        ) : (
          <>
            <p className="text-2xl font-semibold tracking-tight">
              {check.verdict === "low" ? "Good deal. Most people paid more." : "Fair enough. No need to push."}
            </p>
            <p className="mt-2 max-w-[52ch] text-accent-ink/80">
              {check.verdict === "low"
                ? "If the quality checks out, take it. After you pay, add the price so the next person knows."
                : "This sits within what most people paid for the same thing."}
            </p>
          </>
        )}
      </div>

      <div className="flex flex-wrap gap-3 p-5 md:px-8">
        <ButtonLink href={`/app/add?category=${slug}${area ? `&area=${area}` : ""}`} variant="ink">
          Add what you paid
        </ButtonLink>
        <ButtonLink href={`/app/p/${slug}${area ? `?area=${area}` : ""}`} variant="ghost">
          See all reports
        </ButtonLink>
      </div>
    </div>
  );
}

function Script({ text, hint }: { text: string; hint: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        } catch {}
      }}
      className="flex items-center justify-between gap-3 rounded-[14px] bg-accent-ink/[0.07] px-4 py-3 text-left transition-colors hover:bg-accent-ink/[0.12] active:scale-[0.99]"
    >
      <span>
        <span className="block text-[11px] font-medium opacity-70">{hint}</span>
        <span className="block text-[15px] font-medium">&ldquo;{text}&rdquo;</span>
      </span>
      {copied ? <CheckIcon size={18} weight="bold" aria-label="Copied" /> : <Copy size={18} weight="bold" aria-label="Copy" />}
    </button>
  );
}
