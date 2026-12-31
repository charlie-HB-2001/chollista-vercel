/**
 * Awin: qué tiendas nos han aceptado y el enlace de afiliado de cada producto. Solo servidor.
 *
 * - Tiendas: https://success.awin.com/articles/en_US/Knowledge/Publisher-API-GET-Programmes
 * - Enlaces: https://success.awin.com/articles/en_US/Knowledge/What-does-an-affiliate-link-look-like
 * tidd.ly solo acorta esos enlaces: aquí se escribe siempre el largo.
 */
import { getCache } from "@vercel/functions";

const TIMEOUT_MS = 8000;
const CACHE_KEY = "chollista-tiendas-awin";
/** Una tienda que acaba de aceptarnos, o de echarnos, tarda como mucho esto en notarse. */
const CACHE_SECONDS = 3600;

export interface AwinCredentials {
  token: string;
  publisherId: string;
}

export function awinCredentials(): AwinCredentials | null {
  const token = process.env.AWIN_API_TOKEN?.trim();
  const publisherId = process.env.AWIN_PUBLISHER_ID?.trim();
  return token && publisherId && /^\d+$/.test(publisherId) ? { token, publisherId } : null;
}

export interface AwinStore {
  id: string;
  name: string;
  /** Dominios sin «www.». */
  domains: string[];
}

type Json = Record<string, unknown>;
const object = (v: unknown): Json => (typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Json) : {});

/** Awin escribe el dominio suelto, con «www.», con «*.» o como una dirección entera. */
function domainOf(raw: unknown): string[] {
  if (typeof raw !== "string") return [];
  const address = raw.trim().replace(/^(?:https?:\/\/)?(?:\*\.)?/i, "https://");
  if (!URL.canParse(address)) return [];
  const host = new URL(address).hostname.replace(/^www\./, "");
  return host.includes(".") ? [host] : [];
}

/** «PcComponentes ES» o «Tienda (ES)» son el programa español: a quien compra no le dice nada. */
const storeName = (raw: string) => raw.replace(/\s*(?:[-–|]\s*)?(?:\(\s*(?:ES|Spain|España)\s*\)|\b(?:ES|Spain|España))\s*$/, "").trim().slice(0, 60) || raw.slice(0, 60);

export function parseProgrammes(body: unknown): AwinStore[] {
  return (Array.isArray(body) ? body : []).flatMap((raw) => {
    const p = object(raw);
    const id = String(p.id ?? "");
    if (!/^\d+$/.test(id) || typeof p.name !== "string" || !p.name.trim()) return [];
    const valid = Array.isArray(p.validDomains) ? p.validDomains.flatMap((d) => domainOf(object(d).domain)) : [];
    return [{ id, name: storeName(p.name.trim()), domains: [...new Set([...valid, ...domainOf(p.displayUrl)])] }];
  });
}

async function fetchStores(cred: AwinCredentials, request: typeof fetch): Promise<AwinStore[]> {
  const response = await request(`https://api.awin.com/publishers/${cred.publisherId}/programmes?relationship=joined`, {
    headers: { Authorization: `Bearer ${cred.token}` },
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Awin responde ${response.status}`);
  return parseProgrammes(await response.json());
}

/** Tiendas que nos han aceptado. */
export async function awinStores(cred: AwinCredentials, request: typeof fetch = fetch): Promise<AwinStore[]> {
  const saved = (await getCache().get(CACHE_KEY).catch(() => null)) as AwinStore[] | null | undefined;
  return saved ?? refreshAwinStores(cred, request);
}

/** Pregunta a Awin aunque haya una respuesta guardada, y guarda la nueva. */
export async function refreshAwinStores(cred: AwinCredentials, request: typeof fetch = fetch): Promise<AwinStore[]> {
  const stores = await fetchStores(cred, request);
  await getCache().set(CACHE_KEY, stores, { ttl: CACHE_SECONDS }).catch(() => {});
  return stores;
}

/** Tienda a la que pertenece una dirección. Entre dos, la del dominio más concreto. */
export function storeOf(url: URL, stores: AwinStore[]): AwinStore | null {
  const host = url.hostname.replace(/^www\./, "");
  const matches = stores.flatMap((store) => store.domains.filter((d) => host === d || host.endsWith(`.${d}`)).map((d) => ({ store, length: d.length })));
  return matches.sort((a, b) => b.length - a.length)[0]?.store ?? null;
}

export function awinLink(store: Pick<AwinStore, "id">, publisherId: string, destination: string): string {
  const url = new URL("https://www.awin1.com/cread.php");
  url.searchParams.set("awinmid", store.id);
  url.searchParams.set("awinaffid", publisherId);
  url.searchParams.set("ued", destination);
  return url.toString();
}

/** Dirección de la tienda que lleva dentro un enlace de Awin, de quien sea; null si no la lleva. */
export function awinDestination(raw: string): string | null {
  if (!URL.canParse(raw)) return null;
  const url = new URL(raw);
  if (!/^(?:www\.)?awin1\.com$/.test(url.hostname)) return null;
  const inside = url.searchParams.get("ued") ?? url.searchParams.get("p");
  return inside && URL.canParse(inside) ? inside : null;
}
