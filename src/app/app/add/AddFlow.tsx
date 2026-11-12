"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, CheckCircle, Hourglass } from "@phosphor-icons/react";
import type { CategoryOption } from "@/server/queries";
import { formatPeso } from "@/lib/pricing";
import { CategoryPicker } from "@/components/CategoryPicker";
import { FilterBar, type AreaOption } from "@/components/FilterBar";
import { Button, ButtonLink } from "@/components/ui";

const SCREENS = ["What did you pay for?", "How much did you pay?", "Where, and any details?"];

type Done = { status: "live" | "held"; count: number; amount: number };

export function AddFlow({
  options,
  areas,
  initialCategory,
  initialArea,
}: {
  options: CategoryOption[];
  areas: AreaOption[];
  initialCategory: string;
  initialArea: string;
}) {
  const [screen, setScreen] = useState(initialCategory ? 1 : 0);
  const [category, setCategory] = useState(initialCategory);
  const [amount, setAmount] = useState("");
  const [area, setArea] = useState(initialArea);
  const [tags, setTags] = useState<Record<string, string>>({});
  const [haggled, setHaggled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState<Done | null>(null);
  const amountRef = useRef<HTMLInputElement>(null);
  const amountId = useId();
  const reduce = useReducedMotion();

  const cat = options.find((o) => o.slug === category);

  useEffect(() => {
    if (screen === 1) amountRef.current?.focus();
  }, [screen]);

  function next() {
    setError(null);
    if (screen === 0 && !cat) return setError("Pick what you paid for.");
    if (screen === 1) {
      const n = Number(amount);
      if (!amount || !Number.isFinite(n) || n <= 0) return setError("Enter the amount you paid, in pesos.");
    }
    setScreen((s) => s + 1);
  }

  async function submit() {
    if (!area) return setError("Pick the area where you paid.");
    setError(null);
    setPending(true);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ category, area, amount: Number(amount), tags, haggled }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setDone({ status: data.status, count: data.count, amount: Math.round(Number(amount) * 100) });
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Couldn't save that. Try again.");
    } finally {
      setPending(false);
    }
  }

  function reset() {
    setDone(null);
    setScreen(0);
    setCategory("");
    setAmount("");
    setTags({});
    setHaggled(false);
  }

  const slide = {
    initial: reduce ? false : { opacity: 0, x: 28 },
    animate: { opacity: 1, x: 0 },
    exit: reduce ? undefined : { opacity: 0, x: -28 },
    transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] as const },
  };

  if (done) {
    return (
      <motion.div {...slide} className="pt-6">
        {done.status === "live" ? (
          <CheckCircle size={48} weight="bold" className="text-ink" />
        ) : (
          <Hourglass size={48} weight="bold" className="text-ink" />
        )}
        <h1 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-[-0.035em] md:text-5xl">
          {done.status === "live" ? "Added. Thank you." : "Saved, and held for review"}
        </h1>
        <p className="mt-3 max-w-[50ch] text-ink-2">
          {done.status === "live"
            ? `Your ${formatPeso(done.amount)} for ${cat?.name.toLowerCase()} now counts toward ${done.count} reports with the same details.`
            : `${formatPeso(done.amount)} is far from what others reported, so it stays out of the range until someone reviews it.`}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href={`/app/p/${category}?area=${area}`} variant="ink">
            See the range
          </ButtonLink>
          <Button variant="ghost" onClick={reset}>
            Add another
          </Button>
        </div>
      </motion.div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-3">
        {screen > 0 ? (
          <button
            type="button"
            onClick={() => {
              setError(null);
              setScreen((s) => s - 1);
            }}
            className="grid h-10 w-10 place-items-center rounded-full border border-line text-ink hover:bg-surface-2 active:scale-95"
            aria-label="Back"
          >
            <ArrowLeft size={18} weight="bold" />
          </button>
        ) : null}
        <div className="flex flex-1 gap-1.5" aria-hidden>
          {SCREENS.map((_, i) => (
            <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-surface-2">
              <motion.span
                className="block h-full origin-left rounded-full bg-ink"
                initial={false}
                animate={{ scaleX: i <= screen ? 1 : 0 }}
                transition={{ duration: reduce ? 0 : 0.5, ease: [0.16, 1, 0.3, 1] }}
              />
            </span>
          ))}
        </div>
      </div>

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (screen < 2) next();
          else submit();
        }}
        className="mt-10"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={screen} {...slide}>
            <h1 className="text-4xl font-semibold leading-[1.05] tracking-[-0.035em] md:text-5xl">{SCREENS[screen]}</h1>

            {screen === 0 && (
              <div className="mt-8">
                <CategoryPicker
                  options={options}
                  value={category}
                  onChange={(s) => {
                    setCategory(s);
                    setTags({});
                    setError(null);
                    setScreen(1);
                  }}
                  label="Search the list"
                  error={error ?? undefined}
                />
              </div>
            )}

            {screen === 1 && (
              <div className="mt-8">
                <p className="mb-6 text-ink-2">
                  {cat?.name}, {cat?.unit}
                </p>
                <label htmlFor={amountId} className="mb-2 block text-sm font-medium text-ink">
                  Amount paid
                </label>
                <div className="relative">
                  <span className="num pointer-events-none absolute left-6 top-1/2 -translate-y-1/2 text-4xl text-ink-2">{"₱"}</span>
                  <input
                    ref={amountRef}
                    id={amountId}
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder="0"
                    value={amount}
                    onChange={(e) => {
                      setAmount(e.target.value.replace(/[^0-9.]/g, ""));
                      setError(null);
                    }}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? `${amountId}-err` : `${amountId}-help`}
                    className={`num h-24 w-full rounded-full border bg-surface pl-16 pr-6 text-5xl font-semibold text-ink placeholder:text-ink-3 outline-none transition-[border-color,box-shadow] focus:border-ink focus:shadow-[0_0_0_4px_var(--accent-soft)] ${
                      error ? "border-ink" : "border-line"
                    }`}
                  />
                </div>
                {error ? (
                  <p id={`${amountId}-err`} className="mt-2 text-sm font-medium text-ink">
                    {error}
                  </p>
                ) : (
                  <p id={`${amountId}-help`} className="mt-2 text-sm text-ink-2">
                    The final amount, after any haggling.
                  </p>
                )}
              </div>
            )}

            {screen === 2 && cat && (
              <div className="mt-8 flex flex-col gap-6">
                <FilterBar
                  areas={areas}
                  tagSchema={cat.tagSchema}
                  area={area}
                  tags={tags}
                  onArea={(a) => {
                    setArea(a);
                    setError(null);
                  }}
                  onTag={(k, v) => {
                    const n = { ...tags, [k]: v };
                    if (!v) delete n[k];
                    setTags(n);
                  }}
                  areaLabel="Area"
                  allAreasLabel={null}
                />

                <label className="flex cursor-pointer items-center justify-between gap-4 rounded-[20px] border border-line bg-surface px-5 py-4">
                  <span>
                    <span className="block text-[15px] font-medium">I haggled the price down</span>
                    <span className="block text-sm text-ink-2">Helps tell first offers from final prices.</span>
                  </span>
                  <input type="checkbox" checked={haggled} onChange={(e) => setHaggled(e.target.checked)} className="peer sr-only" />
                  <span
                    aria-hidden
                    className="relative h-7 w-12 shrink-0 rounded-full bg-surface-2 transition-colors peer-checked:bg-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-surface after:shadow after:transition-transform peer-checked:after:translate-x-5 peer-checked:after:bg-accent"
                  />
                </label>

                {error && <p className="text-sm font-medium text-ink">{error}</p>}
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {screen > 0 && (
          <div className="mt-10">
            <Button type="submit" size="lg" disabled={pending} className="w-full sm:w-auto sm:min-w-48">
              {screen < 2 ? "Next" : pending ? "Saving" : "Add price"}
            </Button>
          </div>
        )}
      </form>
    </div>
  );
}
