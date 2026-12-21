/**
 * Sistema de verificación.
 *
 * Los datos originales (src/data/products.ts y deals.ts) no se modifican nunca.
 * Las comprobaciones hechas en Amazon se guardan aparte, en
 * src/data/verifications.json, y se aplican al leer los datos (repository.ts).
 *
 * Este módulo no importa valores de otros archivos: también lo usa
 * scripts/verificar.mts, que Node ejecuta sin compilar.
 */
import type { DealPublication, DealPricing, Product } from "./types";

export interface LinkCheck {
  /** ASIN que se comprobó. Si el del producto cambia, la comprobación deja de valer. */
  asin: string;
  /** ok: la ficha es el producto correcto. wrong: no coincide o no existe. */
  result: "ok" | "wrong";
  checkedAt: string; // ISO 8601
}

export interface PriceCheck {
  asin: string;
  /** false: la oferta ha terminado y el chollo deja de publicarse. */
  active: boolean;
  price: number | null;
  /** Precio anterior que muestra Amazon, si lo muestra. */
  previousPrice: number | null;
  checkedAt: string; // ISO 8601
}

export interface VerificationFile {
  version: 1;
  links: Record<string, LinkCheck>;
  prices: Record<string, PriceCheck>;
}

/** Un precio comprobado se considera vigente durante este tiempo. */
export const PRICE_FRESH_MS = 24 * 60 * 60 * 1000;

export type PriceStatus = "verified" | "stale" | "unverified";

/**
 * - unverified: nadie lo ha comprobado en Amazon.
 * - verified: comprobado hace menos de 24 horas.
 * - stale: comprobado, pero hace más (o sin hora actual disponible).
 */
export function priceStatus(pricing: Pick<DealPricing, "verifiedAt">, now: number | null): PriceStatus {
  if (!pricing.verifiedAt) return "unverified";
  if (now === null) return "stale";
  return now - Date.parse(pricing.verifiedAt) < PRICE_FRESH_MS ? "verified" : "stale";
}

/** Descuento calculado a partir de los dos precios; null si no hay rebaja. */
export function discountPercent(price: number, previousPrice: number | null): number | null {
  if (previousPrice === null || previousPrice <= price) return null;
  return Math.round((1 - price / previousPrice) * 100);
}

/** Interpreta «1.234,56», «24,95 €» o «24.95». Devuelve null si no es un precio. */
export function parsePrice(text: string): number | null {
  const s = text.replace(/[€\s]/g, "");
  let n: number;
  if (/^(\d+|\d{1,3}(\.\d{3})+)(,\d{1,2})?$/.test(s)) n = Number(s.replace(/\./g, "").replace(",", "."));
  else if (/^\d+\.\d{1,2}$/.test(s)) n = Number(s);
  else return null;
  return n > 0 ? n : null;
}

export function applyLinkCheck(product: Product, check: LinkCheck | undefined): Product {
  if (!check || !product.asin || check.asin !== product.asin) return product;
  return { ...product, linkStatus: check.result === "ok" ? "verified" : "pending_review" };
}

export function applyPriceCheck(deal: DealPublication, asin: string | null, check: PriceCheck | undefined): DealPublication {
  if (!check || !asin || check.asin !== asin) return deal;
  if (!check.active) return { ...deal, status: "expired" };
  if (check.price === null) return deal;
  return {
    ...deal,
    pricing: {
      currency: "EUR",
      price: check.price,
      previousPrice: check.previousPrice,
      discountPercent: discountPercent(check.price, check.previousPrice),
      source: "manual_verified",
      observedAt: check.checkedAt,
      verifiedAt: check.checkedAt,
    },
  };
}

type Known = Record<string, string | null>; // id → ASIN actual

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isPrice = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v > 0;

/**
 * Incorpora comprobaciones nuevas a las guardadas. Si algo no es válido,
 * devuelve los errores y no se debe guardar nada. Gana siempre la más reciente.
 */
export function mergeVerifications(
  current: VerificationFile,
  incoming: unknown,
  known: { products: Known; deals: Known },
  now: number,
): { data: VerificationFile; errors: string[]; applied: number } {
  const errors: string[] = [];
  const data: VerificationFile = { version: 1, links: { ...current.links }, prices: { ...current.prices } };
  let applied = 0;

  if (!isRecord(incoming) || incoming.version !== 1 || !isRecord(incoming.links) || !isRecord(incoming.prices)) {
    return { data: current, errors: ["El texto no tiene el formato de verificación esperado."], applied: 0 };
  }

  const validBase = (kind: string, id: string, v: unknown, ids: Known): v is Record<string, unknown> & { asin: string; checkedAt: string } => {
    const fail = (m: string) => {
      errors.push(`${kind} ${id}: ${m}`);
      return false;
    };
    if (!Object.hasOwn(ids, id)) return fail("no existe en el catálogo.");
    if (!isRecord(v)) return fail("formato incorrecto.");
    if (!ids[id] || v.asin !== ids[id]) return fail("el ASIN no coincide con el del catálogo.");
    const t = typeof v.checkedAt === "string" ? Date.parse(v.checkedAt) : NaN;
    if (Number.isNaN(t)) return fail("la fecha no es válida.");
    if (t > now + 5 * 60 * 1000) return fail("la fecha está en el futuro.");
    return true;
  };
  const isNewer = (a: string, b: { checkedAt: string } | undefined) => !b || Date.parse(a) > Date.parse(b.checkedAt);

  for (const [id, v] of Object.entries(incoming.links)) {
    if (!validBase("Enlace", id, v, known.products)) continue;
    if (v.result !== "ok" && v.result !== "wrong") {
      errors.push(`Enlace ${id}: resultado desconocido.`);
    } else if (isNewer(v.checkedAt, data.links[id])) {
      data.links[id] = { asin: v.asin, result: v.result, checkedAt: v.checkedAt };
      applied++;
    }
  }

  for (const [id, v] of Object.entries(incoming.prices)) {
    if (!validBase("Precio", id, v, known.deals)) continue;
    let check: PriceCheck;
    if (v.active === false) {
      check = { asin: v.asin, active: false, price: null, previousPrice: null, checkedAt: v.checkedAt };
    } else if (v.active === true && isPrice(v.price) && (v.previousPrice === null || (isPrice(v.previousPrice) && v.previousPrice > v.price))) {
      check = { asin: v.asin, active: true, price: v.price, previousPrice: v.previousPrice, checkedAt: v.checkedAt };
    } else {
      errors.push(`Precio ${id}: el precio no es válido o el anterior no es mayor que el actual.`);
      continue;
    }
    if (isNewer(check.checkedAt, data.prices[id])) {
      data.prices[id] = check;
      applied++;
    }
  }

  return errors.length ? { data: current, errors, applied: 0 } : { data, errors, applied };
}
