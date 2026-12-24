/** Texto de un chollo para pegarlo en un canal o en un grupo. Sin precio: Amazon solo permite enseñar los de su API. */
import { amazonProductUrl } from "../amazon";
import { formatDateTime } from "../format";
import { productPath, site } from "../site";

export const AFFILIATE_STATEMENT = "En calidad de Afiliado de Amazon, obtengo ingresos por las compras adscritas que cumplen los requisitos aplicables.";

interface Announced {
  headline: string;
  summary: string | null;
  highlights: string[];
  valid_until: string | null;
}

/** Con `link: "amazon"` lleva la etiqueta propia y la declaración de afiliado; null si el producto no tiene ASIN o etiqueta. */
export function announcement(deal: Announced, product: { slug: string; asin: string | null }, link: "web" | "amazon"): string | null {
  const amazon = amazonProductUrl(product.asin);
  if (link === "amazon" && !amazon?.includes("tag=")) return null;
  const blocks = [
    deal.headline,
    deal.summary,
    deal.highlights.map((h) => `• ${h}`).join("\n"),
    deal.valid_until && `Hasta el ${formatDateTime(deal.valid_until)}.`,
    link === "web" ? `Ver el chollo: ${site.url}${productPath(product)}` : `Ver en Amazon: ${amazon}`,
    `${link === "web" ? "Contiene enlaces de afiliado." : AFFILIATE_STATEMENT} El precio y la disponibilidad pueden cambiar. #publicidad`,
  ];
  return blocks.filter(Boolean).join("\n\n");
}
