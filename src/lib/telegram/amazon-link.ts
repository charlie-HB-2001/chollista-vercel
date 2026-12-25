import { parseAmazonUrl } from "../catalog/validators";
import { followShortUrl, isShortLink } from "./short-links";

export type LinkProblem = "unknown" | "country" | "notProduct" | "noAnswer";
export type LinkResult = { ok: true; asin: string; sourceUrl: string } | { ok: false; problem: LinkProblem | null };

const isSpain = (link: string) => /(^|\.)amazon\.es$/.test(new URL(link).hostname);

/** Producto al que lleva un enlace, o qué le pasa; `problem: null` si no se sabe que tenga que ver con Amazon. No abre Amazon. */
export async function readLink(link: string): Promise<LinkResult> {
  let url = link;
  if (isShortLink(link)) {
    const target = await followShortUrl(link);
    // bit.ly sirve para cualquier web: solo interesa si acaba en Amazon.
    if (!target.ok) return { ok: false, problem: new URL(link).hostname === "bit.ly" ? null : target.reason === "no_answer" ? "noAnswer" : "unknown" };
    url = target.url;
  }
  const parsed = parseAmazonUrl(url);
  if (parsed.ok) return { ok: true, asin: parsed.value.asin, sourceUrl: parsed.value.sourceUrl };
  return { ok: false, problem: isSpain(url) ? "notProduct" : "country" };
}
