import type { Metadata } from "next";
import { listAreas, listCategoryOptions } from "@/server/queries";
import { filtersFromParams } from "@/server/filters";
import { CheckView } from "./CheckView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Check a quote | Fair Price" };

export default async function CheckPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const [options, areas] = await Promise.all([listCategoryOptions(), listAreas()]);
  const filters = filtersFromParams(sp);
  const category = typeof sp.category === "string" && options.some((o) => o.slug === sp.category) ? sp.category : "";
  const quote = typeof sp.quote === "string" ? sp.quote.replace(/[^0-9.]/g, "") : "";

  return (
    <CheckView
      options={options}
      areas={areas.map(({ slug, name }) => ({ slug, name }))}
      initial={{ category, area: filters.area ?? "", tags: filters.tags ?? {}, quote }}
    />
  );
}
