/**
 * Modelo de datos de Chollista.
 *
 * Refleja el esquema previsto para Supabase (ver supabase/migrations).
 * Se separan tres niveles:
 *  - Product: ficha canónica de un producto (un único registro por producto/ASIN).
 *  - FavoritePublication: publicación editorial de un producto en «Favoritos».
 *  - DealPublication: publicación temporal de un producto en «Chollos», con sus precios.
 */

export type CategoryId =
  | "tecnologia"
  | "limpieza-hogar"
  | "cocina"
  | "belleza"
  | "cuidado-personal"
  | "basicos-casa"
  | "ninos-familia"
  | "otros";

export interface Category {
  id: CategoryId;
  name: string;
  /** Descripción corta para cabeceras de sección. */
  description: string;
  sortOrder: number;
}

export type ProductStatus =
  | "active"
  | "archived"
  | "unavailable"
  | "pending_review"
  | "rejected";

/**
 * Estado del enlace a Amazon.
 * - resolved: el ASIN se obtuvo resolviendo el enlace original de la fuente
 *   y apunta a una ficha de amazon.es. Pendiente solo de revisión visual del título.
 * - verified: además, alguien ha comprobado el título en amazon.es.
 * - pending_review: no se ha podido identificar con seguridad. Sin enlace.
 */
export type LinkStatus = "verified" | "resolved" | "pending_review";

export interface ProductImage {
  /** URL de una imagen autorizada (p. ej. SiteStripe o API de Amazon). */
  src: string;
  alt: string;
  /** Origen de la imagen, para auditar derechos de uso. */
  source: "amazon_api" | "sitestripe" | "own" | "brand";
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  brand: string | null;
  /** Descripción propia, redactada por Chollista. */
  description: string;
  categoryId: CategoryId;
  /** ASIN de Amazon España; null hasta que se verifique. */
  asin: string | null;
  linkStatus: LinkStatus;
  /** Notas internas de revisión (no se muestran al público). */
  reviewNotes?: string;
  image: ProductImage | null;
  status: ProductStatus;
  /** Palabras clave adicionales para el buscador. */
  keywords?: string[];
}

export type PublicationStatus = "draft" | "published" | "archived";

export interface FavoritePublication {
  id: string;
  productId: string;
  /** Categoría editorial dentro de Favoritos (por defecto, la del producto). */
  categoryId: CategoryId;
  /** Nota breve opcional con el porqué de la recomendación. */
  editorialNote?: string;
  sortOrder: number;
  publishedAt: string; // ISO 8601
  status: PublicationStatus;
}

export type DealStatus =
  | "pending"
  | "published"
  | "expired"
  | "unavailable"
  | "rejected";

/** Procedencia y grado de fiabilidad de un dato de precio. */
export type PriceSource =
  | "source_document" // copiado de la fuente original (no verificado)
  | "amazon_api" // obtenido de una fuente autorizada de Amazon
  | "manual_verified"; // comprobado a mano desde el panel

export interface DealPricing {
  currency: "EUR";
  price: number | null;
  previousPrice: number | null;
  discountPercent: number | null;
  source: PriceSource;
  /** Fecha del dato de referencia (p. ej., fecha del mensaje original). */
  observedAt: string;
  /** Solo se rellena cuando el precio se ha verificado con una fuente autorizada. */
  verifiedAt: string | null;
}

export interface DealRating {
  value: number;
  count: number;
  source: PriceSource;
  observedAt: string;
  verifiedAt: string | null;
}

export interface DealPublication {
  id: string;
  productId: string;
  categoryId: CategoryId;
  /** Titular de la publicación (puede diferir del nombre del producto). */
  headline: string;
  summary: string;
  highlights: string[];
  pricing: DealPricing;
  rating: DealRating | null;
  publishedAt: string; // ISO 8601
  validUntil: string | null;
  status: DealStatus;
  /** Referencia interna a la fuente (sin enlaces de terceros). */
  sourceReference?: string;
}
