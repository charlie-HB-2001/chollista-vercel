import type { Product } from "./types";

/**
 * Construcción de enlaces a Amazon España.
 *
 * - Sin etiqueta de afiliado de terceros.
 * - Cuando tengas tu ID de Amazon Afiliados, defínelo en la variable de entorno
 *   NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG (p. ej. "tuetiqueta-21") y todos los enlaces
 *   lo incluirán automáticamente.
 */
const AMAZON_ES = "https://www.amazon.es";
const ASIN_RE = /^[A-Z0-9]{10}$/;

export function isValidAsin(asin: string | null | undefined): asin is string {
  return !!asin && ASIN_RE.test(asin);
}

export function associateTag(): string | null {
  const tag = process.env.NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG?.trim();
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

/** URL para mostrar al público: null si el enlace está marcado como erróneo o sin identificar. */
export function publicProductUrl(product: Pick<Product, "asin" | "linkStatus">, tag: string | null = associateTag()): string | null {
  return product.linkStatus === "pending_review" ? null : amazonProductUrl(product.asin, tag);
}

/** Atributos rel para enlaces a Amazon: patrocinados solo si llevan etiqueta propia. */
export function amazonLinkRel(tag: string | null = associateTag()): string {
  return tag ? "nofollow sponsored noopener noreferrer" : "nofollow noopener noreferrer";
}
