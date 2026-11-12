import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getCategory, getStats, listAreas } from "@/server/queries";
import { filtersFromParams } from "@/server/filters";
import { CategoryView } from "./CategoryView";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const cat = await getCategory((await params).slug);
  return { title: cat ? `${cat.name}, typical price in Metro Manila | Fair Price` : "Fair Price" };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const cat = await getCategory(slug);
  if (!cat) notFound();

  const filters = filtersFromParams(sp);
  const [areas, stats] = await Promise.all([listAreas(), getStats(cat, filters)]);

  return (
    <CategoryView
      category={{ slug: cat.slug, name: cat.name, unit: cat.unit, group: cat.group, tagSchema: cat.tagSchema }}
      areas={areas.map(({ slug, name }) => ({ slug, name }))}
      initialStats={stats}
      initialArea={filters.area ?? ""}
      initialTags={filters.tags ?? {}}
    />
  );
}
