/**
 * Señales de dropshipping de un producto de Amazon (docs/HERRAMIENTAS.md). Funciones puras.
 *
 * Son indicios, no una prueba. De un enlace solo salen la referencia y, si es largo, el nombre:
 * lo demás lo contesta quien tiene la ficha delante. No se abre Amazon.
 */
import { brandInName } from "./admin/brands";
import { parseNumber } from "./calculators";
import { ASIN_PATH, SHORTENERS } from "./catalog/validators";
import { normalize } from "./format";

/* ---------- Lo que dice el enlace ---------- */

const AMAZON = /^(?:www\.|m\.)?amazon\.(?:es|com|de|fr|it|nl|pl|se|ie|in|ca|co\.uk|co\.jp|com\.be|com\.mx|com\.br|com\.au|com\.tr)$/;
const URL_IN_TEXT = /https?:\/\/\S+|(?<![\w.@-])(?:[\w-]+\.)+[a-z]{2,}\/\S*/i;

export type ReadLink =
  | { ok: true; /** Solo si es una ficha de amazon.es: la referencia puede ser otra cosa en otro país. */ asin: string | null; name: string; short: boolean }
  | { ok: false; problem: "empty" | "not-amazon" | "not-product" };

/** Lee un enlace pegado, solo o con el texto que añade la aplicación de Amazon al compartir. */
export function readProductLink(text: string): ReadLink {
  if (!text.trim()) return { ok: false, problem: "empty" };
  const raw = URL_IN_TEXT.exec(text)?.[0].replace(/[.,;:!?)\]}»"]+$/, "");
  const address = raw && (/^https?:/i.test(raw) ? raw : `https://${raw}`);
  if (!address || !URL.canParse(address)) return { ok: false, problem: "not-amazon" };
  const url = new URL(address);
  const around = text.replace(raw, " ").replace(/\s+/g, " ").trim();
  if (SHORTENERS.has(url.hostname)) return { ok: true, asin: null, name: around, short: true };
  if (!AMAZON.test(url.hostname)) return { ok: false, problem: "not-amazon" };
  const match = ASIN_PATH.exec(url.pathname);
  if (!match) return { ok: false, problem: "not-product" };
  let slug = /^\/([^/]+)\/dp\//.exec(match[1])?.[1] ?? "";
  try {
    slug = decodeURIComponent(slug);
  } catch {
    slug = "";
  }
  return { ok: true, asin: url.hostname.endsWith("amazon.es") ? match[2] : null, name: around || slug.replace(/-+/g, " ").trim(), short: false };
}

/* ---------- Lo que dice el nombre ---------- */

/** Así figura en Amazon lo que se vende sin marca. Solo cuenta al principio: «Cartucho genérico para HP» describe, no es la marca. */
const NO_BRAND = /^(?:(?:marca|producto|articulo)\W+)?(?:generic[oa]?s?|sin marca|marca blanca|unbranded|no[ -]?brand|no[ -]?name|oem|desconocid[oa])\b/;
/** Palabras que buscan salir en más búsquedas y no describen el producto. */
const FILLER = [/\bregalos? (?:originales? )?(?:para|de) /, /\b(?:hombres?|mujer(?:es)?)(?: y| e|,)? (?:hombres?|mujer(?:es)?)\b/, /\bmultifuncion(?:al(?:es)?)?\b/, /\b(?:nuev[oa] 20\d\d|20\d\d nuev[oa]|version 20\d\d)\b/, /\b(?:gadgets?|viral|tiktok)\b/, /\b(?:alta calidad|premium|ultimo modelo)\b/];
const LONG_TITLE = 150;

export const isUnbranded = (name: string): boolean => NO_BRAND.test(normalize(name.trim()));

/** Qué llama la atención en el nombre; vacío si nada. */
export function nameSigns(name: string): string[] {
  const plain = normalize(name);
  const filler = FILLER.filter((f) => f.test(plain)).length;
  return [...(isUnbranded(name) ? ["figura sin marca"] : []), ...(filler >= 2 ? ["lleva palabras de relleno"] : []), ...(name.trim().length > LONG_TITLE ? ["es larguísimo"] : [])];
}

/** Marca que se puede dar por contestada con el nombre; undefined si no se sabe. */
export const brandAnswer = (name: string): Answers["brand"] => (isUnbranded(name) ? "desconocida" : brandInName(name) ? "conocida" : undefined);

const EMPTY_WORDS = new Set(["de", "del", "la", "el", "los", "las", "un", "una", "para", "por", "con", "sin", "en", "y", "o", "a", "al", "generico", "generica", "generic"]);

/** Las palabras del nombre que sirven para buscar el mismo producto en otra tienda. */
export const searchWords = (name: string): string =>
  normalize(name)
    .split(/[^a-z0-9]+/)
    .filter((w) => w && !EMPTY_WORDS.has(w))
    .slice(0, 6)
    .join(" ");

/* ---------- La puntuación ---------- */

