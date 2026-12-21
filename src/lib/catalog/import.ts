/**
 * Importación de productos. planImport() no escribe nada: devuelve cómo quedaría
 * el catálogo y un informe por fila. Formato en docs/IMPORTACION.md.
 */
import { normalize } from "../format";
import type { PriceRecord, Product } from "../types";
import { parseCsv } from "./csv";
import { parseAmazonUrl, parseCategory, parseDate, parsePrice, validateAsin, validatePrice, validateProduct } from "./validators";

export const COLUMNS = [
  "titulo", "marca", "descripcion", "categoria", "subcategoria", "asin", "url",
  "palabras_clave", "precio", "precio_anterior", "moneda", "fecha_precio", "fuente",
] as const;
type Column = (typeof COLUMNS)[number];

export interface ImportRow {
  /** Línea del CSV o posición en el JSON, para localizarla. */
  line: number;
  values: Partial<Record<Column, string>>;
  /** Error de tipo detectado al leer. */
  error?: string;
}

export type RowOutcome = "created" | "updated" | "unchanged" | "pending" | "rejected";

export interface RowReport {
  line: number;
  title: string;
  asin: string | null;
  outcome: RowOutcome;
  messages: string[];
}

export interface ImportPlan {
  products: Product[];
  prices: PriceRecord[];
  rows: RowReport[];
}

function checkColumns(names: string[]) {
  const unknown = names.filter((n) => !(COLUMNS as readonly string[]).includes(n));
  if (unknown.length) throw new Error(`Columnas desconocidas: ${unknown.join(", ")}. Válidas: ${COLUMNS.join(", ")}`);
  if (new Set(names).size !== names.length) throw new Error("Hay columnas repetidas");
}

export function readCsv(text: string): ImportRow[] {
  const [header, ...rows] = parseCsv(text);
  if (!header) throw new Error("El archivo está vacío");
  const names = header.cells.map((c) => normalize(c.trim()).replace(/\s+/g, "_"));
  checkColumns(names);
  return rows.map(({ line, cells }) => ({
    line,
    values: Object.fromEntries(names.map((n, i) => [n, cells[i] ?? ""])),
    ...(cells.length !== names.length && { error: `Tiene ${cells.length} columnas y se esperaban ${names.length}` }),
  }));
}

export function readJson(text: string): ImportRow[] {
  const data: unknown = JSON.parse(text.replace(/^\uFEFF/, ""));
  if (!Array.isArray(data)) throw new Error("El JSON debe ser una lista de productos");
  return data.map((item: unknown, i) => {
    const line = i + 1;
    if (typeof item !== "object" || item === null || Array.isArray(item)) return { line, values: {}, error: "No es un objeto" };
    checkColumns(Object.keys(item));
    const values: Record<string, string> = {};
    const errors: string[] = [];
    for (const [key, value] of Object.entries(item)) {
      if (value === null) continue;
      if (typeof value === "string") values[key] = value;
      else if (typeof value === "number" && (key === "precio" || key === "precio_anterior")) values[key] = String(value);
      else if (key === "palabras_clave" && Array.isArray(value) && value.every((v) => typeof v === "string")) values[key] = value.join("|");
      else errors.push(`Tipo no válido en «${key}»`);
    }
    return { line, values, ...(errors.length && { error: errors.join(". ") }) };
  });
}

const slugify = (s: string) => normalize(s).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80).replace(/-+$/, "");
const nameKey = (p: { brand: string | null; name: string }) => slugify(`${p.brand ?? ""} ${p.name}`);

type Editable = Pick<Product, "name" | "brand" | "description" | "categoryId" | "subcategory" | "keywords">;
const LABELS: Record<keyof Editable, string> = {
  name: "título", brand: "marca", description: "descripción", categoryId: "categoría", subcategory: "subcategoría", keywords: "palabras clave",
};

export interface ImportOptions {
  now: Date;
  /** Permite sustituir datos existentes por los del archivo. Las celdas vacías nunca borran nada. */
  overwrite?: boolean;
}

