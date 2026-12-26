import { categoryGroups } from "@/data/category-groups";
import { guideBySlug } from "@/data/guides";
import { REYES_PATH, REYES_TITLE } from "@/data/reyes";
import { toolBySlug } from "@/data/tools";
import { SLIP_PATH } from "@/lib/secret-santa";

const fixed: Record<string, string> = { "/": "Inicio", "/chollos": "Chollos", "/favoritos": "Favoritos", "/guardados": "Guardados", "/lista": "Listas compartidas", "/producto": "Ficha del propio producto", "/producto/otros": "Ficha de otro producto", [REYES_PATH]: REYES_TITLE, [SLIP_PATH]: "Papelito del amigo invisible" };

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
  if (section === "herramientas") return toolBySlug(id)?.title ?? null;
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

export interface DayClicks {
  day: string;
  clicks: number;
  /** Producto con más pulsaciones ese día. */
  top: string | null;
}

/** Un elemento por día, el último primero, desde el primero que tiene pulsaciones: los días anteriores al recuento no son ceros. */
export function clicksByDay(rows: (ClickRow & { day: string })[], today: string): DayClicks[] {
  const days = new Map<string, typeof rows>();
  for (const row of rows) days.set(row.day, [...(days.get(row.day) ?? []), row]);
  const first = [...days.keys()].sort()[0];
  const result: DayClicks[] = [];
  if (!first) return result;
  for (let day = today; day >= first; day = new Date(Date.parse(day) - 86_400_000).toISOString().slice(0, 10)) {
    const products = totals(days.get(day) ?? [], (r) => r.product_id);
    result.push({ day, clicks: products.reduce((sum, p) => sum + p.clicks, 0), top: products[0]?.key ?? null });
  }
  return result;
}
