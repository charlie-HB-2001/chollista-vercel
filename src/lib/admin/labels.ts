import type { Enum } from "./database.types";

export type Tone = "positive" | "warning" | "danger" | "neutral";
type Labels<T extends string> = Record<T, { label: string; tone: Tone }>;

export const productStatus: Labels<Enum<"product_status">> = {
  active: { label: "Activo", tone: "positive" },
  pending_review: { label: "Por revisar", tone: "warning" },
  unavailable: { label: "No disponible", tone: "neutral" },
  archived: { label: "Archivado", tone: "neutral" },
  rejected: { label: "Descartado", tone: "danger" },
};

export const linkStatus: Labels<Enum<"link_status">> = {
  verified: { label: "Enlace verificado", tone: "positive" },
  resolved: { label: "Enlace identificado", tone: "neutral" },
  pending_review: { label: "Enlace sin verificar", tone: "warning" },
};

export const favoriteStatus: Labels<Enum<"publication_status">> = {
  published: { label: "Activo", tone: "positive" },
  draft: { label: "Borrador", tone: "warning" },
  archived: { label: "Desactivado", tone: "neutral" },
};

/** De dónde salió cada Favorito (columna `origin`). */
export const favoriteOrigin: Record<string, string> = {
  editorial: "Añadido en el panel",
  users: "Propuesto en el grupo",
  channel: "Visto en un canal",
};

export const dealStatus: Labels<Enum<"deal_status">> = {
  published: { label: "Publicado", tone: "positive" },
  pending: { label: "En pausa", tone: "neutral" },
  pending_review: { label: "Por revisar", tone: "warning" },
  expired: { label: "Caducado", tone: "neutral" },
  unavailable: { label: "Retirado", tone: "neutral" },
  rejected: { label: "Descartado", tone: "danger" },
};

export const postStatus: Labels<Enum<"source_post_status">> = {
  received: { label: "Recibido", tone: "warning" },
  processing: { label: "Analizando", tone: "neutral" },
  pending_review: { label: "Por revisar", tone: "warning" },
  failed: { label: "Con error", tone: "danger" },
  processed: { label: "Aprobado", tone: "positive" },
  ignored: { label: "Rechazado", tone: "neutral" },
  removed: { label: "Retirado", tone: "neutral" },
};
/** Mensajes sobre los que todavía hay que decidir. */
export const OPEN_POSTS: Enum<"source_post_status">[] = ["pending_review", "received", "failed"];

export const sourceStatus: Labels<Enum<"source_status">> = {
  pending: { label: "Sin autorizar", tone: "warning" },
  active: { label: "Autorizado", tone: "positive" },
  paused: { label: "En pausa", tone: "neutral" },
  revoked: { label: "Revocado", tone: "danger" },
};

export const logStatus: Labels<"ok" | "warning" | "error"> = {
  ok: { label: "Correcto", tone: "positive" },
  warning: { label: "Aviso", tone: "warning" },
  error: { label: "Error", tone: "danger" },
};

export const roleLabel: Record<string, string> = { owner: "Propietario", editor: "Editor" };

export const priceSource: Record<Enum<"price_source">, string> = {
  source_document: "Documento de origen",
  manual_verified: "Comprobado a mano",
  amazon_api: "Amazon",
};

/** Motivos que anota el análisis de mensajes (src/lib/telegram/review.ts y la migración 0003). */
export const reviewReason: Record<string, string> = {
  canal_sin_autorizar: "El canal no está autorizado",
  canal_con_revision_manual: "El canal exige revisión manual",
  mensaje_reenviado: "Es un mensaje reenviado",
  sin_enlace: "No tiene enlace",
  enlace_no_reconocido: "Tiene un enlace que no lleva a una ficha de Amazon España o que no se ha podido averiguar",
  varios_productos: "Habla de varios productos",
  producto_sin_nombre: "No se ha podido sacar un nombre que publicar",
  limite_diario: "Se ha alcanzado el límite de productos nuevos al día",
  oferta_terminada: "Dice que la oferta ha terminado",
  tema_excluido: "Es un tema que no se publica",
  producto_sin_marca: "Figura en Amazon sin marca, y esos no se publican",
  producto_nuevo: "El producto no está en el catálogo",
  producto_no_activo: "El producto no está activo",
  producto_sin_verificar: "El enlace del producto no está verificado",
  sin_precio_de_amazon: "Sin precio reciente de Amazon",
  demasiados_intentos: "El análisis ha fallado varias veces",
};

export const tableLabel: Record<string, string> = {
  products: "Producto",
  favorites: "Favorito",
  deals: "Chollo",
  deal_prices: "Precio",
  categories: "Categoría",
  affiliate_links: "Enlace de afiliado",
  creators: "Creador",
  sources: "Canal",
  source_posts: "Mensaje",
  admin_users: "Acceso",
};
/** Columnas que se cambian desde el panel, para decir en la auditoría qué se tocó. Las demás salen con su nombre. */
export const columnLabel: Record<string, string> = {
  name: "nombre", brand: "marca", description: "descripción", category_id: "categoría", subcategory: "subcategoría", keywords: "palabras clave", status: "estado", review_notes: "notas internas",
  asin: "ASIN", link_status: "estado del enlace", verification_method: "forma de comprobación", verified_on: "fecha de comprobación", verification_reference: "referencia",
  editorial_note: "nota propia", featured: "portada", sort_order: "orden", published_at: "fecha de publicación",
  headline: "titular", summary: "resumen", highlights: "puntos", valid_until: "fecha de fin", is_active: "visible",
};
export const actionLabel: Record<string, string> = { insert: "Creado", update: "Cambiado", delete: "Borrado" };
