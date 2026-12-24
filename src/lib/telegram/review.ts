/**
 * Decide qué hacer con un mensaje de un canal: publicarlo o mandarlo a revisión.
 *
 * Ante cualquier duda, revisión. Solo se publica si se cumplen todas las
 * condiciones a la vez; hoy no puede ocurrir, porque faltan los datos de Amazon.
 */
import { parseAmazonUrl } from "../catalog/validators";
import type { Product } from "../types";
import { PRICE_FRESH_MS, type AmazonItem } from "../verification";
import type { ChannelPost } from "./update";

/** Permisos acordados con el creador del canal. */
export interface ChannelSource {
  status: "pending" | "active" | "paused" | "revoked";
  /** El propietario permite publicar sin revisión los mensajes de este canal. */
  autoPublish: boolean;
}

export type ReviewReason =
  | "canal_sin_autorizar"
  | "canal_con_revision_manual"
  | "mensaje_reenviado"
  | "sin_enlace"
  | "enlace_no_reconocido"
  | "varios_productos"
  | "producto_nuevo"
  | "producto_no_activo"
  | "producto_sin_verificar"
  | "sin_precio_de_amazon";

export interface Decision {
  /** `discard`: el canal no está autorizado y el mensaje no se debe guardar. */
  action: "publish" | "review" | "discard";
  asin: string | null;
  productId: string | null;
  reasons: ReviewReason[];
}

export function reviewPost(
  post: Pick<ChannelPost, "links" | "forwarded">,
  source: ChannelSource | null,
  products: Pick<Product, "id" | "asin" | "status" | "linkStatus">[],
  amazonItem: (asin: string) => AmazonItem | undefined,
  now: number,
): Decision {
  if (source?.status !== "active") return { action: "discard", asin: null, productId: null, reasons: ["canal_sin_autorizar"] };

  const parsed = post.links.map(parseAmazonUrl);
  const asins = [...new Set(parsed.flatMap((r) => (r.ok ? r.value.asin : [])))];
  const asin = asins.length === 1 ? asins[0] : null;
  const product = asin ? products.find((p) => p.asin === asin) : undefined;
  const reasons: ReviewReason[] = [];

  if (!source.autoPublish) reasons.push("canal_con_revision_manual");
  if (post.forwarded) reasons.push("mensaje_reenviado");
  if (post.links.length === 0) reasons.push("sin_enlace");
  // Incluye los enlaces acortados: no se siguen, porque no se sabe a dónde llevan.
  if (parsed.some((r) => !r.ok)) reasons.push("enlace_no_reconocido");
  if (asins.length > 1) reasons.push("varios_productos");
  if (asin && !product) reasons.push("producto_nuevo");
  if (product && product.status !== "active") reasons.push("producto_no_activo");
  if (product && product.linkStatus !== "verified") reasons.push("producto_sin_verificar");
  if (asin) {
    const item = amazonItem(asin);
    const fresh = item !== undefined && now - Date.parse(item.checkedAt) < PRICE_FRESH_MS;
    if (!fresh || !item.available || item.price === null) reasons.push("sin_precio_de_amazon");
  }
  return { action: reasons.length ? "review" : "publish", asin, productId: product?.id ?? null, reasons };
}
