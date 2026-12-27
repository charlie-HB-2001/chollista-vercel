/**
 * Validadores del catálogo. Son funciones puras: las usan la importación,
 * el informe de calidad y las pruebas.
 */
import { categories } from "@/data/categories";
import { isValidAsin } from "../amazon";
import { normalize } from "../format";
import type { CategoryId, DealPublication, PriceRecord, Product } from "../types";

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };
const ok = <T>(value: T): Result<T> => ({ ok: true, value });
const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });

export const LIMITS = { name: 200, brand: 80, description: 600, subcategory: 80, reference: 200 };

/** El ASIN no se corrige: si no llega tal como lo muestra Amazon, se rechaza. */
export function validateAsin(raw: string): Result<string> {
  const asin = raw.trim();
  return isValidAsin(asin) ? ok(asin) : fail(`ASIN no válido: «${asin}». Deben ser 10 letras mayúsculas o números`);
}

export interface AmazonUrl {
  asin: string;
  /** https://www.amazon.es/dp/ASIN */
  canonicalUrl: string;
  /** La URL recibida, sin parámetros ni códigos de seguimiento. */
  sourceUrl: string;
  /** true si la URL traía un código de afiliado, que se ha descartado. */
  hadAffiliateTag: boolean;
}

const HOSTS = new Set(["amazon.es", "www.amazon.es"]);
export const SHORTENERS = new Set(["amzn.to", "amzn.eu", "a.co", "link.amazon", "amzlinks.in", "amzlink.to", "r.amzlink.to", "bit.ly"]);
/**
 * Formas de la dirección de una ficha. El idioma («/-/es/») y «dp/product/» se admiten y se descartan.
 * Adaptado de telegram-bot-amazon, de Luca Zorzi (MIT): ver docs/LICENCIAS.md.
 */
export const ASIN_PATH = /^(?:\/-\/[a-z]{2})?(\/(?:[^/]+\/)?dp\/|\/gp\/product\/|\/gp\/aw\/d\/)(?:product\/)?([A-Z0-9]{10})(?=\/|$)/;

/** Acepta solo fichas de producto de amazon.es. No sigue redirecciones. */
export function parseAmazonUrl(raw: string): Result<AmazonUrl> {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return fail(`URL no válida: «${raw.trim()}»`);
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return fail("La URL debe empezar por https://");
  if (SHORTENERS.has(url.hostname)) return fail("Es un enlace acortado y no permite saber a qué producto lleva. Usa la URL completa de amazon.es");
  if (!HOSTS.has(url.hostname) || url.port || url.username || url.password) return fail(`El dominio «${url.host}» no es Amazon España`);
  const match = ASIN_PATH.exec(url.pathname);
  if (!match) return fail("La URL no es la ficha de un producto de Amazon (falta /dp/ASIN)");
  const [, prefix, asin] = match;
  return ok({
    asin,
    canonicalUrl: `https://www.amazon.es/dp/${asin}`,
    sourceUrl: `https://www.amazon.es${prefix}${asin}`,
    hadAffiliateTag: url.searchParams.has("tag") || url.searchParams.has("ascsubtag"),
  });
}

const categoryIds = new Set<string>(categories.map((c) => c.id));

/** Acepta el identificador («limpieza-hogar») o el nombre («Limpieza y hogar»). */
export function parseCategory(raw: string): Result<CategoryId> {
  const text = normalize(raw.trim());
  const found = categories.find((c) => c.id === text || normalize(c.name) === text);
  return found ? ok(found.id) : fail(`La categoría «${raw.trim()}» no existe. Valores: ${categories.map((c) => c.id).join(", ")}`);
}

/** Admite 24,95 · 24.95 · 1.299,00 (con o sin €). Rechaza lo ambiguo, como 1.299. */
export function parsePrice(raw: string): Result<number> {
  const text = raw.replace(/€/g, "").trim();
  let value: number;
  if (/^\d+([.,]\d{1,2})?$/.test(text)) value = Number(text.replace(",", "."));
  else if (/^\d{1,3}(\.\d{3})+,\d{1,2}$/.test(text)) value = Number(text.replaceAll(".", "").replace(",", "."));
  else return fail(`Precio no válido o ambiguo: «${raw.trim()}». Usa el formato 1299,00`);
  return value > 0 ? ok(value) : fail("El precio debe ser mayor que cero");
}

