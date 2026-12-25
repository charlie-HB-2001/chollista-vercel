/**
 * Averigua a qué ficha lleva un enlace acortado, leyendo solo la dirección a la que redirige.
 * Nunca abre Amazon: no cuenta como visita ni usa la etiqueta de quien creó el enlace.
 *
 * Seguir la cadena de redirecciones y sustituir cada enlace por su ficha está adaptado de
 * telegram-bot-amazon, de Luca Zorzi (MIT): ver docs/LICENCIAS.md.
 */
import { amazonProductUrl } from "../amazon";
import { parseAmazonUrl, type AmazonUrl } from "../catalog/validators";

/**
 * Únicos servidores a los que se pregunta. Los enlaces llegan de fuera: ampliar la lista con cuidado.
 * link.amazon es de Amazon y redirige a amzlinks.in, que redirige a la ficha.
 */
const HOSTS = new Set(["amzn.to", "amzn.eu", "a.co", "link.amazon", "amzlinks.in", "amzlink.to", "r.amzlink.to", "bit.ly"]);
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

/** Cualquier página de Amazon, también de otros países. */
export const isAmazonHost = (raw: string): boolean => URL.canParse(raw) && /(^|\.)amazon\.[a-z.]{2,6}$/.test(new URL(raw).hostname);

/** Su nombre recuerda a Amazon, pero no es suyo o no se conoce: nunca se abre, solo sirve para avisar a quien lo envía. */
export const looksLikeAmazon = (raw: string): boolean => URL.canParse(raw) && /(^|[.-])(?:amazon|amzn|amzl)/.test(new URL(raw).hostname);

export const isShortLink = (raw: string): boolean => shortUrl(raw) !== null;

const asinOf = (raw: string): string | null => {
  const result = parseAmazonUrl(raw);
  return result.ok ? result.value.asin : null;
};

export type ShortTarget = { ok: true; url: string } | { ok: false; reason: "no_answer" | "elsewhere" };
const elsewhere = { ok: false, reason: "elsewhere" } as const;
const noAnswer = { ok: false, reason: "no_answer" } as const;

/** Ficha de Amazon España a la que lleva, o por qué no se sabe: el acortador falla ahora mismo, o lleva a otro sitio. */
export async function followShortUrl(raw: string, request: typeof fetch = fetch): Promise<ShortTarget> {
  let next = shortUrl(raw);
  for (let hop = 0; next && hop < MAX_HOPS; hop++) {
    // amzlink.to pasa por una página suya que lleva la dirección final en `btn_url`: ya no hace falta pedirla.
    const inside = next.searchParams.get("btn_url");
    if (inside) return asinOf(inside) ? { ok: true, url: inside } : elsewhere;
    let location: string | null;
    try {
      const response = await request(next, { redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
      await response.body?.cancel();
      if (response.status === 429 || response.status >= 500) return noAnswer;
      location = response.status >= 300 && response.status < 400 ? response.headers.get("location") : null;
    } catch {
      return noAnswer;
    }
    if (!location || !URL.canParse(location, next)) return elsewhere;
    const target = new URL(location, next).toString();
    if (asinOf(target)) return { ok: true, url: target };
    next = shortUrl(target);
  }
  return elsewhere;
}

/** Dirección de la ficha de Amazon España a la que lleva; null si lleva a otro sitio o no responde. */
export async function resolveShortUrl(raw: string, request: typeof fetch = fetch): Promise<string | null> {
  const target = await followShortUrl(raw, request);
  return target.ok ? target.url : null;
}

/** ASIN de la ficha a la que lleva; null si no se puede averiguar. */
export async function resolveShortLink(raw: string, request: typeof fetch = fetch): Promise<string | null> {
  const url = await resolveShortUrl(raw, request);
  return url && asinOf(url);
}

/** Fichas de Amazon España a las que llevan los enlaces, largos o cortos. Lo demás se ignora. */
export async function linkedProducts(links: string[], request: typeof fetch = fetch): Promise<AmazonUrl[]> {
  const short = links.filter(isShortLink).slice(0, MAX_LINKS);
  const urls = await Promise.all(links.map((l) => (isShortLink(l) ? (short.includes(l) ? resolveShortUrl(l, request) : null) : l)));
  return urls.flatMap((u) => {
    const parsed = u ? parseAmazonUrl(u) : null;
    return parsed?.ok ? [parsed.value] : [];
  });
}

/** Cambia cada enlace acortado por la ficha a la que lleva. Los que no se averiguan quedan igual. */
export async function expandShortLinks(links: string[], request: typeof fetch = fetch): Promise<string[]> {
  const short = links.filter(isShortLink).slice(0, MAX_LINKS);
  const asins = await Promise.all(short.map((l) => resolveShortLink(l, request)));
  const pages = new Map(short.map((l, i) => [l, amazonProductUrl(asins[i], null)]));
  return links.map((l) => pages.get(l) ?? l);
}

/** ASIN de los enlaces acortados de un mensaje, sin repetir. */
export async function resolveShortLinks(links: string[], request: typeof fetch = fetch): Promise<string[]> {
  const found = await Promise.all(links.filter(isShortLink).slice(0, MAX_LINKS).map((l) => resolveShortLink(l, request)));
  return [...new Set(found.filter((asin) => asin !== null))];
}
