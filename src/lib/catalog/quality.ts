/** Informe de calidad: qué se sabe de cada producto y qué falta por comprobar. */
import { categoryById } from "@/data/categories";
import type { DealPublication, FavoritePublication, PriceRecord, Product } from "../types";
import { amazonProductUrl } from "../amazon";
import { mdCell } from "./import";
import { validateCatalog } from "./validators";

export interface QualityInput {
  products: Product[];
  prices: PriceRecord[];
  deals: DealPublication[];
  favorites: Pick<FavoritePublication, "productId" | "status">[];
  now: Date;
}

const LINK = { verified: "Comprobado", resolved: "Falta comprobar el título", pending_review: "Pendiente de identificar" };

/** Avisos de una ficha correcta en formato, pero incompleta o sin contrastar. */
export function productWarnings(p: Product): string[] {
  const out: string[] = [];
  if (p.linkStatus !== "verified") out.push(LINK[p.linkStatus]);
  if (!p.brand) out.push("Sin marca");
  if (!p.image) out.push("Sin imagen");
  if (!p.subcategory) out.push("Sin subcategoría");
  return out;
}

export function qualityReport({ products, prices, deals, favorites, now }: QualityInput): string {
  const errors = validateCatalog(products, prices, deals, now.getTime());
  const n = (test: (p: Product) => boolean) => products.filter(test).length;
  const total = products.length;
  const published = new Set([
    ...favorites.filter((f) => f.status === "published").map((f) => f.productId),
    ...deals.filter((d) => d.status === "published").map((d) => d.productId),
  ]);
  const noBrand = products.filter((p) => !p.brand);
  const row = (label: string, value: number, of = total) => `| ${label} | ${value} de ${of} |`;
  return [
    "# Calidad de los datos",
    "",
    `Generado con \`npm run catalog:report\` el ${now.toISOString().slice(0, 10)}. No lo edites a mano.`,
    "",
    "## Resumen",
    "",
    "| Comprobación | Productos |",
    "|---|---|",
    row("Ficha con formato correcto", total - new Set(errors.map((e) => e.split(":")[0]).filter((id) => products.some((p) => p.id === id))).size),
    row("Con ASIN", n((p) => p.asin !== null)),
    row("Título comprobado en Amazon", n((p) => p.linkStatus === "verified")),
    row("ASIN obtenido del enlace original, falta comprobar el título", n((p) => p.linkStatus === "resolved")),
    row("Con marca", total - noBrand.length),
    row("Con imagen autorizada", n((p) => p.image !== null)),
    row("Con subcategoría (opcional)", n((p) => p.subcategory !== null)),
    row("Publicados en Favoritos o Chollos", n((p) => published.has(p.id))),
    row("Precios verificados en el historial", prices.filter((r) => r.verifiedAt).length, prices.length),
    "",
    "## Errores",
    "",
    ...(errors.length ? errors.map((e) => `- ${e}`) : ["Ninguno: sin duplicados, formatos incorrectos ni referencias rotas."]),
    "",
    "## Qué revisar primero",
    "",
    "Un formato correcto no demuestra que el ASIN lleve al producto que dice la ficha. Las descripciones tampoco se han contrastado con la ficha de Amazon.",
    "",
    ...(noBrand.length ? ["Productos sin marca. La API de Amazon no podrá confirmarlos de forma automática, así que hay que abrir su ficha:", "", ...noBrand.map((p) => `- [${p.name}](${amazonProductUrl(p.asin, null)})`), ""] : []),
    "## Precios",
    "",
    "| Producto | Precio | Anterior según la fuente | Visto el | Fuente | Verificado |",
    "|---|---|---|---|---|---|",
    ...prices.map((r) => `| ${mdCell(products.find((p) => p.id === r.productId)?.name ?? r.productId)} | ${r.price.toFixed(2)} € | ${r.previousPrice === null ? "—" : `${r.previousPrice.toFixed(2)} €`} | ${r.observedAt.slice(0, 10)} | ${mdCell(r.reference)} | ${r.verifiedAt ? "Sí" : "No"} |`),
    "",
    "## Productos",
    "",
    "| Producto | Marca | Categoría | ASIN | Avisos |",
    "|---|---|---|---|---|",
    ...products.map((p) => `| ${mdCell(p.name)} | ${mdCell(p.brand ?? "—")} | ${categoryById[p.categoryId]?.name ?? p.categoryId} | ${p.asin ? `[${p.asin}](${amazonProductUrl(p.asin, null)})` : "—"} | ${productWarnings(p).join(", ") || "—"} |`),
    "",
  ].join("\n");
}
