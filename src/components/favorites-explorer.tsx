"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { categoryGroups } from "@/data/category-groups";
import { countByGroup } from "@/lib/category-counts";
import type { ViewMode } from "@/lib/deal-filters";
import {
  availableFavoriteSorts,
  defaultFavoriteFilters,
  favoriteFiltersFromParams,
  favoriteFiltersToParams,
  filterFavorites,
  type FavoriteFilterState,
  type FilterableFavorite,
} from "@/lib/favorite-filters";
import { favoriteListing, type FavoriteWithOffer } from "@/lib/listing";
import { buttonClass } from "./button";
import { GroupIcon } from "./category-icon";
import { filterMenu, FilterPanel } from "./filter-panel";
import { SectionTitle } from "./page-header";
import { ProductGrid } from "./product-grid";
import { EmptyState } from "./states";
import { URL_DELAY_MS, useUrlFilters } from "./use-url-filters";

export type ExplorerFavorite = FavoriteWithOffer & Pick<FilterableFavorite, "groupId" | "searchText">;

const codec = { fromParams: favoriteFiltersFromParams, toParams: favoriteFiltersToParams };

export function FavoritesExplorer({ items, urlQuery = "" }: { items: ExplorerFavorite[]; urlQuery?: string }) {
  const { filters: requested, update } = useUrlFilters(urlQuery, codec);
  const [view, setView] = useState<ViewMode>("grid");

  const sorts = useMemo(() => availableFavoriteSorts(items), [items]);
  // Un enlace antiguo puede pedir un orden que ahora no tiene datos detrás.
  const filters = useMemo<FavoriteFilterState>(
    () => (sorts.some((o) => o.value === requested.sort) ? requested : { ...requested, sort: defaultFavoriteFilters.sort }),
    [requested, sorts],
  );
  const results = useMemo(() => filterFavorites(items, filters), [items, filters]);
  // Cada categoría indica cuántos productos quedarían con la búsqueda actual.
  const counts = useMemo(() => countByGroup(filterFavorites(items, { ...filters, group: "all" })), [items, filters]);

  const set = <K extends keyof FavoriteFilterState>(key: K, value: FavoriteFilterState[K]) => update({ ...filters, [key]: value }, key === "query" ? URL_DELAY_MS : 0);
  const clear = () => update(defaultFavoriteFilters);
  const isFiltered = favoriteFiltersToParams(filters).size > 0;

  if (items.length === 0) {
    return (
      <EmptyState
        title="Todavía no hay favoritos publicados"
        text="Estamos preparando la selección. Mientras tanto, puedes mirar los Chollos."
        action={
          <Link href="/chollos" className={buttonClass()}>
            Ver Chollos
          </Link>
        }
      />
    );
  }

  const show = (list: ExplorerFavorite[]) => <ProductGrid items={list.map(favoriteListing)} view={view} />;
  const ungrouped = results.filter((r) => r.groupId === null);

  return (
    <div>
      <FilterPanel
        prominent
        query={filters.query}
        onQuery={(v) => set("query", v)}
        searchLabel="Buscar en Favoritos"
        placeholder="Buscar productos, marcas o categorías..."
        group={filters.group}
        onGroup={(v) => set("group", v)}
        counts={counts}
        view={view}
        onView={setView}
        resultText={`${results.length} ${results.length === 1 ? "producto" : "productos"}`}
        onClear={isFiltered ? clear : undefined}
        menus={[filterMenu("Ordenar por", filters.sort, sorts, (v) => set("sort", v))]}
      />

      {/* Sin filtros: catálogo agrupado por categoría. Con filtros u otro orden: resultados seguidos. */}
      {results.length === 0 ? (
        <section className="mt-5">
          <h2 className="sr-only">Resultados</h2>
          <EmptyState
            title="No hemos encontrado productos"
            text="Ningún favorito coincide con la búsqueda y la categoría elegidas. Bórralas para ver todos o prueba con otras palabras."
            action={
              <button type="button" onClick={clear} className={buttonClass()}>
                Ver todos los favoritos
              </button>
            }
          />
        </section>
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
          {ungrouped.length > 0 && (
            <section>
              <SectionTitle title="Otros" count={ungrouped.length} />
              {show(ungrouped)}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