export function planImport(rows: ImportRow[], current: { products: Product[]; prices: PriceRecord[] }, { now, overwrite = false }: ImportOptions): ImportPlan {
  const products = [...current.products];
  const prices = [...current.prices];
  const stamp = now.toISOString();
  const seen = new Map<string, number>(); // ASIN → línea del archivo

  const process = ({ line, values, error }: ImportRow): RowReport => {
    const cell = (c: Column) => values[c]?.trim() ?? "";
    const report: RowReport = { line, title: cell("titulo"), asin: null, outcome: "rejected", messages: [] };
    const errors: string[] = error ? [error] : [];
    const read = <T>(c: Column, parse: (raw: string) => { ok: true; value: T } | { ok: false; error: string }): T | null => {
      if (!cell(c)) return null;
      const r = parse(cell(c));
      if (r.ok) return r.value;
      errors.push(r.error);
      return null;
    };
    if (errors.length) return { ...report, messages: errors };

    // Identidad: el ASIN de la columna y el de la URL tienen que ser el mismo.
    const asinCell = read("asin", validateAsin);
    const url = read("url", parseAmazonUrl);
    if (asinCell && url && asinCell !== url.asin) errors.push(`El ASIN ${asinCell} no coincide con el de la URL (${url.asin})`);
    const asin = asinCell ?? url?.asin ?? null;
    report.asin = asin;
    if (url?.hadAffiliateTag) report.messages.push("Se ha descartado el código de afiliado que traía la URL");

    const categoryId = read("categoria", parseCategory);
    const price = read("precio", parsePrice);
    const previousPrice = read("precio_anterior", parsePrice);
    const observedAt = read("fecha_precio", parseDate);
    const reference = cell("fuente");
    if (cell("moneda") && cell("moneda").toUpperCase() !== "EUR") errors.push("La moneda debe ser EUR");
    if (!cell("precio") && (cell("precio_anterior") || cell("fecha_precio"))) errors.push("Hay datos de precio, pero falta el precio");
    if (cell("precio") && !cell("fecha_precio")) errors.push("Falta la fecha en que se vio el precio (fecha_precio)");
    if (!reference) errors.push("Falta la fuente");
    if (asin && seen.has(asin)) errors.push(`Repite el producto de la fila ${seen.get(asin)}`);
    if (errors.length) return { ...report, messages: [...report.messages, ...errors] };

    if (!asin) return { ...report, outcome: "pending", messages: ["Falta el ASIN o la URL de amazon.es: no se puede identificar el producto"] };

    const incoming: Editable = {
      name: cell("titulo"),
      brand: cell("marca") || null,
      description: cell("descripcion"),
      categoryId: categoryId ?? ("" as Editable["categoryId"]),
      subcategory: cell("subcategoria") || null,
      keywords: [...new Set(cell("palabras_clave").split("|").map((k) => k.trim()).filter(Boolean))],
    };
    const index = products.findIndex((p) => p.asin === asin);
    const existing = index >= 0 ? products[index] : null;
    const proposed: string[] = [];
    let next: Product;

    if (existing) {
      const changes: Partial<Editable> = {};
      for (const key of Object.keys(LABELS) as (keyof Editable)[]) {
        const value = incoming[key];
        const before = existing[key];
        if (!value?.length || JSON.stringify(value) === JSON.stringify(before)) continue;
        if (!before?.length || overwrite) {
          Object.assign(changes, { [key]: value });
          report.messages.push(`Actualiza ${LABELS[key]}`);
        } else proposed.push(`Cambio sin aplicar en ${LABELS[key]}: «${before}» → «${value}»`);
      }
      next = Object.keys(changes).length ? { ...existing, ...changes, updatedAt: stamp } : existing;
    } else {
      const twin = products.find((p) => nameKey(p) === nameKey(incoming));
      if (twin && incoming.name) {
        return { ...report, outcome: "pending", messages: [...report.messages, `Posible duplicado de ${twin.id}: mismo título y marca, con otro ASIN (${twin.asin ?? "sin ASIN"})`] };
      }
      const base = slugify(incoming.name.toLowerCase().includes((incoming.brand ?? "").toLowerCase()) ? incoming.name : `${incoming.brand} ${incoming.name}`);
      const taken = products.some((p) => p.slug === base || p.id === `p-${base}`);
      const slug = !base || taken ? [base, asin.toLowerCase()].filter(Boolean).join("-") : base;
      next = {
        id: `p-${slug}`, slug, ...incoming, asin,
        // Nadie ha confirmado aún que la ficha sea la correcta: ni enlace ni publicación.
        linkStatus: "pending_review", status: "pending_review", image: null,
        source: { type: "import", reference, url: url?.sourceUrl ?? null },
        verification: null, createdAt: stamp, updatedAt: stamp,
      };
    }

    const problems = next === existing ? [] : validateProduct(next);
    let record: PriceRecord | null = null;
    if (price !== null && observedAt) {
      record = {
        id: `price-${asin.toLowerCase()}-${slugify(observedAt)}-${Math.round(price * 100)}`,
        productId: next.id, dealId: null, currency: "EUR", price, previousPrice,
        source: "source_document", reference, observedAt, verifiedAt: null,
      };
      problems.push(...validatePrice(record, now.getTime()));
      const same = (r: PriceRecord) => r.productId === next.id && r.price === price && Date.parse(r.observedAt) === Date.parse(observedAt);
      if (prices.some(same) || prices.some((r) => r.id === record?.id)) {
        report.messages.push("El precio ya estaba registrado");
        record = null;
      }
    }
    if (problems.length) return { ...report, messages: problems.map((p) => p[0].toUpperCase() + p.slice(1)) };

    // Solo a partir de aquí cambia el resultado: una fila rechazada no deja nada a medias.
    seen.set(asin, line);
    if (record) {
      prices.push(record);
      report.messages.push("Añade un precio al historial, sin publicar");
    }
    const changed = next !== existing;
    if (existing && changed) products[index] = next;
    if (!existing) products.push(next);
    report.messages.push(...proposed);
    if (!existing) report.messages.push("Queda pendiente de revisión: no se muestra en la web");
    // Con cambios sin aplicar, la fila sigue necesitando una decisión.
    const outcome: RowOutcome = !existing ? "created" : proposed.length ? "pending" : changed || record ? "updated" : "unchanged";
    return { ...report, title: next.name, outcome };
  };

  const reports = rows.map(process);
  return { products, prices, rows: reports };
}

