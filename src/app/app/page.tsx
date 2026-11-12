import { listSummaries } from "@/server/queries";
import { SearchView } from "./SearchView";

export const dynamic = "force-dynamic";

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const [{ q }, all] = await Promise.all([searchParams, listSummaries()]);
  return <SearchView all={all} initialQuery={q ?? ""} />;
}
