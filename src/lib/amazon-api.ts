/**
 * Consulta de precios a la API oficial de Amazon para afiliados (Creators API).
 * https://affiliate-program.amazon.com/creatorsapi/docs/
 *
 * Aquí solo está la conversación con Amazon. Cuándo se pregunta, por qué productos y
 * cuánto se guarda lo decide amazon-prices.ts. Solo se ejecuta en el servidor.
 */
import { associateTag } from "./amazon";
import type { AmazonItem } from "./verification";

const TOKEN_URL = "https://api.amazon.co.uk/auth/o2/token"; // credenciales europeas (versión 3.2)
const ITEMS_URL = "https://creatorsapi.amazon/catalog/v1/getItems";
const MARKETPLACE = "www.amazon.es";
export const BATCH = 10; // máximo de ASIN por petición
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

/** Lo que se guarda de un producto que Amazon no reconoce o no deja consultar: no cambia nada en la web. */
const unknownItem = (checkedAt: string): AmazonItem => ({ title: null, price: null, previousPrice: null, available: true, checkedAt });

export class AmazonError extends Error {
  constructor(
    readonly status: number,
    path: string,
    readonly type: string | null,
  ) {
    // Sin el cuerpo de la respuesta, para no escribir datos sensibles en los registros.
    super(`Amazon respondió ${status} en ${path}`);
  }
}

async function post(url: string, body: unknown, headers: Record<string, string> = {}): Promise<unknown> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(5_000),
  });
  if (res.ok) return res.json();
  const type = await res.json().then((b: { type?: unknown }) => (typeof b?.type === "string" ? b.type : null)).catch(() => null);
  throw new AmazonError(res.status, new URL(url).pathname, type);
}

// Vale una hora y Amazon pide reutilizarlo. Solo en memoria: es una credencial.
let token: { id: string; value: string; expiresAt: number } | null = null;

async function accessToken(cred: AmazonCredentials): Promise<string> {
  if (token?.id === cred.id && token.expiresAt > Date.now()) return token.value;
  const res = (await post(TOKEN_URL, {
    grant_type: "client_credentials",
    client_id: cred.id,
    client_secret: cred.secret,
    scope: "creatorsapi::default",
  })) as { access_token?: string; expires_in?: number };
  if (!res.access_token) throw new Error("Amazon no devolvió un token de acceso");
  token = { id: cred.id, value: res.access_token, expiresAt: Date.now() + ((res.expires_in ?? 3600) - 60) * 1000 };
  return token.value;
}

/** Una petición, con BATCH productos como máximo. Devuelve una respuesta por cada ASIN pedido. */
export async function fetchAmazonBatch(asins: string[], cred: AmazonCredentials): Promise<AmazonItems> {
  const bearer = await accessToken(cred);
  let found: ApiItem[] = [];
  try {
    const data = (await post(
      ITEMS_URL,
      { itemIds: asins, itemIdType: "ASIN", marketplace: MARKETPLACE, partnerTag: cred.tag, condition: "New", resources: RESOURCES },
      { Authorization: `Bearer ${bearer}`, "x-marketplace": MARKETPLACE },
    )) as ApiResponse;
    found = (data.itemsResult ?? data.itemResults)?.items ?? [];
  } catch (e) {
    if (e instanceof AmazonError && e.status === 401) token = null;
    // Así contesta cuando no reconoce ninguno de los productos pedidos.
    if (!(e instanceof AmazonError && e.status === 404 && e.type === "ResourceNotFoundException")) throw e;
  }
  const checkedAt = new Date().toISOString();
  const items = new Map(found.map((i) => [i.asin, i]));
  return Object.fromEntries(
    asins.map((asin) => {
      const item = items.get(asin);
      return [asin, item ? parseItem(item, checkedAt) : unknownItem(checkedAt)];
    }),
  );
}
