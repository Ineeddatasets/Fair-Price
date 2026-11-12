"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { MagnifyingGlass, X } from "@phosphor-icons/react";
import type { CategorySummary } from "@/server/queries";
import { CategoryRow, CategoryRowSkeleton } from "@/components/CategoryRow";
import { ButtonLink, Chip } from "@/components/ui";

const GROUPS = ["All", "Transport", "Home services", "Repairs", "Personal care", "Market"];

export function SearchView({ all, initialQuery }: { all: CategorySummary[]; initialQuery: string }) {
  const [query, setQuery] = useState(initialQuery);
  const [group, setGroup] = useState("All");
  const [results, setResults] = useState<CategorySummary[] | null>(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const q = query.trim();
    const url = new URL(window.location.href);
    if (q) url.searchParams.set("q", q);
    else url.searchParams.delete("q");
    window.history.replaceState(null, "", url);

    if (!q) {
      setResults(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: ctrl.signal });
        const data = (await res.json()) as { results: CategorySummary[] };
        setResults(data.results);
      } catch {
        // Aborted by a newer keystroke.
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 180);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [query]);

  const browsing = useMemo(
    () => (group === "All" ? all : all.filter((c) => c.group === group)),
    [all, group],
  );

  const searching = query.trim().length > 0;
  const list = searching ? results ?? [] : browsing;

  return (
    <div>
      <h1 className="text-4xl font-semibold leading-[1.05] tracking-[-0.035em] md:text-5xl">
        What are you paying for?
      </h1>

      <label htmlFor="search" className="sr-only">
        Search a price
      </label>
      <div className="relative mt-7">
        <MagnifyingGlass size={20} weight="bold" className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-ink-2" />
        <input
          ref={inputRef}
          id="search"
          type="search"
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Try aircon, taxi, haircut"
          className="h-16 w-full rounded-full border border-line bg-surface pl-14 pr-14 text-lg text-ink placeholder:text-ink-2 shadow-[0_1px_0_rgb(var(--shadow)/0.04)] outline-none transition-[border-color,box-shadow] focus:border-ink focus:shadow-[0_0_0_4px_var(--accent-soft)] [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
            className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full text-ink-2 hover:bg-surface-2 hover:text-ink"
          >
            <X size={18} weight="bold" />
          </button>
        )}
      </div>

      {!searching && (
        <div className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
          {GROUPS.map((g) => (
            <Chip key={g} active={group === g} onClick={() => setGroup(g)}>
              {g}
            </Chip>
          ))}
        </div>
      )}

      <section className="mt-10" aria-live="polite">
        <h2 className="px-4 text-sm text-ink-2 md:px-5">
          {searching
            ? loading
              ? "Searching"
              : `${list.length} ${list.length === 1 ? "match" : "matches"}`
            : group === "All"
              ? "Popular in Metro Manila"
              : group}
        </h2>

        <div className="mt-2 flex flex-col gap-1">
          {searching && loading && results == null
            ? Array.from({ length: 4 }, (_, i) => <CategoryRowSkeleton key={i} />)
            : list.map((item) => <CategoryRow key={item.slug} item={item} />)}
        </div>

        {searching && !loading && results?.length === 0 && (
          <div className="mt-6 rounded-[20px] border border-dashed border-line px-6 py-12 text-center">
            <p className="text-xl font-medium tracking-tight">No prices for &ldquo;{query.trim()}&rdquo; yet</p>
            <p className="mx-auto mt-2 max-w-[44ch] text-ink-2">
              Fair Price covers 25 everyday services and goods in Metro Manila so far. Try a simpler word, like
              &ldquo;taxi&rdquo; or &ldquo;haircut&rdquo;.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <ButtonLink href="/app/add" variant="ink">
                Add a price
              </ButtonLink>
            </div>
          </div>
        )}
      </section>

      {!searching && (
        <p className="mt-10 px-4 text-sm text-ink-2 md:px-5">
          Prices are the typical range people reported, not a fixed rate.{" "}
          <Link href="/app/check" className="text-ink underline decoration-line underline-offset-4 hover:decoration-ink">
            Got a quote? Check it.
          </Link>
        </p>
      )}
    </div>
  );
}
