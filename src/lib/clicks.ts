import { categoryGroups } from "@/data/category-groups";
import { guideBySlug } from "@/data/guides";
import { REYES_PATH, REYES_TITLE } from "@/data/reyes";

const fixed: Record<string, string> = { "/": "Inicio", "/chollos": "Chollos", "/favoritos": "Favoritos", "/guardados": "Guardados", "/lista": "Listas compartidas", "/producto": "Ficha del propio producto", "/producto/otros": "Ficha de otro producto", [REYES_PATH]: REYES_TITLE };

/** Página que se anota. Solo las de la web: nada de lo que alguien pueda haber escrito en la dirección. */
export function clickPage(pathname: string, slug: string): string | null {
  // En una ficha, el producto pulsado puede ser el suyo o uno de los parecidos de debajo. No se anota en cuál estaba.
  if (pathname.startsWith("/producto/")) return pathname === `/producto/${slug}` ? "/producto" : "/producto/otros";
  return pageLabel(pathname) === null ? null : pathname;
}

export function pageLabel(page: string): string | null {
  if (Object.hasOwn(fixed, page)) return fixed[page];
  const [, section, id, ...rest] = page.split("/");
  if (!id || rest.length) return null;
  if (section === "categoria") return categoryGroups.find((g) => g.id === id)?.name ?? null;
  if (section === "guias") return guideBySlug(id)?.title ?? null;
  return null;
}

export interface ClickRow {
  page: string;
  clicks: number;
  product_id: string;
}

/** Suma por una columna, de más a menos. */
export function totals<T extends ClickRow>(rows: T[], key: (row: T) => string): { key: string; clicks: number }[] {
  const sums = new Map<string, number>();
  for (const row of rows) sums.set(key(row), (sums.get(key(row)) ?? 0) + row.clicks);
  return [...sums].map(([k, clicks]) => ({ key: k, clicks })).sort((a, b) => b.clicks - a.clicks);
}
