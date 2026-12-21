"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { GroupId } from "@/data/category-groups";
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
import { dealListing } from "@/lib/listing";
import type { DealEntry } from "@/lib/repository";
import { buttonClass } from "./button";
import { filterMenu, FilterPanel } from "./filter-panel";
import { ProductGrid } from "./product-grid";
import { EmptyState } from "./states";
import { useNow } from "./use-now";

export type ExplorerDeal = DealEntry & Pick<FilterableDeal, "groupId" | "searchText">;

const PAGE_SIZE = 24;
const URL_DELAY_MS = 300;

/**
 * Los filtros se aplican al momento y se copian en la URL (?q=, ?categoria=…),
 * para que se conserven al volver atrás, recargar o compartir el enlace.
 */
function useUrlFilters(urlQuery: string) {
  const [filters, setFilters] = useState<DealFilterState>(() => filtersFromParams(new URLSearchParams(urlQuery)));
  const [visible, setVisible] = useState(PAGE_SIZE);
  /** Parámetros de la URL que ya refleja el estado. */
  const applied = useRef(urlQuery);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Navegación ajena a este componente: buscador superior, menú, atrás o adelante.
  useEffect(() => {
    if (urlQuery === applied.current) return;
    // Next.js avisa con retraso: puede ser una escritura propia ya superada por otra.
    if (new URLSearchParams(window.location.search).toString() === applied.current) return;
    clearTimeout(timer.current);
    applied.current = urlQuery;
    setFilters(filtersFromParams(new URLSearchParams(urlQuery)));
    setVisible(PAGE_SIZE);
  }, [urlQuery]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const update = (next: DealFilterState, delay = 0) => {
    setFilters(next);
    setVisible(PAGE_SIZE);
    clearTimeout(timer.current);
    const write = () => {
      const params = filtersToParams(next, new URLSearchParams(window.location.search)).toString();
      applied.current = params;
      window.history.replaceState(null, "", params ? `?${params}` : window.location.pathname);
    };
    if (delay) timer.current = setTimeout(write, delay);
    else write();
  };

  return { filters, update, visible, showMore: () => setVisible((n) => n + PAGE_SIZE) };
}

export function DealsExplorer({ deals, urlQuery = "" }: { deals: ExplorerDeal[]; urlQuery?: string }) {
  const { filters: requested, update, visible, showMore } = useUrlFilters(urlQuery);
  const [view, setView] = useState<ViewMode>("grid");
  const now = useNow();

  const items = useMemo(() => deals.map((d) => ({ ...d, ...verifiedFields(d.pricing, now) })), [deals, now]);
  const can = useMemo(() => filterAvailability(items), [items]);
  const filters = useMemo(() => applicableFilters(requested, can), [requested, can]);
  const results = useMemo(() => filterDeals(items, filters), [items, filters]);
  // Cada categoría indica cuántos chollos quedarían con el resto de filtros.
  const counts = useMemo(() => {
    const c: Partial<Record<GroupId, number>> = {};
    for (const d of filterDeals(items, { ...filters, group: "all" })) if (d.groupId) c[d.groupId] = (c[d.groupId] ?? 0) + 1;
    return c;
  }, [items, filters]);

  const set = <K extends keyof DealFilterState>(key: K, value: DealFilterState[K]) => update({ ...filters, [key]: value }, key === "query" ? URL_DELAY_MS : 0);
  const clear = () => update(defaultFilters);
  const isFiltered = filtersToParams(filters).size > 0;

  if (deals.length === 0) {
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
        prominent
        query={filters.query}
        onQuery={(v) => set("query", v)}
        searchLabel="Buscar en Chollos"
        placeholder="Buscar productos, marcas o categorías..."
        group={filters.group}
        onGroup={(v) => set("group", v)}
        counts={counts}
        view={view}
        onView={setView}
        resultText={`${results.length} ${results.length === 1 ? "chollo" : "chollos"}`}
        onClear={isFiltered ? clear : undefined}
        // Precio, descuento y sus órdenes solo aparecen cuando hay datos verificados.
        menus={[
          filterMenu("Ordenar por", filters.sort, sorts, (v) => set("sort", v)),
          ...(can.price ? [filterMenu("Precio", filters.price, priceOptions, (v) => set("price", v))] : []),
          ...(can.discount ? [filterMenu("Descuento", filters.discount, discountOptions, (v) => set("discount", v))] : []),
          filterMenu("Estado de la oferta", filters.status, statusOptions, (v) => set("status", v)),
        ]}
      />

      {/* El encabezado mantiene el orden de títulos (h1, h2, h3) para lectores de pantalla. */}
      <section className="mt-5">
        <h2 className="sr-only">Resultados</h2>
        {results.length === 0 ? (
          <EmptyState
            title="No hemos encontrado chollos"
            text="Ninguna oferta coincide con la búsqueda y los filtros elegidos. Bórralos para ver todas o prueba con otras palabras."
            action={
              <button type="button" onClick={clear} className={buttonClass()}>
                Borrar búsqueda y filtros
              </button>
            }
          />
        ) : (
          <>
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
