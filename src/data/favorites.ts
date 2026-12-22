import type { FavoritePublication } from "@/lib/types";
import { productById } from "./products";

/**
 * Publicaciones de la sección Favoritos.
 * Es un catálogo editorial independiente de Chollos: no guarda precios.
 */
const favoriteProductIds = [
  // Tecnología
  "p-fire-tv-stick-hd", "p-soundcore-p31i", "p-tapo-c200", "p-anker-nano-ii-65w",
  "p-anker-zolo-20000", "p-cellularline-soporte-coche", "p-arrancador-baterias", "p-rekion-proyector",
  // Limpieza y hogar
  "p-syntecno-aspiradora", "p-piarhlie-aspiradora-mano", "p-lefant-m1", "p-calefactor-ceramico",
  "p-cecotec-readywarm-1500", "p-aidea-microfibra", "p-pronto-plumero", "p-cepillos-juntas",
  // Cocina
  "p-arcos-mondadores", "p-arcos-chuleteros", "p-innovagoods-descongelacion", "p-tatay-porta-embutidos",
  "p-joseph-joseph-mandolina", "p-chillys-switch", "p-ninja-luxe-pro",
  // Belleza
  "p-medicube-jelly-cream", "p-medicube-capsule-cream", "p-loreal-revitalift-filler",
  "p-biodance-vita-c", "p-neutrogena-hydro-boost", "p-maybelline-vinyl-ink",
  // Cuidado personal
  "p-philips-oneblade-360", "p-braun-series-5-recortadora", "p-braun-mini-depiladora",
  "p-oralb-io9", "p-zealza-irrigador",
  // Básicos de casa
  "p-colon-gel-134", "p-ariel-pods-4", "p-finish-infinity-shine-100",
  "p-nicky-ultrasoft", "p-foxy-seda-30", "p-dodot-pure-aqua-1152",
  // Niños y familia
  "p-playdoh-24", "p-cookeez-pancake", "p-quickstop-family",
];

/**
 * Datos propios de cada favorito. Los añadidos después de la lista inicial llevan
 * aquí su fecha, que activa el orden «Incorporación reciente». Para archivar uno,
 * pon `status: "archived"`: su ficha y sus chollos no cambian.
 */
const details: Record<string, Partial<Pick<FavoritePublication, "publishedAt" | "status">>> = {};

/** Productos que pueden salir en la selección de la portada, que enseña seis, uno por categoría si es posible. */
const homeHighlights = new Set([
  "p-ninja-luxe-pro", "p-tapo-c200", "p-philips-oneblade-360", "p-chillys-switch",
  "p-lefant-m1", "p-medicube-jelly-cream", "p-anker-nano-ii-65w", "p-joseph-joseph-mandolina",
  "p-playdoh-24",
]);

export const favorites: (FavoritePublication & { featured: boolean })[] =
  favoriteProductIds.map((productId, i) => ({
    id: `fav-${productId.slice(2)}`,
    productId,
    categoryId: productById[productId].categoryId,
    sortOrder: i + 1,
    publishedAt: "2026-12-20T09:00:00+01:00",
    status: "published",
    featured: homeHighlights.has(productId),
    ...details[productId],
  }));
