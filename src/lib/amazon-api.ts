/**
 * Consulta de precios a la API oficial de Amazon para afiliados (Creators API).
 * https://affiliate-program.amazon.com/creatorsapi/docs/
 *
 * Las respuestas se guardan en caché como máximo 24 horas y nunca se añaden al
 * historial de prices.json (normas de Amazon Afiliados).
 *
 * Solo se ejecuta en el servidor. Sin credenciales no hace ninguna petición y la
 * web muestra los precios originales como «Sin verificar».
 */
import { cacheLife } from "next/cache";
import { associateTag } from "./amazon";
import type { PublicProduct } from "./types";
import { titleMatches, type AmazonItem } from "./verification";

const TOKEN_URL = "https://api.amazon.co.uk/auth/o2/token"; // credenciales europeas (versión 3.2)
const ITEMS_URL = "https://creatorsapi.amazon/catalog/v1/getItems";
const MARKETPLACE = "www.amazon.es";
const BATCH = 10; // máximo de ASIN por petición
const RESOURCES = [
  "itemInfo.title",
  "offersV2.listings.price",
  "offersV2.listings.availability",
  "offersV2.listings.condition",
  "offersV2.listings.isBuyBoxWinner",
];

export interface AmazonCredentials {
  id: string;
  secret: string;
  tag: string;
}

export type AmazonItems = Record<string, AmazonItem>; // por ASIN

interface Money { amount?: number; currency?: string }
interface Listing {
  availability?: { type?: string };
  condition?: { value?: string };
  isBuyBoxWinner?: boolean;
  price?: { money?: Money; savingBasis?: { money?: Money } };
}
interface ApiItem {
  asin?: string;
  itemInfo?: { title?: { displayValue?: string } };
  offersV2?: { listings?: Listing[] };
}
interface ApiResponse {
  // La documentación usa los dos nombres.
  itemsResult?: { items?: ApiItem[] };
  itemResults?: { items?: ApiItem[] };
}

export function amazonCredentials(): AmazonCredentials | null {
  const id = process.env.AMAZON_CREATORS_CREDENTIAL_ID?.trim();
  const secret = process.env.AMAZON_CREATORS_CREDENTIAL_SECRET?.trim();
  const tag = associateTag();
  return id && secret && tag ? { id, secret, tag } : null;
}

const euros = (m: Money | undefined) => (m?.currency === "EUR" && typeof m.amount === "number" && m.amount > 0 ? m.amount : null);
const NOT_AVAILABLE = new Set(["OUT_OF_STOCK", "UNAVAILABLE"]);

export function parseItem(item: ApiItem, checkedAt: string): AmazonItem {
  const listings = item.offersV2?.listings ?? [];
  const listing = listings.find((l) => l.isBuyBoxWinner) ?? listings[0];
  const available = !NOT_AVAILABLE.has(listing?.availability?.type ?? "");
  const usable = listing && available && (listing.condition?.value ?? "New") === "New";
  return {
    title: item.itemInfo?.title?.displayValue ?? null,
    price: usable ? euros(listing.price?.money) : null,
    previousPrice: usable ? euros(listing.price?.savingBasis?.money) : null,
    available,
    checkedAt,
  };
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function post(url: string, body: unknown, headers: Record<string, string> = {}): Promise<unknown> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    });
    if (res.ok) return res.json();
    // Límite de peticiones o fallo temporal: se reintenta con pausas crecientes.
    if ((res.status === 429 || res.status >= 500) && attempt < 3) {
      await wait(1000 * 2 ** attempt);
      continue;
    }
    // Sin el cuerpo de la respuesta, para no escribir datos sensibles en los registros.
    throw new Error(`Amazon respondió ${res.status} en ${new URL(url).pathname}`);
  }
}

export async function fetchAmazonItems(asins: string[], cred: AmazonCredentials): Promise<AmazonItems> {
  const token = (await post(TOKEN_URL, {
    grant_type: "client_credentials",
    client_id: cred.id,
    client_secret: cred.secret,
    scope: "creatorsapi::default",
  })) as { access_token?: string };
  if (!token.access_token) throw new Error("Amazon no devolvió un token de acceso");

  const requested = new Set(asins);
  const out: AmazonItems = {};
  for (let i = 0; i < asins.length; i += BATCH) {
    if (i > 0) await wait(1100); // una petición por segundo
    const data = (await post(
      ITEMS_URL,
      { itemIds: asins.slice(i, i + BATCH), itemIdType: "ASIN", marketplace: MARKETPLACE, partnerTag: cred.tag, condition: "New", resources: RESOURCES },
      { Authorization: `Bearer ${token.access_token}`, "x-marketplace": MARKETPLACE },
    )) as ApiResponse;
    const checkedAt = new Date().toISOString();
    for (const item of (data.itemsResult ?? data.itemResults)?.items ?? []) {
      if (item.asin && requested.has(item.asin)) out[item.asin] = parseItem(item, checkedAt);
    }
  }
  return out;
}

type ListedProduct = Pick<PublicProduct, "id" | "asin" | "brand">;

/** Se renueva cada hora con las visitas. Si Amazon falla, se reintenta a los pocos minutos. */
async function cachedItems(products: ListedProduct[]): Promise<AmazonItems> {
  "use cache";
  const cred = amazonCredentials();
  try {
    if (!cred) throw new Error("faltan credenciales");
    const items = await fetchAmazonItems(products.flatMap((p) => p.asin ?? []), cred);
    for (const p of products) {
      const item = p.asin ? items[p.asin] : undefined;
      if (item && titleMatches(p, item.title) === false) console.warn(`[amazon] Revisar enlace de ${p.id}: la ficha se titula «${item.title}»`);
    }
    cacheLife("hours");
    return items;
  } catch (e) {
    console.error(`[amazon] No se han podido consultar los precios: ${e instanceof Error ? e.message : "error desconocido"}`);
    cacheLife({ stale: 300, revalidate: 600, expire: 3600 });
    return {};
  }
}

/** Solo le llega lo que usa la consulta: así, corregir un texto no obliga a volver a preguntar a Amazon. */
export async function getAmazonItems(products: PublicProduct[]): Promise<AmazonItems> {
  return amazonCredentials() ? cachedItems(products.map(({ id, asin, brand }) => ({ id, asin, brand }))) : {};
}
