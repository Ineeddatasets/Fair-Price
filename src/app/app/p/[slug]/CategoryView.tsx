"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Handshake, Plus, Scales } from "@phosphor-icons/react";
import type { CategoryStats } from "@/server/queries";
import { formatPeso } from "@/lib/pricing";
import { filterQuery, useStats } from "@/lib/useStats";
import { RangeStrip } from "@/components/RangeStrip";
import { FilterBar, type AreaOption, type TagSchema } from "@/components/FilterBar";
import { ButtonLink } from "@/components/ui";

type Cat = { slug: string; name: string; unit: string; group: string; tagSchema: TagSchema };

const timeAgo = (ms: number) => {
  const days = Math.floor((Date.now() - ms) / 86_400_000);
  if (days < 1) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  const months = Math.floor(days / 30);
  return months === 1 ? "a month ago" : `${months} months ago`;
};

export function CategoryView({
  category,
  areas,
  initialStats,
  initialArea,
  initialTags,
}: {
  category: Cat;
  areas: AreaOption[];
  initialStats: CategoryStats;
  initialArea: string;
  initialTags: Record<string, string>;
}) {
  const [area, setArea] = useState(initialArea);
  const [tags, setTags] = useState(initialTags);
  const { stats, loading, error } = useStats(category.slug, area, tags, initialStats);

  const qs = filterQuery(area, tags);
  const sync = (a: string, t: Record<string, string>) => {
    const s = filterQuery(a, t);
    window.history.replaceState(null, "", `/app/p/${category.slug}${s ? `?${s}` : ""}`);
  };

  const range = stats?.range;
  const areaName = areas.find((a) => a.slug === area)?.name ?? "Metro Manila";
  const context = [areaName, ...Object.values(tags).filter(Boolean)].join(", ");

  return (
    <div>
      <Link href="/app" className="inline-flex items-center gap-2 text-sm text-ink-2 hover:text-ink">
        <ArrowLeft size={16} weight="bold" />
        All prices
      </Link>

      <h1 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-[-0.035em] md:text-[52px]">{category.name}</h1>
      <p className="mt-2 text-ink-2">
        {context}, {category.unit}
      </p>

      <section
        aria-live="polite"
        aria-busy={loading}
        className={`mt-8 rounded-[20px] border border-line bg-surface p-5 transition-opacity duration-300 md:p-8 ${loading ? "opacity-60" : ""}`}
      >
        {error ? (
          <p className="text-ink">{error}</p>
        ) : range?.enough ? (
          <>
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <p className="text-sm text-ink-2">Typical range</p>
              <p className="text-sm text-ink-2">
                Based on <span className="num text-ink">{range.count}</span> reports
                {range.excluded > 0 && <>, {range.excluded} outliers left out</>}
              </p>
            </div>
            <p className="num mt-2 text-4xl font-semibold tracking-[-0.04em] md:text-6xl">
              {formatPeso(range.p25)}
              <span className="text-ink-3"> to </span>
              {formatPeso(range.p75)}
            </p>
            <RangeStrip range={range} className="mt-10" key={qs} />
          </>
        ) : (
          <div className="py-6">
            <p className="text-xl font-medium tracking-tight">Not enough reports yet</p>
            <p className="mt-2 max-w-[52ch] text-ink-2">
              We show a range once at least 5 people have reported a price for these details. Try fewer filters, or
              add what you paid.
            </p>
          </div>
        )}
      </section>

      <div className="mt-5 flex flex-wrap gap-3">
        <ButtonLink href={`/app/check?category=${category.slug}${qs ? `&${qs}` : ""}`} variant="primary">
          <Scales size={18} weight="bold" />
          Check a quote
        </ButtonLink>
        <ButtonLink href={`/app/add?category=${category.slug}${area ? `&area=${area}` : ""}`} variant="ghost">
          <Plus size={18} weight="bold" />
          Add a price
        </ButtonLink>
      </div>

      <section className="mt-12">
        <h2 className="text-lg font-semibold tracking-tight">Narrow it down</h2>
        <p className="mt-1 text-sm text-ink-2">Prices move with the details. Pick what matches yours.</p>
        <div className="mt-5">
          <FilterBar
            areas={areas}
            tagSchema={category.tagSchema}
            area={area}
            tags={tags}
            onArea={(a) => {
              setArea(a);
              sync(a, tags);
            }}
            onTag={(k, v) => {
              const next = { ...tags, [k]: v };
              if (!v) delete next[k];
              setTags(next);
              sync(area, next);
            }}
          />
        </div>
      </section>

      {stats && stats.recent.length > 0 && (
        <section className="mt-14">
          <h2 className="text-lg font-semibold tracking-tight">Recent reports</h2>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {stats.recent.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-4 rounded-[20px] bg-surface px-4 py-3.5">
                <div className="min-w-0">
                  <div className="truncate text-sm">
                    {[r.area, ...Object.values(r.tags)].join(", ")}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-2">
                    {r.haggled && (
                      <>
                        <Handshake size={14} weight="bold" aria-hidden />
                        <span>Haggled,</span>
                      </>
                    )}
                    <span>{timeAgo(r.createdAt)}</span>
                  </div>
                </div>
                <span className="num shrink-0 text-base font-medium">{formatPeso(r.amount)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
