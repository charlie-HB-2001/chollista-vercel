import { associateTag } from "@/lib/amazon";

/**
 * Páginas de Amazon España que siempre tienen algo, aunque Chollista no haya publicado ningún chollo.
 * Las hace y las cambia Amazon: aquí no se copia nada de ellas ni se dice qué precio o rebaja tienen.
 */
export const amazonPages = [
  { id: "ofertas", title: "Ofertas de hoy", text: "La página de ofertas de Amazon, que cambia a menudo.", path: "/gp/goldbox" },
  { id: "outlet", title: "Outlet", text: "La sección de saldos y fin de existencias.", path: "/s?srs=2328172031&rh=n%3A2328172031" },
  { id: "segunda-mano", title: "Segunda mano", text: "Productos devueltos o usados. Mira el estado de cada uno.", path: "/s?srs=3582001031&rh=n%3A3582001031" },
  { id: "mas-vendidos", title: "Lo más vendido", text: "Las listas de ventas por categorías. No tienen por qué estar rebajados.", path: "/gp/bestsellers" },
] as const;

/** Los cupones de la propia Amazon: los enlaza la portada cuando no hay ninguno nuestro. */
export const AMAZON_COUPONS_PATH = "/cupones";

export function amazonPageUrl(path: string, tag: string | null = associateTag()): string {
  const url = new URL(path, "https://www.amazon.es");
  if (tag) url.searchParams.set("tag", tag);
  return url.toString();
}
