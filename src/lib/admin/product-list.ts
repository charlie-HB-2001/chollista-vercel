import "server-only";
import { allRows } from "../all-rows";
import type { Db } from "./access";
import { gaps, missing, type Gap } from "./completeness";
import { linkStatus, productStatus } from "./labels";
import { inPeriod, isPeriod, periods } from "./period";
import { categoryOptions, matches, readIds, readParams, rows } from "./queries";

const options = (labels: Record<string, { label: string }>) => Object.entries(labels).map(([value, { label }]) => ({ value, label }));

/** Productos con los filtros de la dirección. Lo comparten el listado y la edición de varios a la vez. */
export async function filteredProducts(db: Db, searchParams: Parameters<typeof readParams>[0]) {
  const { pagina, ...filters } = await readParams(searchParams, "q", "estado", "enlace", "categoria", "falta", "alta", "pagina");
  /** Unos productos concretos: los recién publicados en «Preparar enlaces» o los más pulsados de «Completar fichas». */
  const only = readIds((await searchParams).productos);
  const { q, estado, enlace, categoria, falta, alta } = filters;
  const now = Date.now();
  const [categories, products] = await Promise.all([
    categoryOptions(db),
    allRows((from, to) =>
      db
        .from("products")
        .select("id, name, brand, asin, description, status, link_status, category_id, keywords, created_at, updated_at, favorites(status), deals(status)")
        .order("name")
        .order("id")
        .range(from, to),
    ),
  ]);
  const all = rows(products);
  return {
    /** Marcas de todo el catálogo, sin filtrar. */
    brands: [...new Set(all.map((p) => p.brand))],
    categories,
    filters,
    only,
    pagina,
    found: all.filter(
      (p) => (only.length === 0 || only.includes(p.id)) && (!estado || p.status === estado) && (!enlace || p.link_status === enlace) && (!categoria || p.category_id === categoria) && (!falta || missing(p).includes(falta as Gap)) && (!isPeriod(alta) || inPeriod(p.created_at, alta, now)) && matches(q, p.name, p.brand, p.asin, ...p.keywords),
    ),
    selects: [
      { name: "estado", label: "Estado", value: estado, options: options(productStatus) },
      { name: "enlace", label: "Enlace", value: enlace, options: options(linkStatus) },
      { name: "categoria", label: "Categoría", value: categoria, options: categories },
      { name: "falta", label: "Ficha", value: falta, options: gaps },
      { name: "alta", label: "Alta", value: alta, options: periods },
    ],
  };
}
