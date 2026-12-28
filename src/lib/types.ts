/**
 * Modelo de datos de Chollista.
 *
 * Refleja el esquema previsto para Supabase (ver supabase/migrations).
 * Documentado en docs/MODELO_DE_DATOS.md. Se separan cuatro niveles:
 *  - Product: ficha canónica de un producto (un único registro por producto/ASIN).
 *  - FavoritePublication: publicación editorial de un producto en «Favoritos».
 *  - DealPublication: publicación temporal de un producto en «Chollos».
 *  - PriceRecord: cada precio observado, con su fecha y su fuente (historial interno).
 */

export type CategoryId =
  | "tecnologia"
  | "limpieza-hogar"
  | "cocina"
  | "belleza"
  | "cuidado-personal"
  | "basicos-casa"
  | "ninos-familia"
  | "alimentacion"
  | "moda"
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
  /** Procedencia de la imagen, para auditar derechos de uso. */
  source: "amazon_api" | "sitestripe" | "own" | "brand";
}

/** De dónde salió la ficha. Uso interno. */
export interface ProductSource {
  type: "favorites_list" | "deals_document" | "import";
  reference: string;
  /** URL de amazon.es que entregó la fuente, sin parámetros ni códigos de afiliado. */
  url: string | null;
}

/** Última comprobación de que el ASIN corresponde al producto. Uso interno. */
export interface ProductVerification {
  method: "link_resolution" | "manual";
  checkedAt: string;
  reference: string;
}

/**
 * Ficha de producto. La URL canónica y el enlace de afiliado no se guardan:
 * se construyen siempre a partir del ASIN (ver amazon.ts).
 */
export interface Product {
  id: string;
  slug: string;
  name: string;
  brand: string | null;
  /** Descripción propia, redactada por Chollista. */
  description: string;
  categoryId: CategoryId;
  subcategory: string | null;
  /** ASIN de Amazon España; null hasta que se verifique. */
  asin: string | null;
  /** Si se vende en otra tienda, su nombre y nuestro enlace de afiliado. Sin esto es un producto de Amazon. */
  offer?: { store: string; url: string };
  linkStatus: LinkStatus;
  /** Notas internas de revisión (no se muestran al público). */
  reviewNotes?: string;
  image: ProductImage | null;
  status: ProductStatus;
  /** Palabras clave adicionales para el buscador. */
  keywords: string[];
  source: ProductSource;
  /** null si nadie ha comprobado todavía a qué producto apunta el ASIN. */
  verification: ProductVerification | null;
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
}

/** Producto sin los campos internos: lo único que puede llegar al navegador. */
export type PublicProduct = Omit<Product, "reviewNotes" | "source" | "verification" | "createdAt" | "updatedAt">;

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
  /** Quién lo ha propuesto, si no es de la selección propia: el grupo de Telegram o un canal. */
  origin?: "users" | "channel";
}

/** Solo `published` se muestra. */
export type DealStatus =
  | "pending" // preparado, sin publicar
  | "pending_review" // hay un dato que comprobar
  | "published"
  | "expired" // caducado
  | "unavailable" // retirado porque Amazon no lo tiene disponible
  | "rejected"; // retirado por decisión propia

/** Procedencia y grado de fiabilidad de un dato de precio. */
export type PriceSource =
  | "source_document" // copiado de la fuente original (no verificado)
  | "amazon_api" // obtenido de una fuente autorizada de Amazon
  | "manual_verified"; // comprobado a mano

/**
 * Un precio observado. Se añaden registros nuevos, nunca se corrige uno anterior.
 * No admite precios de la API de Amazon: sus normas solo permiten conservarlos
 * 24 horas y prohíben mostrar un seguimiento de precios.
 */
export interface PriceRecord {
  id: string;
  productId: string;
  /** Chollo al que pertenece; null si todavía no se ha publicado ninguno. */
  dealId: string | null;
  currency: "EUR";
  price: number;
  /** Solo si la fuente lo indica. */
  previousPrice: number | null;
  source: Exclude<PriceSource, "amazon_api">;
  reference: string;
  observedAt: string; // ISO 8601
  verifiedAt: string | null;
}

/** Precio que se presenta en un chollo. El descuento se calcula, no se guarda. */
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
  /** Solo cuando la fecha de fin está confirmada. Pasada esa fecha, el chollo deja de mostrarse. */
  validUntil: string | null;
  status: DealStatus;
  /** Referencia interna a la fuente (sin enlaces de terceros). */
  sourceReference?: string;
}
