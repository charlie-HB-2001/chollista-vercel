/** Ayudas para decidir sobre un mensaje: a qué producto del catálogo se parece y qué fichas enlaza. */
import { parseAmazonUrl } from "../catalog/validators";
import { isValidAsin } from "../amazon";
import { normalize } from "../format";

/** ASIN de los enlaces que llevan a una ficha de Amazon España, sin repetir. No sigue los acortados. */
export function linkedAsins(links: string[]): string[] {
  return [...new Set(links.map(parseAmazonUrl).flatMap((r) => (r.ok && r.value.asin ? [r.value.asin] : [])))];
}

// Las palabras de hasta 2 letras se descartan aparte.
const COMMON = new Set("amazon antes ahora chollo color como con cupon del descuento desde envio euros euro gratis hasta hoy las los mas minimo negro blanco oferta ofertas para pero por precio prime sin solo son sus tiene una unos unidades".split(" "));

/** ASIN que llegan en la dirección de la página (`?asin=`) tras averiguar los enlaces acortados. */
export const asinsFromParam = (value: string): string[] => [...new Set(value.split(",").filter(isValidAsin))];

/** Palabras que distinguen un producto. Un modelo como «C200» cuenta, un precio como «19,99» no. */
export const terms = (text: string) =>
  new Set(
    normalize(text.replace(/https?:\/\/\S+/gi, " "))
      .split(/[^\p{L}\p{N}]+/u)
      .map((w) => (w.length > 4 && w.endsWith("s") ? w.slice(0, -1) : w))
      .filter((w) => w.length > 2 && !/^\d+$/.test(w) && !COMMON.has(w)),
  );

export interface Candidate {
  id: string;
  name: string;
  brand: string | null;
}

/**
 * Productos que comparten con el mensaje al menos dos palabras, los más parecidos primero.
 * Pesan más las que salen en pocos productos. Es solo una ayuda: elige la persona que revisa.
 */
export function suggestProducts<T extends Candidate>(text: string, products: T[], max = 3): T[] {
  const message = terms(text);
  const catalog = products.map((product) => ({ product, words: terms(`${product.name} ${product.brand ?? ""}`) }));
  const uses = new Map<string, number>();
  for (const { words } of catalog) for (const w of words) uses.set(w, (uses.get(w) ?? 0) + 1);
  return catalog
    .map(({ product, words }) => {
      const shared = [...words].filter((w) => message.has(w));
      return { product, shared: shared.length, score: shared.reduce((sum, w) => sum + 1 / uses.get(w)!, 0) };
    })
    .filter((c) => c.shared > 1)
    .sort((a, b) => b.score - a.score || b.shared - a.shared)
    .slice(0, max)
    .map((c) => c.product);
}

/** El mensaje dice que la oferta se ha acabado. «Hasta agotar existencias» o «casi agotado» no cuentan. */
export function saysEnded(text: string): boolean {
  const t = normalize(text).replace(/\b(?:hasta agotar\w*|casi agotad[oa]s?|antes de que se agoten?|no (?:esta |se ha )?(?:agotad[oa]|terminad[oa]|caducad[oa]))\b/g, " ");
  return /\b(?:agotad[oa]s?|caducad[oa]s?|expirad[oa]s?|finalizad[oa]s?|sin stock|fuera de stock|ya no esta disponible|(?:oferta|chollo|promocion) terminad[oa])\b/.test(t);
}
