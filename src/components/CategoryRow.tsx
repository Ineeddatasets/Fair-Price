import Link from "next/link";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import type { CategorySummary } from "@/server/queries";
import { formatPeso } from "@/lib/pricing";
import { RangeStrip } from "./RangeStrip";

export function variantHref(slug: string, variant: Record<string, string>) {
  const q = new URLSearchParams(Object.entries(variant).map(([k, v]) => [`tag.${k}`, v]));
  const s = q.toString();
  return `/app/p/${slug}${s ? `?${s}` : ""}`;
}

export function CategoryRow({ item }: { item: CategorySummary }) {
  const variant = Object.values(item.variant).join(", ");
  return (
    <Link
      href={variantHref(item.slug, item.variant)}
      className="group grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-3 rounded-[20px] px-4 py-5 bg-surface transition-colors hover:bg-surface-2 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_auto] md:px-5"
    >
      <div className="min-w-0">
        <div className="truncate text-[17px] font-medium tracking-tight">{item.name}</div>
        <div className="mt-0.5 truncate text-sm text-ink-2">
          {variant ? `${variant}, ` : ""}
          {item.unit}
        </div>
      </div>

      <div className="col-span-2 row-start-2 md:col-span-1 md:row-start-auto">
        {item.range.enough ? (
          <RangeStrip range={item.range} size="sm" />
        ) : (
          <div className="text-sm text-ink-2">Not enough reports yet</div>
        )}
      </div>

      <div className="col-start-2 row-start-1 flex items-center gap-3 text-right md:col-start-auto md:row-start-auto">
        {item.range.enough && (
          <div>
            <div className="num text-lg font-semibold">{formatPeso(item.range.median)}</div>
            <div className="text-xs text-ink-2">{item.range.count} reports</div>
          </div>
        )}
        <ArrowUpRight
          size={18}
          weight="bold"
          className="hidden text-ink-3 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink md:block"
        />
      </div>
    </Link>
  );
}

export function CategoryRowSkeleton() {
  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-3 px-4 py-5 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_auto] md:px-5">
      <div>
        <div className="skeleton h-4 w-40 rounded-full" />
        <div className="skeleton mt-2 h-3 w-24 rounded-full" />
      </div>
      <div className="skeleton col-span-2 row-start-2 h-7 rounded-full md:col-span-1 md:row-start-auto" />
      <div className="col-start-2 row-start-1 md:col-start-auto md:row-start-auto">
        <div className="skeleton h-5 w-16 rounded-full" />
      </div>
    </div>
  );
}
