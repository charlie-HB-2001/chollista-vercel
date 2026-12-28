import type { Product } from "./types";

/**
 * Construcción de enlaces a Amazon España.
 *
 * - Sin etiqueta de afiliado de terceros.
 * - Todos los enlaces llevan el ID de Amazon Afiliados de Chollista. La variable
 *   NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG permite cambiarlo, o quitarlo si se deja vacía.
 */
const AMAZON_ES = "https://www.amazon.es";
const DEFAULT_TAG = "chollista0b-21"; // no es secreto: se ve en cada enlace
const ASIN_RE = /^[A-Z0-9]{10}$/;

export function isValidAsin(asin: string | null | undefined): asin is string {
  return !!asin && ASIN_RE.test(asin);
}

export function associateTag(): string | null {
  const tag = (process.env.NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG ?? DEFAULT_TAG).trim();
  return tag ? tag : null;
}

/** URL canónica del producto en amazon.es, o null si no hay ASIN válido. */
export function amazonProductUrl(
  asin: string | null | undefined,
  tag: string | null = associateTag(),
): string | null {
  if (!isValidAsin(asin)) return null;
  const url = new URL(`/dp/${asin}`, AMAZON_ES);
  if (tag) url.searchParams.set("tag", tag);
  return url.toString();
}

/** URL para mostrar al público, en Amazon o en su tienda: null si el enlace está marcado como erróneo o sin identificar. */
export function publicProductUrl(product: Pick<Product, "asin" | "offer" | "linkStatus">, tag: string | null = associateTag()): string | null {
  if (product.linkStatus === "pending_review") return null;
  return product.offer ? product.offer.url : amazonProductUrl(product.asin, tag);
}

/** Tienda donde se compra. */
export const storeOfProduct = (product: Pick<Product, "offer">): string => product.offer?.store ?? "Amazon";

/**
 * Atributos rel para enlaces a Amazon: patrocinados solo si llevan etiqueta propia.
 * Los de afiliado no llevan `noreferrer`: Amazon exige poder saber de qué web viene la visita.
 */
export function amazonLinkRel(tag: string | null = associateTag()): string {
  return tag ? "nofollow sponsored noopener" : "nofollow noopener noreferrer";
}
