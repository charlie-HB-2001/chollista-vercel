"use client";

import { useMemo, useState } from "react";
import type { CategoryGroup } from "@/data/category-groups";
import { countByGroup } from "@/lib/category-counts";
import { matchesQuery, type ViewMode } from "@/lib/deal-filters";
import { availableFavoriteSorts, defaultFavoriteFilters, filterFavorites, type FavoriteFilterState } from "@/lib/favorite-filters";
import { dealListing, favoriteListing } from "@/lib/listing";
import { buttonClass } from "./button";
import type { ExplorerDeal } from "./deals-explorer";
import { favoritesCodec, type ExplorerFavorite } from "./favorites-explorer";
import { filterMenu, FilterPanel } from "./filter-panel";
import { SectionTitle } from "./page-header";
import { ProductGrid } from "./product-grid";
import { EmptyState } from "./states";
import { UnverifiedNote } from "./unverified-note";
import { currentQuery, useUrlFilters } from "./use-url-filters";

/** Chollos y favoritos de una categoría. El orden y la vista son los de Favoritos; los chollos van siempre primero, por fecha. */
export function CategoryExplorer({ group, deals, items, urlQuery = "" }: { group: CategoryGroup; deals: ExplorerDeal[]; items: ExplorerFavorite[]; urlQuery?: string }) {
  const { filters: requested, update } = useUrlFilters(urlQuery, favoritesCodec);
  const [view, setView] = useState<ViewMode>("grid");
  const sorts = useMemo(() => availableFavoriteSorts(items), [items]);
  const filters = useMemo<FavoriteFilterState>(
    () => ({ query: requested.query, group: "all", sort: sorts.some((o) => o.value === requested.sort) ? requested.sort : defaultFavoriteFilters.sort }),
    [requested, sorts],
  );
  const favs = useMemo(() => filterFavorites(items, filters), [items, filters]);
  const offers = useMemo(() => deals.filter((d) => matchesQuery(d.searchText, filters.query)), [deals, filters]);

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
      {total === 0 && (
        <EmptyState
          title={`No hemos encontrado productos en ${group.name}`}
          text="Prueba con otras palabras o borra la búsqueda para ver toda la categoría."
          action={
            <button type="button" onClick={clear} className={buttonClass()}>
              Borrar búsqueda
            </button>
          }
        />
      )}
      {offers.length > 0 && (
        <section className="mt-6">
          <SectionTitle title="Chollos" count={offers.length} href={`/chollos?categoria=${group.id}`} linkLabel="Filtrar en Chollos" />
          <UnverifiedNote deals={offers} />
          <ProductGrid items={offers.map(dealListing)} view="list" />
        </section>
      )}
      {favs.length > 0 && (
        <section className="mt-6">
          <SectionTitle title="Favoritos" count={favs.length} href={`/favoritos?categoria=${group.id}`} linkLabel="Filtrar en Favoritos" />
          <ProductGrid items={favs.map(favoriteListing)} view={view} showCategory={false} />
        </section>
      )}
    </div>
  );
}
