/** Conexión del bot: decirle a Telegram a qué dirección enviar los mensajes. */
import "server-only";
import { site } from "../site";
import { telegramConfig, WEBHOOK_PATH } from "./config";
import { ALLOWED_UPDATES } from "./update";

export const webhookUrl = () => `${site.url}${WEBHOOK_PATH}`;

type ApiResult<T> = { ok: true; result: T } | { ok: false; description: string };

/** La dirección lleva la clave del bot, así que un error de red nunca se copia tal cual. */
async function call<T>(token: string, method: string, body?: object): Promise<ApiResult<T>> {
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body ?? {}),
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });
    const data = (await res.json()) as { ok?: boolean; result?: T; description?: string };
    if (data.ok) return { ok: true, result: data.result as T };
    return { ok: false, description: res.status === 401 || res.status === 404 ? "Telegram no reconoce la clave del bot" : (data.description ?? `Telegram ha respondido ${res.status}`).replaceAll(token, "(clave oculta)") };
  } catch {
    return { ok: false, description: "Telegram no responde" };
  }
}

export interface BotStatus {
  /** Variables que faltan en Vercel, o que no tienen un valor válido. */
  missing: string[];
  username: string | null;
  connected: boolean;
  pending: number;
  /** Último fallo al entregar un mensaje, según Telegram. */
  problem: string | null;
}

export async function botStatus(): Promise<BotStatus> {
  const { botToken, webhookSecret, databaseUrl } = telegramConfig();
  const missing = [!botToken && "TELEGRAM_BOT_TOKEN", !webhookSecret && "TELEGRAM_WEBHOOK_SECRET", !databaseUrl && "AUTOMATION_DATABASE_URL"].filter((v) => v !== false);
  const status: BotStatus = { missing, username: null, connected: false, pending: 0, problem: null };
  if (!botToken) return status;
  const [me, hook] = await Promise.all([
    call<{ username?: string }>(botToken, "getMe"),
    call<{ url?: string; pending_update_count?: number; last_error_message?: string; last_error_date?: number }>(botToken, "getWebhookInfo"),
  ]);
  if (!me.ok) return { ...status, problem: me.description };
  if (!hook.ok) return { ...status, username: me.result.username ?? null, problem: hook.description };
  const { url, pending_update_count = 0, last_error_message, last_error_date = 0 } = hook.result;
  const recent = Date.now() / 1000 - last_error_date < 24 * 3600;
  return {
    missing,
    username: me.result.username ?? null,
    connected: url === webhookUrl(),
    pending: pending_update_count,
    problem: url && url !== webhookUrl() ? "El bot está conectado a otra dirección" : recent ? (last_error_message ?? null) : null,
  };
}

/** `max_connections: 1`: los mensajes llegan de uno en uno y en orden. */
export async function connectBot(): Promise<ApiResult<boolean>> {
  const { botToken, webhookSecret, databaseUrl } = telegramConfig();
  if (!botToken || !webhookSecret || !databaseUrl) return { ok: false, description: "Faltan claves en Vercel" };
  if (!webhookUrl().startsWith("https://")) return { ok: false, description: "Telegram solo admite una dirección https" };
  return call<boolean>(botToken, "setWebhook", { url: webhookUrl(), secret_token: webhookSecret, allowed_updates: ALLOWED_UPDATES, max_connections: 1 });
}

export async function disconnectBot(): Promise<ApiResult<boolean>> {
  const { botToken } = telegramConfig();
  return botToken ? call<boolean>(botToken, "deleteWebhook") : { ok: false, description: "Falta la clave del bot en Vercel" };
}
