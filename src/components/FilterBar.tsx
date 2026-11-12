"use client";

import { Chip } from "./ui";

export type AreaOption = { slug: string; name: string };
export type TagSchema = Record<string, string[]>;

const TAG_LABELS: Record<string, string> = {
  buyer: "Buyer",
  time: "Time",
  type: "Type",
  size: "Size",
  service: "Service",
  urgency: "Urgency",
  home: "Home",
  delivery: "Delivery",
  brand: "Brand",
  phone: "Phone",
  part: "Part",
  oil: "Oil",
  shop: "Shop",
  place: "Place",
  grade: "Grade",
  market: "Bought at",
};

export function tagLabel(key: string) {
  return TAG_LABELS[key] ?? key[0].toUpperCase() + key.slice(1);
}

/** Area chips plus one chip row per tag. Clicking an active chip clears it. */
export function FilterBar({
  areas,
  tagSchema,
  area,
  tags,
  onArea,
  onTag,
  areaLabel = "Area",
  allAreasLabel = "All of Metro Manila",
}: {
  areas: AreaOption[];
  tagSchema: TagSchema;
  area: string;
  tags: Record<string, string>;
  onArea: (slug: string) => void;
  onTag: (key: string, value: string) => void;
  areaLabel?: string;
  allAreasLabel?: string | null;
}) {
  return (
    <div className="flex flex-col gap-5">
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-ink">{areaLabel}</legend>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
          {allAreasLabel && (
            <Chip active={!area} onClick={() => onArea("")}>
              {allAreasLabel}
            </Chip>
          )}
          {areas.map((a) => (
            <Chip key={a.slug} active={area === a.slug} onClick={() => onArea(area === a.slug && allAreasLabel ? "" : a.slug)}>
              {a.name}
            </Chip>
          ))}
        </div>
      </fieldset>
      {Object.entries(tagSchema).map(([key, values]) => (
        <fieldset key={key}>
          <legend className="mb-2 text-sm font-medium text-ink">{tagLabel(key)}</legend>
          <div className="flex flex-wrap gap-2">
            {values.map((v) => (
              <Chip key={v} active={tags[key] === v} onClick={() => onTag(key, tags[key] === v ? "" : v)}>
                {v}
              </Chip>
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  );
}
