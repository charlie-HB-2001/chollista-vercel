import "server-only";
import { allRows } from "../all-rows";
import type { Db } from "./access";
import { gaps, missing, type Gap } from "./completeness";
import { linkStatus, productStatus } from "./labels";
import { categoryOptions, matches, readParams, rows } from "./queries";

const options = (labels: Record<string, { label: string }>) => Object.entries(labels).map(([value, { label }]) => ({ value, label }));

/** Productos con los filtros de la dirección. Lo comparten el listado y la edición de varios a la vez. */
export async function filteredProducts(db: Db, searchParams: Parameters<typeof readParams>[0]) {
  const { pagina, ...filters } = await readParams(searchParams, "q", "estado", "enlace", "categoria", "falta", "pagina");
  const { q, estado, enlace, categoria, falta } = filters;
  const [categories, products] = await Promise.all([
    categoryOptions(db),
    allRows((from, to) =>
      db
        .from("products")
        .select("id, name, brand, asin, description, status, link_status, category_id, keywords, updated_at, favorites(status), deals(status)")
        .order("name")
        .order("id")
        .range(from, to),
    ),
  ]);
  return {
    categories,
    filters,
    pagina,
    found: rows(products).filter(
      (p) => (!estado || p.status === estado) && (!enlace || p.link_status === enlace) && (!categoria || p.category_id === categoria) && (!falta || missing(p).includes(falta as Gap)) && matches(q, p.name, p.brand, p.asin, ...p.keywords),
    ),
    selects: [
      { name: "estado", label: "Estado", value: estado, options: options(productStatus) },
      { name: "enlace", label: "Enlace", value: enlace, options: options(linkStatus) },
      { name: "categoria", label: "Categoría", value: categoria, options: categories },
      { name: "falta", label: "Ficha", value: falta, options: gaps },
    ],
  };
}
