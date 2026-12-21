"use client";

import { useMemo, useState } from "react";
import { categoryGroups, type GroupId } from "@/data/category-groups";
import { filterFavorites, type FilterableFavorite, type ViewMode } from "@/lib/deal-filters";
import { favoriteListing } from "@/lib/listing";
import type { FavoriteEntry } from "@/lib/repository";
import { buttonClass } from "./button";
import { GroupIcon } from "./category-icon";
import { FilterPanel } from "./filter-panel";
import { SectionTitle } from "./page-header";
import { ProductGrid } from "./product-grid";
import { EmptyState } from "./states";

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

  const isFiltered = query.trim() !== "" || group !== "all";
  const clear = () => {
    setQuery("");
    setGroup("all");
  };
  const show = (list: ExplorerFavorite[]) => <ProductGrid items={list.map(favoriteListing)} view={view} />;

  return (
    <div>
      <FilterPanel
        query={query}
        onQuery={setQuery}
        searchLabel="Buscar en Favoritos"
        placeholder="Buscar en Favoritos por producto, marca o uso…"
        group={group}
        onGroup={setGroup}
        counts={counts}
        view={view}
        onView={setView}
        resultText={`${results.length} ${results.length === 1 ? "producto" : "productos"}`}
        onClear={isFiltered ? clear : undefined}
      />

      {/* Sin filtros: catálogo agrupado por categoría. Con filtros: resultados seguidos. */}
      {results.length === 0 ? (
        <div className="mt-5">
          <EmptyState
            title="No hemos encontrado productos"
            text="Prueba con otras palabras o elige otra categoría."
            action={
              <button type="button" onClick={clear} className={buttonClass()}>
                Ver todos los favoritos
              </button>
            }
          />
        </div>
      ) : isFiltered ? (
        <section className="mt-5">
          <h2 className="sr-only">Resultados</h2>
          {show(results)}
        </section>
      ) : (
        <div className="mt-6 space-y-9">
          {categoryGroups.map((g) => {
            const list = results.filter((r) => r.groupId === g.id);
            return list.length ? (
              <section key={g.id} id={g.id}>
                <SectionTitle title={g.name} count={list.length} icon={<GroupIcon id={g.id} size={19} />} />
                {show(list)}
              </section>
            ) : null;
          })}
        </div>
      )}
    </div>
  );
}
