import "server-only";
import type { Filters } from "./queries";

/** Reads `?area=makati&tag.size=1.5HP` style params into Filters. */
export function filtersFromParams(params: URLSearchParams | Record<string, string | string[] | undefined>): Filters {
  const entries: [string, string][] =
    params instanceof URLSearchParams
      ? [...params.entries()]
      : Object.entries(params).flatMap(([k, v]) => (typeof v === "string" ? [[k, v] as [string, string]] : []));
  const tags: Record<string, string> = {};
  let area: string | undefined;
  for (const [k, v] of entries) {
    if (!v) continue;
    if (k === "area") area = v;
    else if (k.startsWith("tag.")) tags[k.slice(4)] = v;
  }
  return { area, tags };
}
