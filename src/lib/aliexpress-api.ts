/**
 * Cliente de la API de afiliados de AliExpress (aliexpress.affiliate.*). Solo servidor.
 *
 * La firma, la dirección y las respuestas siguen lo que hacen python-aliexpress-api 3.1.0 (MIT) y ae_sdk 0.6.0:
 * la documentación oficial (open.aliexpress.com) exige entrar con una cuenta.
 */
import { createHmac } from "node:crypto";

const ENDPOINT = "https://api-sg.aliexpress.com/sync";
const TIMEOUT_MS = 8000;

export interface AliexpressCredentials {
  appKey: string;
  appSecret: string;
  trackingId: string;
}

export function aliexpressCredentials(): AliexpressCredentials | null {
  const appKey = process.env.ALIEXPRESS_APP_KEY?.trim();
  const appSecret = process.env.ALIEXPRESS_APP_SECRET?.trim();
  const trackingId = process.env.ALIEXPRESS_TRACKING_ID?.trim();
  return appKey && appSecret && trackingId ? { appKey, appSecret, trackingId } : null;
}

/** HMAC-SHA256, en mayúsculas, de los parámetros ordenados por nombre y pegados: clave1valor1clave2valor2… */
export function signParams(params: Record<string, string>, secret: string): string {
  const text = Object.keys(params).sort().map((k) => k + params[k]).join("");
  return createHmac("sha256", secret).update(text, "utf8").digest("hex").toUpperCase();
}

type Json = Record<string, unknown>;
const object = (v: unknown): Json => (typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Json) : {});

/** Llama a un método y devuelve `resp_result.result`. Lanza un error, sin claves, si AliExpress no lo da por bueno. */
export async function callAliexpress(method: string, args: Record<string, string>, cred: AliexpressCredentials, request: typeof fetch = fetch, now = Date.now()): Promise<Json> {
  const params: Record<string, string> = { ...args, method, app_key: cred.appKey, sign_method: "sha256", timestamp: String(now), format: "json", v: "2.0" };
  const response = await request(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
    body: new URLSearchParams({ ...params, sign: signParams(params, cred.appSecret) }).toString(),
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`AliExpress responde ${response.status}`);
  const body = object(await response.json());
  const failed = object(body.error_response);
  if (failed.code !== undefined) throw new Error(`AliExpress rechaza la petición: ${failed.code} ${failed.msg ?? ""}`.trim());
  const result = object(object(body[`${method.replaceAll(".", "_")}_response`]).resp_result);
  if (Number(result.resp_code) !== 200) throw new Error(`AliExpress no da el resultado: ${result.resp_code ?? "sin código"} ${result.resp_msg ?? ""}`.trim());
  return object(result.result);
}

export interface AliexpressProduct {
  id: string;
  title: string;
  /** Enlace de afiliado propio. */
  affiliateUrl: string;
}

/** Enlace de afiliado que se puede publicar, siempre por https; null si no es de los que da AliExpress. */
export function promotionLink(raw: unknown): string | null {
  if (typeof raw !== "string" || !URL.canParse(raw)) return null;
  const url = new URL(raw);
  if (url.hostname !== "s.click.aliexpress.com" || url.port || url.username) return null;
  url.protocol = "https:";
  return url.toString();
}

/** Título en español y enlace de afiliado de un producto; null si no está en el programa de afiliados. */
export async function aliexpressProduct(id: string, cred: AliexpressCredentials, request: typeof fetch = fetch): Promise<AliexpressProduct | null> {
  const args = { product_ids: id, target_language: "ES", target_currency: "EUR", country: "ES", tracking_id: cred.trackingId };
  const result = await callAliexpress("aliexpress.affiliate.productdetail.get", args, cred, request);
  const list = object(result.products).product;
  const found = object((Array.isArray(list) ? list : []).find((p) => String(object(p).product_id) === id));
  const affiliateUrl = promotionLink(found.promotion_link);
  return typeof found.product_title === "string" && affiliateUrl ? { id, title: found.product_title, affiliateUrl } : null;
}
