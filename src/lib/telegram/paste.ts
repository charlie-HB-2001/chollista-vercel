/** Lectura de texto pegado a mano en el panel, sin pasar por el bot. */
import { parseAmazonUrl } from "../catalog/validators";
import { nameInText, nameInUrl, checkName } from "./group-rules";
import { isAmazonHost, isShortLink, resolveShortUrl } from "./short-links";

/** Dos enlaces pegados sin espacio son dos enlaces, salvo que el segundo sea un parámetro del primero («?url=https://…»). */
const LINK = /(?:https?:\/\/|\b(?:www\.)?(?:amazon\.es|amzn\.to|amzn\.eu|a\.co|link\.amazon|amzlinks\.in|amzlink\.to|bit\.ly)\/)(?:(?!(?<!=)https?:\/\/)[^\s<>"«»])+/gi;

const cleanLink = (raw: string) => {
  const link = raw.replace(/[.,;:!?)\]}…]+$/, "");
  return /^https?:\/\//i.test(link) ? link : `https://${link}`;
};

/** Direcciones que contiene un texto, sin repetir. Admite las que van sin «https://», como «amzn.to/abc». */
export function linksInText(text: string): string[] {
  return [...new Set((text.match(LINK) ?? []).map(cleanLink))].slice(0, 20);
}

export interface PastedLink {
  link: string;
  /** Texto que acompaña al enlace: el que va delante o, si el texto pegado empieza por un enlace, el que va detrás. */
  context: string;
}

/** Enlaces de Amazon de un texto con muchos productos, sin repetir y en orden. */
export function amazonLinksInText(text: string): PastedLink[] {
  const found = [...text.matchAll(LINK)].map((m) => ({ start: m.index, end: m.index + m[0].length, link: cleanLink(m[0]) }));
  const nameAfter = found.length > 0 && text.slice(0, found[0].start).trim() === "";
  const seen = new Set<string>();
  return found.flatMap(({ start, end, link }, i) => {
    if (seen.has(link) || !(isAmazonHost(link) || isShortLink(link))) return [];
    seen.add(link);
    return [{ link, context: nameAfter ? text.slice(end, found[i + 1]?.start) : text.slice(found[i - 1]?.end ?? 0, start) }];
  });
}

export interface PastedProduct {
  asin: string;
  /** Nombre que se podría publicar; null si no se reconoce ninguno. */
  name: string | null;
}

const AT_ONCE = 10;

/** Productos a los que llevan los enlaces, sin repetir, y los enlaces que no llevan a una ficha de Amazon España. No abre Amazon. */
export async function pastedProducts(links: PastedLink[], request: typeof fetch = fetch): Promise<{ products: PastedProduct[]; unknown: string[] }> {
  const names = new Map<string, string | null>();
  const unknown: string[] = [];
  for (let i = 0; i < links.length; i += AT_ONCE) {
    const batch = links.slice(i, i + AT_ONCE);
    const urls = await Promise.all(batch.map(({ link }) => (isShortLink(link) ? resolveShortUrl(link, request) : link)));
    batch.forEach(({ link, context }, n) => {
      const url = urls[n] === null ? null : parseAmazonUrl(urls[n]);
      if (!url?.ok) return unknown.push(link);
      const fromUrl = checkName(nameInUrl(url.value.sourceUrl) ?? "");
      const name = fromUrl.ok ? fromUrl.name : nameInText(context);
      names.set(url.value.asin, names.get(url.value.asin) ?? name);
    });
  }
  return { products: [...names].map(([asin, name]) => ({ asin, name })), unknown };
}