export interface Answers {
  seller?: "amazon" | "marca" | "otra";
  shipper?: "amazon" | "vendedor";
  delivery?: "rapido" | "medio" | "lento";
  address?: "europa" | "fuera" | "no-consta";
  brand?: "conocida" | "desconocida";
  reviews?: "normales" | "pocas" | "raras";
  since?: "antiguo" | "reciente";
}

/** Puntos de cada señal: suman 100. El reparto es un criterio propio. */
export const POINTS = {
  shipper: 15,
  delivery: { medio: 10, lento: 25 },
  address: { fuera: 12, "no-consta": 20 },
  price: { "1.5": 6, "2": 12, "3": 20 },
  brand: 8,
  reviews: 5,
  title: 4,
  since: 3,
} as const;

/** Desde cuántos puntos hay algunas señales y muchas. */
export const LEVELS = { some: 30, many: 60 } as const;
/** Tope cuando vende la propia marca: puede enviar desde lejos sin que nadie revenda nada. */
const OFFICIAL_CAP = 20;

export type SignalId = "shipper" | "delivery" | "address" | "price" | "brand" | "reviews" | "title" | "since";
export interface Signal {
  id: SignalId;
  points: number;
  text: string;
}
export type Verdict = "amazon" | "stock" | "brand" | "few" | "some" | "many";
export interface Assessment {
  /** null si aún falta lo imprescindible. */
  verdict: Verdict | null;
  score: number;
  signals: Signal[];
  /** Comprobaciones que cuentan en este caso, y cuántas hay hechas. */
  done: number;
  total: number;
  /** Cuántas veces cuesta lo de Amazon lo que cuesta en la otra tienda. */
  ratio: number | null;
}

const times = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 1 });
export const formatRatio = (ratio: number) => times.format(ratio);

export function priceRatio(here: string, there: string): number | null {
  const [a, b] = [parseNumber(here), parseNumber(there)];
  return a && b ? a / b : null;
}

export function assess(answers: Answers, name = "", ratio: number | null = null): Assessment {
  const { seller, shipper, delivery, address, brand, reviews, since } = answers;
  if (seller === "amazon") return { verdict: "amazon", score: 0, signals: [], done: 1, total: 1, ratio: null };

  const bySeller = shipper !== "amazon";
  const signals: Signal[] = [];
  const add = (id: SignalId, points: number, text: string) => signals.push({ id, points, text });
  if (shipper) add("shipper", bySeller ? POINTS.shipper : 0, bySeller ? "Lo envía el vendedor, no Amazon" : "Sale de un almacén de Amazon");
  if (bySeller && delivery) add("delivery", delivery === "rapido" ? 0 : POINTS.delivery[delivery], { rapido: "Llega en pocos días", medio: "Tarda entre 5 y 10 días", lento: "Tarda más de 10 días" }[delivery]);
  if (bySeller && address) add("address", address === "europa" ? 0 : POINTS.address[address], { europa: "El vendedor tiene dirección en la UE", fuera: "El vendedor está fuera de la UE", "no-consta": "No encuentras la dirección del vendedor" }[address]);
  if (ratio !== null) add("price", ratio >= 3 ? POINTS.price["3"] : ratio >= 2 ? POINTS.price["2"] : ratio >= 1.5 ? POINTS.price["1.5"] : 0, ratio >= 1.5 ? `Cuesta ${formatRatio(ratio)} veces lo que en la otra tienda` : "Cuesta parecido en la otra tienda, o menos");
  if (brand) add("brand", brand === "desconocida" ? POINTS.brand : 0, brand === "desconocida" ? "Sin marca o con una que no conoces" : "Es de una marca conocida");
  if (reviews) add("reviews", reviews === "normales" ? 0 : POINTS.reviews, { normales: "Las opiniones parecen normales", pocas: "Tiene muy pocas opiniones", raras: "Las opiniones son sospechosas" }[reviews]);
  if (since) add("since", since === "reciente" ? POINTS.since : 0, since === "reciente" ? "Lleva menos de seis meses a la venta" : "Lleva más de seis meses a la venta");
  const signs = nameSigns(name);
  if (name.trim()) add("title", signs.length ? POINTS.title : 0, signs.length ? `El nombre ${signs.join(" y ")}` : "El nombre no llama la atención");

  signals.sort((a, b) => b.points - a.points);
  const sum = signals.reduce((s, c) => s + c.points, 0);
  const official = seller === "marca";
  const score = official ? Math.min(sum, OFFICIAL_CAP) : sum;
  // Con «lo envía el vendedor» a secas no se sabe nada: miles de tiendas normales lo hacen.
  const enough = seller && shipper && (!bySeller || official || (delivery && address));
  const verdict = !enough ? null : !bySeller ? "stock" : official ? "brand" : score >= LEVELS.many ? "many" : score >= LEVELS.some ? "some" : "few";
  return { verdict, score, signals, done: signals.length + (seller ? 1 : 0), total: bySeller ? 9 : 7, ratio };
}
