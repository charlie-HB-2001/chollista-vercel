/**
 * Enlaces de tiendas que no son Amazon: AliExpress y las que nos han aceptado en Awin.
 *
 * El enlace que se publica se hace siempre con nuestros datos: el de quien lo envía solo sirve para saber
 * qué producto es. No se abre ninguna tienda, solo se lee a dónde redirigen los enlaces cortos.
 */
import { createHash } from "node:crypto";
import { aliexpressCredentials, aliexpressProduct } from "../aliexpress-api";
import { awinCredentials, awinDestination, awinLink, awinStores, storeOf } from "../awin";

export interface Offer {
  /** Nombre de la tienda, como se enseña. */
  store: string;
  /** Dirección del producto, sin nada de quien envió el enlace. Identifica al producto. */
  url: string;
  affiliateUrl: string;
  /** Final de la dirección de su ficha en Chollista. */
  ref: string;
  /** Nombre que da la tienda, o el que lleva la dirección; null si no hay ninguno. */
  title: string | null;
}

export type OfferProblem = "storeUnknown" | "storeNotProduct" | "storeNoAffiliate" | "storeNoAnswer";
export type OfferResult = { ok: true; offer: Offer } | { ok: false; problem: OfferProblem };

const TIMEOUT_MS = 4000;
const MAX_HOPS = 4;

const isAliexpress = (url: URL) => /(?:^|\.)aliexpress\.(?:com|us)$/.test(url.hostname);
/** Únicos servidores a los que se pregunta. Los enlaces llegan de fuera: ampliar la lista con cuidado. */
const SHORT_HOSTS = new Set(["s.click.aliexpress.com", "a.aliexpress.com", "star.aliexpress.com", "tidd.ly", "www.tidd.ly"]);
const isAwin = (url: URL) => /^(?:www\.)?(?:awin1\.com|tidd\.ly)$/.test(url.hostname);

const parse = (raw: string): URL | null => {
  if (!URL.canParse(raw)) return null;
  const url = new URL(raw);
  return /^https?:$/.test(url.protocol) && !url.port && !url.username && !url.password ? url : null;
};

const aliexpressId = (url: URL): string | null => (isAliexpress(url) ? (/^\/(?:item|i)\/(?:[^/]+\/)?(\d{6,20})(?:\.html)?\/?$/.exec(url.pathname)?.[1] ?? null) : null);

/** Sigue un enlace corto hasta la dirección de la tienda; "no_answer" si falla y null si no lleva a ningún sitio. */
async function follow(start: URL, request: typeof fetch): Promise<URL | "no_answer" | null> {
  let url = start;
  for (let hop = 0; hop < MAX_HOPS; hop++) {
    const inside = awinDestination(url.toString()) ?? (isAliexpress(url) ? url.searchParams.get("redirectUrl") : null);
    const next = inside ? parse(inside) : null;
    if (next) {
      url = next;
      continue;
    }
    if (!SHORT_HOSTS.has(url.hostname)) return url;
    url.protocol = "https:";
    let location: string | null;
    try {
      const response = await request(url, { redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
      await response.body?.cancel();
      if (response.status === 429 || response.status >= 500) return "no_answer";
      location = response.status >= 300 && response.status < 400 ? response.headers.get("location") : null;
    } catch {
      return "no_answer";
    }
    const target = location && URL.canParse(location, url) ? parse(new URL(location, url).toString()) : null;
    if (!target) return null;
    url = target;
  }
  return SHORT_HOSTS.has(url.hostname) ? null : url;
}

/** Lo que añade cada campaña o quien comparte: no cambia el producto. */
const TRACKING = /^(?:utm_.*|awc|awaid|sv\d+|sv_.*|gclid|gbraid|wbraid|gad_.*|fbclid|msclkid|ttclid|srsltid|igshid|mc_[ce]id|_gl|aff_.*|clickref\d*)$/i;

function cleanUrl(raw: URL): string {
  const url = new URL(raw);
  url.protocol = "https:";
  url.hash = "";
  for (const key of [...url.searchParams.keys()]) if (TRACKING.test(key)) url.searchParams.delete(key);
  url.searchParams.sort();
  return url.toString();
}

/** Una portada o una sección no es un producto. Casi todas las fichas llevan un número, acaban en .html o lo dicen en la dirección. */
const isProductPage = (url: URL) => /\d{4,}|\.html?$|\/(?:p|dp|pd|product|products|producto|productos|item|articulo)\//i.test(url.pathname);

/** El trozo de la dirección con más palabras, sin números de referencia: «/zapatillas-running-hombre-123456.html». */
export function titleInPath(url: URL): string | null {
  const names = url.pathname.split("/").map((part) => {
    let text = part;
    try {
      text = decodeURIComponent(part);
    } catch {
      // Se queda como está.
    }
    return text.replace(/\.(?:html?|php|aspx?)$/i, "").split(/[-_+\s]+/).filter((w) => w && !/\d{4}/.test(w));
  });
  const best = names.reduce((a, b) => (b.length > a.length ? b : a), []);
  return best.length > 1 ? best.join(" ") : null;
}

const fail = (problem: OfferProblem): OfferResult => ({ ok: false, problem });

/** El producto de un enlace de otra tienda; null si no tiene que ver con las tiendas con las que trabajamos. */
export async function readOffer(link: string, request: typeof fetch = fetch): Promise<OfferResult | null> {
  const start = parse(link);
  if (!start) return null;
  const aliexpress = aliexpressCredentials();
  const awin = awinCredentials();
  if (isAliexpress(start) ? !aliexpress : !awin) return null;

  try {
    const url = await follow(start, request);
    if (url === "no_answer") return fail("storeNoAnswer");
    if (url === null) return fail("storeUnknown");

    if (isAliexpress(url) && aliexpress) {
      const id = aliexpressId(url);
      if (!id) return fail("storeNotProduct");
      const product = await aliexpressProduct(id, aliexpress, request);
      if (!product) return fail("storeNoAffiliate");
      return { ok: true, offer: { store: "AliExpress", url: `https://es.aliexpress.com/item/${id}.html`, affiliateUrl: product.affiliateUrl, ref: id, title: product.title } };
    }

    const store = awin && storeOf(url, await awinStores(awin, request));
    // Un enlace cualquiera de la conversación no se comenta; uno de Awin, sí, porque quien lo envía espera que valga.
    if (!store) return isAwin(start) || isAliexpress(start) ? fail("storeUnknown") : null;
    if (!isProductPage(url)) return isAwin(start) ? fail("storeNotProduct") : null;
    const clean = cleanUrl(url);
    const ref = createHash("sha256").update(clean).digest("hex").slice(0, 10);
    return { ok: true, offer: { store: store.name, url: clean, affiliateUrl: awinLink(store, awin.publisherId, clean), ref, title: titleInPath(url) } };
  } catch (e) {
    console.error(`[tiendas] No se ha podido leer un enlace: ${e instanceof Error ? e.message : "error desconocido"}`);
    // Si no se sabe si es de una tienda nuestra, callar es mejor que contestar a la conversación.
    return isAwin(start) || isAliexpress(start) ? fail("storeNoAnswer") : null;
  }
}
