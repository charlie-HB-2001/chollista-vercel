"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { countByGroup } from "@/lib/category-counts";
import {
  applicableFilters,
  availableSorts,
  defaultFilters,
  discountOptions,
  filterAvailability,
  filterDeals,
  filtersFromParams,
  filtersToParams,
  priceOptions,
  statusOptions,
  verifiedFields,
  type DealFilterState,
  type FilterableDeal,
  type ViewMode,
} from "@/lib/deal-filters";
import { isExpired } from "@/lib/ending";
import { dealListing, type DealWithFavorite } from "@/lib/listing";
import { createSearch } from "@/lib/search";
import { ApproximateNote } from "./approximate-note";
import { buttonClass } from "./button";
import { filterMenu, FilterPanel } from "./filter-panel";
import { ProductGrid } from "./product-grid";
import { EmptyState } from "./states";
import { Suggestions } from "./suggestions";
import { UnverifiedNote } from "./unverified-note";
import { useNow } from "./use-now";
import { currentQuery, useUrlFilters } from "./use-url-filters";

export type ExplorerDeal = DealWithFavorite & Pick<FilterableDeal, "groupId" | "searchText">;

const PAGE_SIZE = 24;
const codec = { fromParams: filtersFromParams, toParams: filtersToParams };

export function DealsExplorer({ deals, urlQuery = "" }: { deals: ExplorerDeal[]; urlQuery?: string }) {
  const { filters: requested, update } = useUrlFilters(urlQuery, codec);
  // «Mostrar más» vale para los filtros actuales: al cambiarlos se empieza de nuevo.
  const [more, setMore] = useState({ filters: requested, visible: PAGE_SIZE });
  const visible = more.filters === requested ? more.visible : PAGE_SIZE;
  const showMore = () => setMore({ filters: requested, visible: visible + PAGE_SIZE });
  const [view, setView] = useState<ViewMode>("list");
  const now = useNow();

  // La página puede llevar un rato guardada: los que terminan mientras tanto se quitan aquí.
  const items = useMemo(() => deals.filter((d) => now === null || !isExpired(d, now)).map((d) => ({ ...d, ...verifiedFields(d.pricing, now) })), [deals, now]);
  const can = useMemo(() => filterAvailability(items), [items]);
  const filters = useMemo(() => applicableFilters(requested, can), [requested, can]);
  const results = useMemo(() => filterDeals(items, filters), [items, filters]);
  const approximate = useMemo(() => createSearch(filters.query, items.map((i) => i.searchText)).approximate, [items, filters.query]);
  // Cada categoría indica cuántos chollos quedarían con el resto de filtros.
  const counts = useMemo(() => countByGroup(filterDeals(items, { ...filters, group: "all" })), [items, filters]);
  const totals = useMemo(() => countByGroup(items), [items]);

  const set = <K extends keyof DealFilterState>(key: K, value: DealFilterState[K]) => update({ ...filters, query: currentQuery(), [key]: value });
  const clear = () => update(defaultFilters);
  const isFiltered = filtersToParams(filters).size > 0;

  if (items.length === 0) {
    return (
      <EmptyState
        title="Ahora mismo no hay chollos publicados"
        text="Vuelve pronto para ver las próximas ofertas. Mientras tanto, puedes mirar los Favoritos."
        action={
          <Link href="/favoritos" className={buttonClass()}>
            Ver Favoritos
          </Link>
        }
      />
    );
  }

  const sorts = availableSorts(can);
  const shown = results.slice(0, visible);

  return (
    <div>
      <FilterPanel
        groups={{ value: filters.group, onChange: (v) => set("group", v), counts, totals }}
        view={view}
        onView={setView}
        resultText={`${results.length} ${results.length === 1 ? "chollo" : "chollos"}`}
        onClear={isFiltered ? clear : undefined}
        // Precio, descuento y sus órdenes solo aparecen cuando hay datos verificados, y el estado, cuando hay más de uno.
        menus={[
          filterMenu("Ordenar por", filters.sort, sorts, (v) => set("sort", v)),
          ...(can.price ? [filterMenu("Precio", filters.price, priceOptions, (v) => set("price", v))] : []),
          ...(can.discount ? [filterMenu("Descuento", filters.discount, discountOptions, (v) => set("discount", v))] : []),
          ...(can.status ? [filterMenu("Estado de la oferta", filters.status, statusOptions, (v) => set("status", v))] : []),
        ]}
      />

      {/* El encabezado mantiene el orden de títulos (h1, h2, h3) para lectores de pantalla. */}
      <section className="mt-4">
        <h2 className="sr-only">Resultados</h2>
        {results.length === 0 ? (
          <>
            <EmptyState
              title="No hemos encontrado chollos"
              text="Ninguna oferta coincide con la búsqueda y los filtros elegidos. Bórralos para ver todas o prueba con otras palabras."
              action={
                <button type="button" onClick={clear} className={buttonClass()}>
                  Borrar búsqueda y filtros
                </button>
              }
            />
            {filters.query.trim() && <Suggestions query={filters.query} />}
          </>
        ) : (
          <>
            {approximate && <ApproximateNote query={filters.query} />}
            <UnverifiedNote deals={shown} className={view === "grid" ? "mb-4" : ""} />
            <ProductGrid items={shown.map(dealListing)} view={view} />
            {shown.length < results.length && (
              <div className="mt-6 flex flex-col items-center gap-2">
                <p className="tabular text-label text-muted" aria-live="polite">
                  Mostrando {shown.length} de {results.length}
                </p>
                <button type="button" onClick={showMore} className={buttonClass({ variant: "outline" })}>
                  Mostrar más
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
