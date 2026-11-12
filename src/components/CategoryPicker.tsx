"use client";

import { useId, useMemo, useRef, useState } from "react";
import { CaretDown, Check } from "@phosphor-icons/react";

export type PickerOption = { slug: string; name: string; group: string; aliases?: string[] };

function matches(o: PickerOption, q: string) {
  const s = q.toLowerCase().trim();
  if (!s) return true;
  return [o.name, o.group, ...(o.aliases ?? [])].some((f) => f.toLowerCase().includes(s));
}

/** Accessible combobox: type to filter, arrows to move, Enter to pick. */
export function CategoryPicker({
  options,
  value,
  onChange,
  label = "What is it for?",
  error,
}: {
  options: PickerOption[];
  value: string;
  onChange: (slug: string) => void;
  label?: string;
  error?: string;
}) {
  const id = useId();
  const selected = options.find((o) => o.slug === value);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => options.filter((o) => matches(o, query)), [options, query]);

  function choose(o: PickerOption) {
    onChange(o.slug);
    setQuery("");
    setOpen(false);
    inputRef.current?.blur();
  }

  return (
    <div className="relative">
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-ink">
        {label}
      </label>
      <div className="relative">
        <input
          ref={inputRef}
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-err` : undefined}
          autoComplete="off"
          value={open ? query : selected?.name ?? ""}
          placeholder={selected ? selected.name : "Search, e.g. aircon cleaning"}
          onFocus={() => {
            setOpen(true);
            setActive(0);
          }}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => Math.min(a + 1, filtered.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, 0));
            } else if (e.key === "Enter" && open && filtered[active]) {
              e.preventDefault();
              choose(filtered[active]);
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
          className={`h-14 w-full rounded-full border bg-surface pl-5 pr-12 text-[17px] text-ink placeholder:text-ink-2 outline-none transition-[border-color,box-shadow] focus:border-ink focus:shadow-[0_0_0_4px_var(--accent-soft)] ${
            error ? "border-ink" : "border-line"
          }`}
        />
        <CaretDown size={18} weight="bold" className="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 text-ink-2" />
      </div>
      {error && (
        <p id={`${id}-err`} className="mt-2 text-sm font-medium text-ink">
          {error}
        </p>
      )}

      {open && (
        <ul
          id={`${id}-list`}
          role="listbox"
          className="absolute inset-x-0 top-[calc(100%+8px)] z-20 max-h-80 overflow-y-auto rounded-[20px] border border-line bg-surface p-1.5 shadow-[0_24px_60px_rgb(var(--shadow)/0.16)]"
        >
          {filtered.length === 0 && <li className="px-4 py-3 text-sm text-ink-2">Nothing matches. Try another word.</li>}
          {filtered.map((o, i) => (
            <li
              key={o.slug}
              role="option"
              aria-selected={o.slug === value}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(o)}
              onMouseEnter={() => setActive(i)}
              className={`flex cursor-pointer items-center justify-between gap-3 rounded-[14px] px-4 py-2.5 ${
                i === active ? "bg-surface-2" : ""
              }`}
            >
              <span>
                <span className="block text-[15px] text-ink">{o.name}</span>
                <span className="block text-xs text-ink-2">{o.group}</span>
              </span>
              {o.slug === value && <Check size={16} weight="bold" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