const OUTCOMES: [RowOutcome, string][] = [
  ["created", "Nuevos"], ["updated", "Actualizados"], ["unchanged", "Sin cambios"], ["pending", "Pendientes"], ["rejected", "Rechazados"],
];
export const mdCell = (s: string) => s.replace(/\|/g, "\\|").replace(/\s*\n\s*/g, " ");

export function importReport(plan: ImportPlan, meta: { file: string; now: Date; applied: boolean }): string {
  const count = (o: RowOutcome) => plan.rows.filter((r) => r.outcome === o).length;
  return [
    "# Informe de importación",
    "",
    `- Archivo: ${meta.file}`,
    `- Fecha: ${meta.now.toISOString()}`,
    `- Resultado: ${meta.applied ? "aplicado" : "simulación, no se ha guardado nada"}`,
    ...OUTCOMES.map(([o, label]) => `- ${label}: ${count(o)}`),
    "",
    "| Fila | Resultado | Producto | ASIN | Detalle |",
    "|---|---|---|---|---|",
    ...plan.rows.map((r) => `| ${r.line} | ${OUTCOMES.find(([o]) => o === r.outcome)![1]} | ${mdCell(r.title || "—")} | ${r.asin ?? "—"} | ${mdCell(r.messages.join(". ") || "—")} |`),
    "",
  ].join("\n");
}
