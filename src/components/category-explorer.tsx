"use client";

import { useMemo, useState } from "react";
import type { CategoryGroup } from "@/data/category-groups";
import { countByGroup } from "@/lib/category-counts";
import type { ViewMode } from "@/lib/deal-filters";
import { availableFavoriteSorts, defaultFavoriteFilters, favoriteFiltersToParams, filterFavorites, type FavoriteFilterState } from "@/lib/favorite-filters";
import { dealListing, favoriteListing } from "@/lib/listing";
import { createSearch } from "@/lib/search";
import { ApproximateNote } from "./approximate-note";
import { buttonClass } from "./button";
import type { ExplorerDeal } from "./deals-explorer";
import { favoritesCodec, type ExplorerFavorite } from "./favorites-explorer";
import { filterMenu, FilterPanel } from "./filter-panel";
import { LimitedGrid } from "./limited-grid";
import { SectionTitle } from "./page-header";
import { ProductGrid } from "./product-grid";
import { EmptyState } from "./states";
import { Suggestions } from "./suggestions";
import { UnverifiedNote } from "./unverified-note";
import { currentQuery, useUrlFilters } from "./use-url-filters";

/** Chollos y favoritos de una categoría. El orden y la vista son los de Favoritos; los chollos van siempre primero, por fecha. */
export function CategoryExplorer({ group, deals, items, urlQuery = "" }: { group: CategoryGroup; deals: ExplorerDeal[]; items: ExplorerFavorite[]; urlQuery?: string }) {
  const { filters: requested, update } = useUrlFilters(urlQuery, favoritesCodec);
  const [view, setView] = useState<ViewMode>("grid");
  const sorts = useMemo(() => availableFavoriteSorts(items), [items]);
  const filters = useMemo<FavoriteFilterState>(
    () => ({ ...defaultFavoriteFilters, query: requested.query, sort: sorts.some((o) => o.value === requested.sort) ? requested.sort : defaultFavoriteFilters.sort }),
    [requested, sorts],
  );
  const search = useMemo(() => createSearch(filters.query, [...items, ...deals].map((i) => i.searchText)), [items, deals, filters.query]);
  const favs = useMemo(() => filterFavorites(items, filters, search), [items, filters, search]);
  const offers = useMemo(() => deals.filter((d) => search.matches(d.searchText)), [deals, search]);

  // El mismo recuento que el menú: un producto que esté en las dos secciones cuenta una vez.
  const total = countByGroup([...favs, ...offers])[group.id] ?? 0;
  const clear = () => update(defaultFavoriteFilters);
  const isFiltered = filters.query.trim() !== "" || filters.sort !== defaultFavoriteFilters.sort;

  return (
    <div>
      <FilterPanel
        view={view}
        onView={setView}
        resultText={`${total} ${total === 1 ? "producto" : "productos"}`}
        onClear={isFiltered ? clear : undefined}
        menus={[filterMenu("Ordenar favoritos por", filters.sort, sorts, (sort) => update({ ...filters, query: currentQuery(), sort }))]}
      />
      {total > 0 && search.approximate && <ApproximateNote query={filters.query} />}
      {total === 0 && (
        <>
          <EmptyState
            title={`No hemos encontrado productos en ${group.name}`}
            text="Prueba con otras palabras o borra la búsqueda para ver toda la categoría."
            action={
              <button type="button" onClick={clear} className={buttonClass()}>
                Borrar búsqueda
              </button>
            }
          />
          {filters.query.trim() && <Suggestions query={filters.query} />}
        </>
      )}
      {offers.length > 0 && (
        <section className="mt-6">
          <SectionTitle title="Chollos" count={offers.length} href={`/chollos?categoria=${group.id}`} linkLabel="Filtrar en Chollos" shortLabel="Filtrar" />
          <UnverifiedNote deals={offers} />
          <ProductGrid items={offers.map(dealListing)} view="list" />
        </section>
      )}
      {favs.length > 0 && (
        <section className="mt-6">
          <SectionTitle title="Favoritos" count={favs.length} href={`/favoritos?categoria=${group.id}`} linkLabel="Filtrar en Favoritos" shortLabel="Filtrar" />
          <LimitedGrid key={favoriteFiltersToParams(filters).toString()} items={favs.map(favoriteListing)} view={view} showCategory={false} />
        </section>
      )}
    </div>
  );
}