const ISO = /^(\d{4})-(\d{2})-(\d{2})(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2}))?$/;

/** Fecha ISO real: rechaza días inexistentes como 2026-02-30. */
export function isIsoDate(text: string, { withTime = false } = {}): boolean {
  const m = ISO.exec(text);
  if (!m || (withTime && !m[4]) || Number.isNaN(Date.parse(text))) return false;
  const day = new Date(`${m[1]}-${m[2]}-${m[3]}T00:00:00Z`);
  return !Number.isNaN(day.getTime()) && day.getUTCDate() === Number(m[3]);
}

/** Admite 2026-12-21, 2026-12-21T10:30:00+01:00 y 21/12/2026. */
export function parseDate(raw: string): Result<string> {
  const text = raw.trim();
  const es = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text);
  const iso = es ? `${es[3]}-${es[2].padStart(2, "0")}-${es[1].padStart(2, "0")}` : text;
  return isIsoDate(iso) ? ok(iso) : fail(`Fecha no válida: «${text}». Usa 21/12/2026 o 2026-12-21`);
}

/** Un texto público no puede llevar enlaces ni etiquetas de afiliado. */
export function hasLink(text: string): boolean {
  return /https?:\/\/|www\.|amzn\.|amzlink|[?&]tag=/i.test(text);
}

const PRODUCT_STATUSES = new Set(["active", "archived", "unavailable", "pending_review", "rejected"]);
const LINK_STATUSES = new Set(["verified", "resolved", "pending_review"]);
const DEAL_STATUSES = new Set(["pending", "pending_review", "published", "expired", "unavailable", "rejected"]);
const SOURCE_TYPES = new Set(["favorites_list", "deals_document", "import"]);
const filled = (s: unknown): s is string => typeof s === "string" && s.trim() !== "";

/** Errores de una ficha; lista vacía si es correcta. */
export function validateProduct(p: Product): string[] {
  const errors: string[] = [];
  const text = (label: string, value: unknown, max: number, required = true) => {
    if (value === null && !required) return;
    if (!filled(value)) errors.push(`falta ${label}`);
    else if (value.length > max) errors.push(`${label} supera ${max} caracteres`);
    else if (hasLink(value)) errors.push(`${label} contiene un enlace`);
  };
  if (!/^p-[a-z0-9-]+$/.test(p.id ?? "")) errors.push("identificador no válido");
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.slug ?? "")) errors.push("slug no válido");
  text("el título", p.name, LIMITS.name);
  text("la descripción", p.description, LIMITS.description);
  text("la marca", p.brand, LIMITS.brand, false);
  text("la subcategoría", p.subcategory, LIMITS.subcategory, false);
  if (!categoryIds.has(p.categoryId)) errors.push("categoría inexistente");
  if (!PRODUCT_STATUSES.has(p.status)) errors.push("estado de producto no válido");
  if (!LINK_STATUSES.has(p.linkStatus)) errors.push("estado de enlace no válido");
  if (p.asin !== null && !isValidAsin(p.asin)) errors.push("ASIN no válido");
  if (p.asin === null && p.linkStatus !== "pending_review") errors.push("sin ASIN, el enlace debe estar pendiente de revisión");
  if (p.linkStatus !== "pending_review" && !p.verification) errors.push("el enlace consta como identificado, pero falta la verificación");
  if (p.linkStatus === "verified" && p.verification?.method !== "manual") errors.push("un enlace verificado necesita una comprobación manual");
  if (p.verification && (!isIsoDate(p.verification.checkedAt) || !filled(p.verification.reference))) errors.push("verificación incompleta");
  if (!Array.isArray(p.keywords) || !p.keywords.every(filled)) errors.push("palabras clave no válidas");
  if (!p.source || !SOURCE_TYPES.has(p.source.type)) errors.push("falta la fuente");
  else text("la fuente", p.source.reference, LIMITS.reference);
  if (p.source?.url) {
    const url = parseAmazonUrl(p.source.url);
    if (!url.ok || url.value.sourceUrl !== p.source.url) errors.push("la URL de origen no es una ficha limpia de amazon.es");
    else if (url.value.asin !== p.asin) errors.push("la URL de origen y el ASIN no coinciden");
  }
  if (p.image) {
    if (!filled(p.image.alt) || !p.image.src?.startsWith("https://")) errors.push("imagen incompleta");
    // Amazon solo permite conservar 24 horas las imágenes de su API.
    if (!["sitestripe", "own", "brand"].includes(p.image.source)) errors.push("procedencia de imagen no permitida en los datos guardados");
  }
  if (!isIsoDate(p.createdAt, { withTime: true }) || !isIsoDate(p.updatedAt, { withTime: true })) errors.push("fechas de creación o actualización no válidas");
  else if (Date.parse(p.updatedAt) < Date.parse(p.createdAt)) errors.push("la actualización es anterior a la creación");
  return errors;
}

