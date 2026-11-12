"use client";

import { motion, useReducedMotion } from "motion/react";
import { useMemo, useState } from "react";
import { formatPeso } from "@/lib/pricing";

export type StripRange = {
  min: number;
  p25: number;
  median: number;
  p75: number;
  max: number;
  kept: number[];
};

type Props = {
  range: StripRange;
  quote?: number | null;
  size?: "sm" | "lg";
  /** Show p25 / median / p75 values under the strip. */
  labels?: boolean;
  className?: string;
};

const spring = { type: "spring", stiffness: 140, damping: 20 } as const;

/** Deterministic vertical jitter so the dot field reads as a swarm, not a line. */
function jitter(i: number) {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

export function RangeStrip({ range, quote, size = "lg", labels = size === "lg", className = "" }: Props) {
  const reduce = useReducedMotion();
  const [hover, setHover] = useState<number | null>(null);

  const domain = useMemo(() => {
    const span = Math.max(range.max - range.min, range.median * 0.2, 1);
    let lo = Math.max(0, range.min - span * 0.08);
    let hi = range.max + span * 0.08;
    if (quote != null && quote > 0) {
      // Let a wild quote stretch the axis, but never so far the data collapses into a sliver.
      lo = Math.min(lo, Math.max(0, quote - span * 0.1), lo);
      hi = Math.max(hi, Math.min(quote + span * 0.12, range.max + span * 0.7));
    }
    return { lo, hi };
  }, [range, quote]);

  // Rounded so server and client serialize identical style strings.
  const pct = (v: number) =>
    Math.round(Math.min(100, Math.max(0, ((v - domain.lo) / (domain.hi - domain.lo)) * 100)) * 100) / 100;
  const lg = size === "lg";
  const trackH = lg ? 72 : 28;
  const dot = lg ? 8 : 5;

  // Thin the dot field on very dense categories so each mark stays legible.
  const dots = useMemo(() => {
    const step = Math.max(1, Math.ceil(range.kept.length / (lg ? 90 : 40)));
    return range.kept.filter((_, i) => i % step === 0);
  }, [range.kept, lg]);

  const quoteClamped = quote != null && quote > domain.hi;

  return (
    <div className={`[overflow-x:clip] ${className}`}>
      <div
        className="relative mx-2.5 w-[calc(100%-20px)]"
        style={{ height: trackH }}
        role="img"
        aria-label={`Typical range ${formatPeso(range.p25)} to ${formatPeso(range.p75)}, median ${formatPeso(range.median)}, from ${range.kept.length} reports.`}
      >
        {/* Baseline */}
        <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-line" />

        {/* Typical range band (p25 to p75) */}
        <motion.div
          className="absolute inset-y-[18%] origin-left rounded-[10px] bg-accent-soft"
          style={{ left: `${pct(range.p25)}%`, width: `${Math.max(pct(range.p75) - pct(range.p25), 1.5)}%` }}
          initial={reduce ? false : { scaleX: 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
        />

        {/* Report dots */}
        {dots.map((v, i) => {
          const y = Math.round(lg ? 14 + jitter(i) * (trackH - 28) : 6 + jitter(i) * (trackH - 12));
          const active = hover === i;
          return (
            <motion.span
              key={`${i}-${v}`}
              className="absolute rounded-full bg-ink ring-2 ring-[var(--surface)]"
              style={{ left: `${pct(v)}%`, top: y, width: dot, height: dot, marginLeft: -dot / 2, marginTop: -dot / 2 }}
              initial={reduce ? false : { opacity: 0, scale: 0 }}
              animate={{ opacity: hover == null || active ? 0.9 : 0.35, scale: active ? 1.6 : 1 }}
              transition={reduce ? { duration: 0 } : { ...spring, delay: hover == null ? 0.25 + i * 0.008 : 0 }}
              onPointerEnter={lg ? () => setHover(i) : undefined}
              onPointerLeave={lg ? () => setHover(null) : undefined}
            />
          );
        })}

        {/* Median tick */}
        <motion.div
          className="absolute top-[-6px] bottom-[-6px] w-[2px] -translate-x-1/2 rounded-full bg-ink"
          style={{ left: `${pct(range.median)}%` }}
          initial={reduce ? false : { scaleY: 0 }}
          animate={{ scaleY: 1 }}
          transition={{ ...spring, delay: 0.5 }}
        />

        {/* Hover tooltip for a single report */}
        {lg && hover != null && dots[hover] != null && (
          <div
            className="pointer-events-none absolute -top-9 z-10 -translate-x-1/2 rounded-full bg-ink px-2.5 py-1 text-xs text-[var(--bg)] num"
            style={{ left: `${pct(dots[hover])}%` }}
          >
            {formatPeso(dots[hover])}
          </div>
        )}

        {/* Quote marker: a full-width layer translated by its own width, so it moves on transform only. */}
        {quote != null && quote > 0 && (
          <motion.div
            className="pointer-events-none absolute inset-0"
            initial={reduce ? false : { x: "0%", opacity: 0 }}
            animate={{ x: `${pct(quote)}%`, opacity: 1 }}
            transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 120, damping: 16, mass: 0.9 }}
          >
            <div className="absolute top-[-14px] bottom-[-14px] left-0 w-[3px] -translate-x-1/2 rounded-full bg-ink" />
            <div
              className={`absolute left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-ink bg-accent ${lg ? "h-5 w-5" : "h-3.5 w-3.5"}`}
            />
            {quoteClamped && (
              <span className="absolute -top-6 left-0 -translate-x-full pr-2 text-[11px] text-ink-2 whitespace-nowrap">
                off the chart
              </span>
            )}
          </motion.div>
        )}
      </div>

      {labels && (
        <dl className="mt-5 grid grid-cols-3 text-ink">
          <Stat title="Low end" value={range.p25} />
          <Stat title="Median" value={range.median} className="text-center" strong />
          <Stat title="High end" value={range.p75} className="text-right" />
        </dl>
      )}
    </div>
  );
}

function Stat({ title, value, className = "", strong }: { title: string; value: number; className?: string; strong?: boolean }) {
  return (
    <div className={className}>
      <dt className="text-xs text-ink-2">{title}</dt>
      <dd className={`num mt-0.5 ${strong ? "text-xl font-semibold" : "text-base"}`}>{formatPeso(value)}</dd>
    </div>
  );
}
