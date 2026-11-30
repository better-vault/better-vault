"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDown01Icon, Search01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { kindsOf, type PluginEntry, type PluginKind } from "@/lib/site/plugin-info";

type Filter = "all" | PluginKind;
type Sort = "popular" | "new";

const filters: readonly { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "tools", label: "Studio tools" },
  { id: "mods", label: "Mods" },
  { id: "themes", label: "Themes" },
];

export function PluginSearch({ entries }: { entries: { plugin: PluginEntry; card: ReactNode }[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("popular");
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      const typing = event.target instanceof HTMLElement &&
        (event.target.isContentEditable || event.target.closest("input, textarea, select"));
      if (event.key === "/" && !typing && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault();
        field.current?.focus();
      }
    }
    document.addEventListener("keydown", focusSearch);
    return () => document.removeEventListener("keydown", focusSearch);
  }, []);

  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matchesKind = (plugin: PluginEntry, kind: Filter) =>
    kind === "all" || kindsOf(plugin.adds).includes(kind);

  const shown = entries
    .filter(({ plugin }) => {
      const haystack = [plugin.name, plugin.description, plugin.owner ?? plugin.author, plugin.id, ...plugin.tags]
        .join(" ")
        .toLowerCase();
      return matchesKind(plugin, filter) && words.every((word) => haystack.includes(word));
    })
    .sort(({ plugin: a }, { plugin: b }) =>
      sort === "popular" ? b.stars - a.stars : b.updatedAt.localeCompare(a.updatedAt),
    );

  return (
    <>
      <div className="plugin-controls">
        <div className="plugin-filters" role="group" aria-label="Kinds of plugin">
          {filters.map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}>
              {label} <span>{entries.filter(({ plugin }) => matchesKind(plugin, id)).length}</span>
            </button>
          ))}
        </div>
        <div className="plugin-fields" role="search" aria-label="Plugin gallery">
          <label className="plugin-query">
            <HugeiconsIcon icon={Search01Icon} size={18} aria-hidden="true" />
            <input
              ref={field}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search plugins"
              aria-label="Search plugins"
            />
          </label>
          <label className="plugin-sort">
            <select aria-label="Sort plugins" value={sort} onChange={(event) => setSort(event.target.value as Sort)}>
              <option value="popular">Popular</option>
              <option value="new">Newest</option>
            </select>
            <HugeiconsIcon icon={ArrowDown01Icon} size={18} aria-hidden="true" />
          </label>
        </div>
      </div>
      <p className="sr-only" role="status">{shown.length} {shown.length === 1 ? "plugin" : "plugins"} found</p>
      {shown.length ? (
        <ul className="plugin-grid">{shown.map(({ plugin, card }) => <li key={plugin.id}>{card}</li>)}</ul>
      ) : <p className="mt-10 text-site-muted">No plugins match your search.</p>}
    </>
  );
}
