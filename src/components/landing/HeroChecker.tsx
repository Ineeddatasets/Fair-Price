"use client";

import Link from "next/link";
import { useId, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight } from "@phosphor-icons/react";
import { checkQuote, formatPeso, type Range } from "@/lib/pricing";
import { RangeStrip } from "../RangeStrip";

const WORD = { low: "Low", normal: "Normal", high: "High" } as const;

/** The real quote checker, running on live Makati data, embedded in the hero. */
export function HeroChecker({ range }: { range: Range }) {
  const [value, setValue] = useState("1600");
  const id = useId();
  const reduce = useReducedMotion();

  const quote = Math.round(Number(value || 0) * 100);
  const check = useMemo(() => (quote > 0 ? checkQuote(quote, range) : null), [quote, range]);

  return (
    <div className="rounded-[20px] border border-line bg-surface p-5 shadow-[0_40px_100px_-40px_rgb(var(--shadow)/0.35)] md:p-7">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[15px] font-medium tracking-tight">Aircon cleaning, split type</p>
          <p className="text-sm text-ink-2">Makati, from {range.count} reports</p>
        </div>
        <AnimatePresence mode="popLayout" initial={false}>
          {check && (
            <motion.span
              key={check.verdict}
              initial={reduce ? false : { opacity: 0, y: 8, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduce ? undefined : { opacity: 0, y: -8, scale: 0.9 }}
              transition={{ type: "spring", stiffness: 260, damping: 22 }}
              className={`rounded-full px-3 py-1 text-sm font-semibold ${
                check.verdict === "high" ? "bg-ink text-[var(--bg)]" : "bg-accent text-accent-ink"
              }`}
            >
              {WORD[check.verdict]}
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <label htmlFor={id} className="mt-6 block text-sm text-ink-2">
        Their quote
      </label>
      <div className="relative mt-1.5">
        <span className="num pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 text-4xl text-ink-3 md:text-5xl">
          {"₱"}
        </span>
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          value={value}
          onChange={(e) => setValue(e.target.value.replace(/[^0-9]/g, "").slice(0, 6))}
          className="num w-full border-b-2 border-line bg-transparent pb-2 pl-8 text-4xl font-semibold text-ink outline-none transition-colors focus:border-ink md:pl-10 md:text-5xl"
        />
      </div>

      <RangeStrip range={range} quote={quote > 0 ? quote : null} className="mt-10" />

      <div className="mt-6 flex items-center justify-between gap-4 rounded-[14px] bg-surface-2 px-4 py-3">
        <p className="text-sm text-ink">
          {check && check.counter < quote ? (
            <>
              Try offering <span className="num font-semibold">{formatPeso(check.counter)}</span>
            </>
          ) : check ? (
            "Within what most people paid."
          ) : (
            "Type a quote to compare."
          )}
        </p>
        <Link
          href={`/app/check?category=aircon-cleaning&area=makati&tag.type=split${quote > 0 ? `&quote=${quote / 100}` : ""}`}
          className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-ink"
        >
          Details
          <ArrowRight size={14} weight="bold" />
        </Link>
      </div>
    </div>
  );
}
