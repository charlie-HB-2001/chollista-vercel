"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { categoryGroups, UNGROUPED, type GroupChoice } from "@/data/category-groups";
import { countByGroup } from "@/lib/category-counts";
import type { ViewMode } from "@/lib/deal-filters";
import {
  availableFavoriteSorts,
  defaultFavoriteFilters,
  favoriteFiltersFromParams,
  favoriteFiltersToParams,
  favoriteSources,
  filterFavorites,
  type FavoriteFilterState,
  type FilterableFavorite,
} from "@/lib/favorite-filters";
import { favoriteListing, type FavoriteWithOffer } from "@/lib/listing";
import { createSearch } from "@/lib/search";
import { ApproximateNote } from "./approximate-note";
import { buttonClass } from "./button";
import { GroupIcon, groupTone } from "./category-icon";
import { filterMenu, FilterPanel } from "./filter-panel";
import { LimitedGrid } from "./limited-grid";
import { SectionTitle } from "./page-header";
import { ProductGrid } from "./product-grid";
import { EmptyState } from "./states";
import { Suggestions } from "./suggestions";
import { currentQuery, useUrlFilters } from "./use-url-filters";

/** Productos de cada categoría en la vista sin filtros. */
const PREVIEW = 12;

export type ExplorerFavorite = FavoriteWithOffer & Pick<FilterableFavorite, "groupId" | "searchText">;

export const favoritesCodec = { fromParams: favoriteFiltersFromParams, toParams: favoriteFiltersToParams };

export function FavoritesExplorer({ items, urlQuery = "" }: { items: ExplorerFavorite[]; urlQuery?: string }) {
  const { filters: requested, update } = useUrlFilters(urlQuery, favoritesCodec);
  const [view, setView] = useState<ViewMode>("grid");
  const ref = useRef<HTMLDivElement>(null);

  const sorts = useMemo(() => availableFavoriteSorts(items), [items]);
  const sources = useMemo(() => favoriteSources(items), [items]);
  // Un enlace antiguo puede pedir un orden o un origen que ahora no tiene datos detrás.
  const filters = useMemo<FavoriteFilterState>(
    () => ({
      ...requested,
      sort: sorts.some((o) => o.value === requested.sort) ? requested.sort : defaultFavoriteFilters.sort,
      source: sources.length ? requested.source : defaultFavoriteFilters.source,
    }),
    [requested, sorts, sources],
  );
  const search = useMemo(() => createSearch(filters.query, items.map((i) => i.searchText)), [items, filters.query]);
  const results = useMemo(() => filterFavorites(items, filters, search), [items, filters, search]);
  // Cada categoría indica cuántos productos quedarían con la búsqueda actual.
  const counts = useMemo(() => countByGroup(filterFavorites(items, { ...filters, group: "all" }, search)), [items, filters, search]);
  const totals = useMemo(() => countByGroup(items), [items]);

  const set = <K extends keyof FavoriteFilterState>(key: K, value: FavoriteFilterState[K]) => update({ ...filters, query: currentQuery(), [key]: value });
  const showGroup = (id: GroupChoice) => {
    set("group", id);
    // El botón pulsado desaparece: sin esto, quien usa el teclado volvería al principio de la página.
    ref.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  };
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

  const preview = (list: ExplorerFavorite[], id: GroupChoice, name: string) => (
    <>
      <ProductGrid items={list.slice(0, PREVIEW).map(favoriteListing)} view={view} showCategory={false} />
      {list.length > PREVIEW && (
        <button type="button" onClick={() => showGroup(id)} className={buttonClass({ variant: "outline", className: "mx-auto mt-5 flex" })}>
          Ver los {list.length} de {name}
        </button>
      )}
    </>
  );
  const ungrouped = results.filter((r) => r.groupId === null);

  return (
    <div ref={ref} tabIndex={-1} className="outline-none">
      <FilterPanel
        groups={{ value: filters.group, onChange: (v) => set("group", v), counts, totals }}
        view={view}
        onView={setView}
        resultText={`${results.length} ${results.length === 1 ? "producto" : "productos"}`}
        onClear={isFiltered ? clear : undefined}
        menus={[
          ...(sources.length ? [filterMenu("Origen", filters.source, sources, (v) => set("source", v))] : []),
          filterMenu("Ordenar por", filters.sort, sorts, (v) => set("sort", v)),
        ]}
      />

      {/* Sin filtros: catálogo agrupado por categoría. Con filtros u otro orden: resultados seguidos. */}
      {results.length === 0 ? (
        <section className="mt-5">
          <h2 className="sr-only">Resultados</h2>
          <EmptyState
            title="No hemos encontrado productos"
            text="Ningún favorito coincide con la búsqueda y los filtros elegidos. Bórralos para ver todos o prueba con otras palabras."
            action={
              <button type="button" onClick={clear} className={buttonClass()}>
                Ver todos los favoritos
              </button>
            }
          />
          {filters.query.trim() && <Suggestions query={filters.query} />}
        </section>
      ) : isFiltered ? (
        <section className="mt-5">
          <h2 className="sr-only">Resultados</h2>
          {search.approximate && <ApproximateNote query={filters.query} />}
          <LimitedGrid key={favoriteFiltersToParams(filters).toString()} items={results.map(favoriteListing)} view={view} showCategory />
        </section>
      ) : (
        <div className="mt-7 space-y-12">
          {categoryGroups.map((g) => {
            const list = results.filter((r) => r.groupId === g.id);
            return list.length ? (
              <section key={g.id} id={g.id}>
                <SectionTitle title={g.name} count={list.length} icon={<GroupIcon id={g.id} size={20} className={groupTone[g.id].text} />} />
                {preview(list, g.id, g.name)}
              </section>
            ) : null;
          })}
          {ungrouped.length > 0 && (
            <section>
              <SectionTitle title="Otros" count={ungrouped.length} />
              {preview(ungrouped, UNGROUPED, "Otros")}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
