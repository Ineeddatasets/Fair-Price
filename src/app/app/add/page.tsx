import type { Metadata } from "next";
import { listAreas, listCategoryOptions } from "@/server/queries";
import { AddFlow } from "./AddFlow";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Add a price | Fair Price" };

export default async function AddPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const [options, areas] = await Promise.all([listCategoryOptions(), listAreas()]);
  const category = typeof sp.category === "string" && options.some((o) => o.slug === sp.category) ? sp.category : "";
  const area = typeof sp.area === "string" && areas.some((a) => a.slug === sp.area) ? sp.area : "";

  return (
    <AddFlow
      options={options}
      areas={areas.map(({ slug, name }) => ({ slug, name }))}
      initialCategory={category}
      initialArea={area}
    />
  );
}
