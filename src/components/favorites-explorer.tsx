"use client";

import { useMemo, useState } from "react";
import { categoryGroups, type GroupId } from "@/data/category-groups";
import { filterFavorites, type FilterableFavorite, type ViewMode } from "@/lib/deal-filters";
import type { FavoriteEntry } from "@/lib/repository";
import { GroupIcon } from "./category-icon";
import { GroupChips, ResultCount } from "./explorer-parts";
import { FavoriteCard, FavoriteRow } from "./favorite-card";
import { EmptyState, SearchField, ViewToggle } from "./ui";

export type ExplorerFavorite = FavoriteEntry & FilterableFavorite;

export function FavoritesExplorer({ items, initial }: { items: ExplorerFavorite[]; initial?: { query?: string; group?: GroupId | "all" } }) {
  const [query, setQuery] = useState(initial?.query ?? "");
  const [group, setGroup] = useState<GroupId | "all">(initial?.group ?? "all");
  const [view, setView] = useState<ViewMode>("grid");
  const results = useMemo(() => filterFavorites(items, { query, group }), [items, query, group]);
  const counts = useMemo(() => {
    const c: Partial<Record<GroupId, number>> = {};
    for (const i of items) if (i.groupId) c[i.groupId] = (c[i.groupId] ?? 0) + 1;
    return c;
  }, [items]);

  // Sin filtros: catálogo agrupado por categoría. Con filtros: resultados planos.
  const sections =
    query.trim() === "" && group === "all"
      ? categoryGroups.map((g) => ({ group: g, items: results.filter((r) => r.groupId === g.id) })).filter((s) => s.items.length)
      : [{ group: null, items: results }];

  const renderItems = (list: ExplorerFavorite[]) =>
    view === "grid" ? (
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {list.map((f) => (
          <li key={f.id}>
            <FavoriteCard item={f} />
          </li>
        ))}
      </ul>
    ) : (
      <div className="overflow-hidden rounded-2xl border border-line bg-panel shadow-xs">
        <ul className="divide-y divide-line">
          {list.map((f) => (
            <li key={f.id}>
              <FavoriteRow item={f} />
            </li>
          ))}
        </ul>
      </div>
    );

  return (
    <div>
      <div className="space-y-4">
        <SearchField value={query} onChange={setQuery} placeholder="Buscar en Favoritos por producto, marca o uso…" label="Buscar en Favoritos" />
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-6">
          <GroupChips value={group} onChange={setGroup} counts={counts} />
          <div className="flex shrink-0 items-center justify-end gap-3">
            <ResultCount n={results.length} singular="producto" plural="productos" />
            <ViewToggle value={view} onChange={setView} />
          </div>
        </div>
      </div>

      <div key={`${view}-${group}`} className="mt-6 animate-fade-up space-y-10">
        {results.length === 0 ? (
          <EmptyState
            title="No hemos encontrado productos"
            text="Prueba con otras palabras o elige otra categoría."
            action={
              <button type="button" onClick={() => { setQuery(""); setGroup("all"); }} className="inline-flex h-10 items-center rounded-full bg-accent px-5 text-sm font-medium text-white transition-colors hover:bg-accent-strong">
                Ver todos los favoritos
              </button>
            }
          />
        ) : (
          sections.map((s) => (
            <section key={s.group?.id ?? "results"} id={s.group?.id} aria-label={s.group?.name ?? "Resultados"}>
              {s.group && (
                <div className="mb-4 flex items-center gap-2.5">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent">
                    <GroupIcon id={s.group.id} size={16} />
                  </span>
                  <h2 className="text-[1.05rem] font-semibold tracking-[-0.01em]">{s.group.name}</h2>
                  <span className="tabular text-sm text-muted">{s.items.length}</span>
                </div>
              )}
              {renderItems(s.items)}
            </section>
          ))
        )}
      </div>
    </div>
  );
}
