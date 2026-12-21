"use client";

import { useMemo, useState } from "react";
import { ArrowDownUp, Euro, Percent } from "lucide-react";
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
import type { DealEntry } from "@/lib/repository";
import { DealCard, DealRow } from "./deal-card";
import { GroupChips, ResultCount } from "./explorer-parts";
import { EmptyState, SearchField, SelectMenu, ViewToggle } from "./ui";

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

  return (
    <div>
      <div className="space-y-4">
        <SearchField value={filters.query} onChange={(v) => set("query", v)} placeholder="Buscar productos, marcas y ofertas…" label="¿Qué producto estás buscando?" />
        <GroupChips value={filters.group} onChange={(v) => set("group", v)} counts={counts} />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
          {hasPrices && (
            <>
              <SelectMenu label="Ordenar" value={filters.sort} onChange={(v) => set("sort", v)} options={sortOptions} icon={<ArrowDownUp size={14} strokeWidth={1.75} />} />
              <SelectMenu label="Precio" value={filters.price} onChange={(v) => set("price", v)} options={priceOptions} icon={<Euro size={14} strokeWidth={1.75} />} />
              <SelectMenu label="Descuento" value={filters.discount} onChange={(v) => set("discount", v)} options={discountOptions} icon={<Percent size={14} strokeWidth={1.75} />} />
            </>
          )}
        </div>
        <div className="flex items-center gap-3">
          {isFiltered && (
            <button type="button" onClick={() => setFilters(defaultFilters)} className="rounded-full px-3 py-1.5 text-sm font-medium text-accent transition-colors hover:bg-accent-soft">
              Limpiar filtros
            </button>
          )}
          <ResultCount n={results.length} singular="chollo" plural="chollos" />
          <ViewToggle value={view} onChange={setView} />
        </div>
      </div>

      <div className="mt-5">
        {results.length === 0 ? (
          <EmptyState
            title="No hemos encontrado productos"
            text={hasPrices ? "Prueba con otras palabras, cambia de categoría o amplía el rango de precio y descuento." : "Prueba con otras palabras o cambia de categoría."}
            action={
              <button type="button" onClick={() => setFilters(defaultFilters)} className="inline-flex h-10 items-center rounded-full bg-accent px-5 text-sm font-medium text-white transition-colors hover:bg-accent-strong">
                Ver todos los chollos
              </button>
            }
          />
        ) : view === "grid" ? (
          <ul key="grid" className="grid animate-fade-up gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {results.map((d) => (
              <li key={d.id}>
                <DealCard deal={d} />
              </li>
            ))}
          </ul>
        ) : (
          <div key="list" className="animate-fade-up overflow-hidden rounded-2xl border border-line bg-panel shadow-xs">
            <div className="hidden grid-cols-[4.5rem_minmax(0,1fr)_8rem_6.5rem_14rem_auto] gap-x-4 border-b border-line px-4 py-2.5 text-[0.75rem] font-medium text-muted md:grid" aria-hidden>
              <span />
              <span>Producto</span>
              <span>Categoría</span>
              <span>Fecha</span>
              <span>{hasPrices && "Precio"}</span>
              <span className="w-[6.6rem]" />
            </div>
            <ul className="divide-y divide-line">
              {results.map((d) => (
                <li key={d.id}>
                  <DealRow deal={d} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
