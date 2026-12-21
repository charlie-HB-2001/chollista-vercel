"use client";

import { useMemo, useState } from "react";
import type { GroupId } from "@/data/category-groups";
import {
  defaultFilters,
  discountOptions,
  filterDeals,
  priceOptions,
  sortOptions,
  type DealFilterState,
  type FilterableDeal,
  type ViewMode,
} from "@/lib/deal-filters";
import { dealListing } from "@/lib/listing";
import type { DealEntry } from "@/lib/repository";
import { buttonClass } from "./button";
import { FilterPanel, SelectMenu } from "./filter-panel";
import { ProductGrid } from "./product-grid";
import { EmptyState } from "./states";

export type ExplorerDeal = DealEntry & FilterableDeal;

export function DealsExplorer({ deals, initial }: { deals: ExplorerDeal[]; initial?: Partial<DealFilterState> }) {
  const [filters, setFilters] = useState<DealFilterState>({ ...defaultFilters, ...initial });
  const [view, setView] = useState<ViewMode>("grid");
  const results = useMemo(() => filterDeals(deals, filters), [deals, filters]);

  const set = <K extends keyof DealFilterState>(key: K, value: DealFilterState[K]) => setFilters((f) => ({ ...f, [key]: value }));
  const isFiltered = JSON.stringify(filters) !== JSON.stringify(defaultFilters);
  const counts = useMemo(() => {
    const c: Partial<Record<GroupId, number>> = {};
    for (const d of deals) if (d.groupId) c[d.groupId] = (c[d.groupId] ?? 0) + 1;
    return c;
  }, [deals]);

  // Sin precios que mostrar no tienen sentido los filtros de precio y descuento.
  const hasPrices = deals.some((d) => d.price !== null);

  const clear = () => setFilters(defaultFilters);

  return (
    <div>
      <FilterPanel
        query={filters.query}
        onQuery={(v) => set("query", v)}
        searchLabel="¿Qué producto estás buscando?"
        placeholder="Buscar productos, marcas y ofertas…"
        group={filters.group}
        onGroup={(v) => set("group", v)}
        counts={counts}
        view={view}
        onView={setView}
        resultText={`${results.length} ${results.length === 1 ? "chollo" : "chollos"}`}
        onClear={isFiltered ? clear : undefined}
      >
        {hasPrices && (
          <>
            <SelectMenu label="Ordenar" value={filters.sort} onChange={(v) => set("sort", v)} options={sortOptions} />
            <SelectMenu label="Precio" value={filters.price} onChange={(v) => set("price", v)} options={priceOptions} />
            <SelectMenu label="Descuento" value={filters.discount} onChange={(v) => set("discount", v)} options={discountOptions} />
          </>
        )}
      </FilterPanel>

      {/* El encabezado mantiene el orden de títulos (h1, h2, h3) para lectores de pantalla. */}
      <section className="mt-5">
        <h2 className="sr-only">Resultados</h2>
        {results.length === 0 ? (
          <EmptyState
            title="No hemos encontrado productos"
            text={hasPrices ? "Prueba con otras palabras, cambia de categoría o amplía el rango de precio y descuento." : "Prueba con otras palabras o cambia de categoría."}
            action={
              <button type="button" onClick={clear} className={buttonClass()}>
                Ver todos los chollos
              </button>
            }
          />
        ) : (
          <ProductGrid items={results.map(dealListing)} view={view} />
        )}
      </section>
    </div>
  );
}
