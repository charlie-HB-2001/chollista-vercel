/**
 * Averigua a qué ficha lleva un enlace acortado, leyendo solo la dirección a la que redirige.
 * Nunca abre Amazon: no cuenta como visita ni usa la etiqueta de quien creó el enlace.
 */
import { parseAmazonUrl } from "../catalog/validators";

/** Únicos servidores a los que se pregunta. Los enlaces llegan de fuera: ampliar la lista con cuidado. */
const HOSTS = new Set(["amzn.to", "amzn.eu", "a.co", "amzlink.to", "r.amzlink.to"]);
const MAX_HOPS = 3;
const MAX_LINKS = 5;
const TIMEOUT_MS = 4000;

function shortUrl(raw: string): URL | null {
  if (!URL.canParse(raw)) return null;
  const url = new URL(raw);
  if (!HOSTS.has(url.hostname) || url.port || url.username || url.password) return null;
  url.protocol = "https:";
  return url;
}

export const isShortLink = (raw: string): boolean => shortUrl(raw) !== null;

const asinOf = (raw: string): string | null => {
  const result = parseAmazonUrl(raw);
  return result.ok ? result.value.asin : null;
};

/** ASIN de la ficha de Amazon España a la que lleva; null si lleva a otro sitio o no responde. */
export async function resolveShortLink(raw: string, request: typeof fetch = fetch): Promise<string | null> {
  let next = shortUrl(raw);
  for (let hop = 0; next && hop < MAX_HOPS; hop++) {
    // amzlink.to pasa por una página suya que lleva la dirección final en `btn_url`: ya no hace falta pedirla.
    const inside = next.searchParams.get("btn_url");
    if (inside) return asinOf(inside);
    let location: string | null;
    try {
      const response = await request(next, { redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
      location = response.status >= 300 && response.status < 400 ? response.headers.get("location") : null;
      await response.body?.cancel();
    } catch {
      return null;
    }
    if (!location || !URL.canParse(location, next)) return null;
    const target = new URL(location, next).toString();
    const asin = asinOf(target);
    if (asin) return asin;
    next = shortUrl(target);
  }
  return null;
}

/** ASIN de los enlaces acortados de un mensaje, sin repetir. */
export async function resolveShortLinks(links: string[], request: typeof fetch = fetch): Promise<string[]> {
  const found = await Promise.all(links.filter(isShortLink).slice(0, MAX_LINKS).map((l) => resolveShortLink(l, request)));
  return [...new Set(found.filter((asin) => asin !== null))];
}
