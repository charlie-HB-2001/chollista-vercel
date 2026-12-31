/** Comprueba de verdad las claves de AliExpress y Awin, para Configuración. Solo servidor. Nunca devuelve el valor de una clave. */
import { aliexpressCredentials, callAliexpress, promotionLink } from "./aliexpress-api";
import { awinCredentials, refreshAwinStores } from "./awin";

export interface StoreStatus {
  /** off: faltan claves. */
  state: "off" | "ok" | "error";
  detail: string;
}

const ALIEXPRESS = ["ALIEXPRESS_APP_KEY", "ALIEXPRESS_APP_SECRET", "ALIEXPRESS_TRACKING_ID"];
const AWIN = ["AWIN_API_TOKEN", "AWIN_PUBLISHER_ID"];
const SHOWN = 8;

const missing = (names: string[]) => names.filter((n) => !process.env[n]?.trim());
const list = new Intl.ListFormat("es", { type: "conjunction" });

/** Lo que ha contestado la tienda, sin ninguna clave dentro y corto. */
function reason(e: unknown, names: string[]): string {
  if (e instanceof Error && e.name === "TimeoutError") return "No contesta a tiempo. Recarga la página en un minuto.";
  let text = e instanceof Error ? e.message : "Error desconocido";
  for (const name of names) {
    const value = process.env[name]?.trim();
    if (value) text = text.replaceAll(value, "***");
  }
  return `${text.slice(0, 200).replace(/\.$/, "")}.`;
}

/** Busca un producto cualquiera: prueba la firma, el permiso y que el enlace salga con nuestro Tracking ID. */
export async function aliexpressStatus(request: typeof fetch = fetch): Promise<StoreStatus> {
  const cred = aliexpressCredentials();
  if (!cred) return { state: "off", detail: `Falta en Vercel: ${list.format(missing(ALIEXPRESS))}` };
  try {
    const args = { keywords: "usb", page_no: "1", page_size: "1", target_language: "ES", target_currency: "EUR", ship_to_country: "ES", tracking_id: cred.trackingId };
    const result = await callAliexpress("aliexpress.affiliate.product.query", args, cred, request);
    const products = (result.products as { product?: unknown } | undefined)?.product;
    const first = Array.isArray(products) ? (products[0] as { promotion_link?: unknown } | undefined) : undefined;
    if (!first) return { state: "error", detail: "AliExpress acepta las claves, pero no ha devuelto ningún producto de prueba." };
    if (!promotionLink(first.promotion_link)) return { state: "error", detail: "AliExpress acepta las claves, pero no da el enlace de afiliado. Revisa ALIEXPRESS_TRACKING_ID, con sus mayúsculas y minúsculas." };
    return { state: "ok", detail: "AliExpress contesta y da enlaces de afiliado. El bot ya admite sus productos." };
  } catch (e) {
    const text = reason(e, ALIEXPRESS);
    // Los códigos exactos no están en una documentación abierta: se orienta por las palabras y se enseña siempre la respuesta.
    const hint = /sign/i.test(text) ? " Revisa ALIEXPRESS_APP_SECRET." : /app.?key/i.test(text) ? " Revisa ALIEXPRESS_APP_KEY." : /permission|access/i.test(text) ? " Puede que AliExpress no haya aprobado todavía la aplicación." : "";
    return { state: "error", detail: text + hint };
  }
}

/** Pregunta a Awin qué tiendas nos han aceptado. De paso, el bot se entera al momento de las nuevas. */
export async function awinStatus(request: typeof fetch = fetch): Promise<StoreStatus> {
  const cred = awinCredentials();
  if (!cred) {
    const names = missing(AWIN);
    return names.length ? { state: "off", detail: `Falta en Vercel: ${list.format(names)}` } : { state: "error", detail: "AWIN_PUBLISHER_ID debe ser solo el número de afiliado." };
  }
  try {
    const stores = await refreshAwinStores(cred, request);
    if (!stores.length) return { state: "error", detail: "Awin acepta la clave, pero todavía no te ha aceptado ninguna tienda." };
    const names = stores.slice(0, SHOWN).map((s) => s.name);
    const rest = stores.length - names.length;
    return { state: "ok", detail: `${stores.length === 1 ? "1 tienda aceptada" : `${stores.length} tiendas aceptadas`}: ${rest ? `${names.join(", ")} y ${rest} más` : list.format(names)}.` };
  } catch (e) {
    const text = reason(e, AWIN);
    return { state: "error", detail: text + (/\b401\b/.test(text) ? " Revisa AWIN_API_TOKEN." : /\b40[34]\b/.test(text) ? " Revisa AWIN_PUBLISHER_ID." : "") };
  }
}