export function validatePrice(r: PriceRecord, now: number): string[] {
  const errors: string[] = [];
  const cents = (n: unknown) => typeof n === "number" && Number.isFinite(n) && n > 0 && Math.abs(n * 100 - Math.round(n * 100)) < 1e-6;
  if (!cents(r.price)) errors.push("precio no válido");
  if (r.previousPrice !== null && !(cents(r.previousPrice) && r.previousPrice > r.price)) errors.push("el precio anterior debe ser mayor que el actual");
  if (r.currency !== "EUR") errors.push("la moneda debe ser EUR");
  if (r.source !== "source_document" && r.source !== "manual_verified") errors.push("fuente de precio no permitida en el historial");
  if (!filled(r.reference) || r.reference.length > LIMITS.reference || hasLink(r.reference)) errors.push("la referencia de la fuente falta, es demasiado larga o contiene un enlace");
  if (!isIsoDate(r.observedAt)) errors.push("fecha de comprobación no válida");
  // Una fecha sin hora es del calendario español, que va hasta dos horas por delante de UTC.
  else if (Date.parse(r.observedAt) > now + (r.observedAt.includes("T") ? 0 : 2 * 60 * 60 * 1000)) errors.push("la fecha de comprobación está en el futuro");
  if (r.source === "manual_verified" ? !r.verifiedAt || !isIsoDate(r.verifiedAt, { withTime: true }) : r.verifiedAt !== null) errors.push("la verificación no concuerda con la fuente");
  return errors;
}

const duplicated = (values: (string | null)[]) => [...new Set(values.filter((v, i) => v !== null && values.indexOf(v) !== i))];

/** Comprueba el catálogo completo: fichas, precios, duplicados y referencias. */
export function validateCatalog(products: Product[], prices: PriceRecord[], deals: DealPublication[], now: number): string[] {
  const errors = products.flatMap((p) => validateProduct(p).map((e) => `${p.id}: ${e}`));
  errors.push(...prices.flatMap((r) => validatePrice(r, now).map((e) => `${r.id}: ${e}`)));
  for (const [label, values] of [
    ["identificador", products.map((p) => p.id)],
    ["slug", products.map((p) => p.slug)],
    ["ASIN", products.map((p) => p.asin)],
    ["identificador de precio", prices.map((r) => r.id)],
    ["identificador de chollo", deals.map((d) => d.id)],
  ] as const) errors.push(...duplicated([...values]).map((v) => `${label} duplicado: ${v}`));

  const productIds = new Set(products.map((p) => p.id));
  const dealById = new Map(deals.map((d) => [d.id, d]));
  for (const r of prices) {
    if (!productIds.has(r.productId)) errors.push(`${r.id}: el producto no existe`);
    if (r.dealId !== null && dealById.get(r.dealId)?.productId !== r.productId) errors.push(`${r.id}: no concuerda con su chollo`);
  }
  for (const d of deals) {
    if (!productIds.has(d.productId)) errors.push(`${d.id}: el producto no existe`);
    if (!DEAL_STATUSES.has(d.status)) errors.push(`${d.id}: estado no válido`);
    if (d.validUntil !== null && !isIsoDate(d.validUntil, { withTime: true })) errors.push(`${d.id}: la caducidad necesita fecha, hora y zona horaria`);
  }
  return errors;
}
