/** Conexión del bot: decirle a Telegram a qué dirección enviar los mensajes. */
import "server-only";
import { cache } from "react";
import { site } from "../site";
import { ADMIN_COMMANDS, COMMANDS } from "./commands";
import { telegramConfig, WEBHOOK_PATH } from "./config";
import { databaseUrlProblem, explainDatabaseError, projectRef } from "./diagnosis";
import { openQueue } from "./queue";
import type { ReplyOptions, ReplyTarget } from "./replies";
import { ALLOWED_UPDATES } from "./update";

export const webhookUrl = () => `${site.url}${WEBHOOK_PATH}`;

type ApiResult<T> = { ok: true; result: T } | { ok: false; description: string; /** Segundos que pide esperar Telegram antes de repetirlo. */ retryAfter?: number };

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
    const data = (await res.json()) as { ok?: boolean; result?: T; description?: string; parameters?: { retry_after?: number } };
    if (data.ok) return { ok: true, result: data.result as T };
    return { ok: false, description: res.status === 401 || res.status === 404 ? "Telegram no reconoce la clave del bot" : (data.description ?? `Telegram ha respondido ${res.status}`).replaceAll(token, "(clave oculta)"), ...(res.status === 429 && { retryAfter: data.parameters?.retry_after ?? 1 }) };
  } catch {
    return { ok: false, description: "Telegram no responde" };
  }
}

/**
 * Lo máximo que se espera para repetir una respuesta. En un grupo solo caben 20 mensajes por minuto: con muchos
 * enlaces seguidos Telegram pide esperar unos 40 segundos. Los avisos llegan de uno en uno, así que los demás
 * esperan su turno en Telegram y no se pierden. Tiene que caber en el `maxDuration` de la ruta que recibe los avisos.
 */
const MAX_WAIT_SECONDS = 45;

/**
 * Contesta a un mensaje. Devuelve el motivo si no se puede. Solo se repite, una vez, si Telegram dice que
 * no lo ha enviado por ir demasiado deprisa: con cualquier otro fallo podría salir dos veces.
 */
export async function sendReply(to: ReplyTarget, text: string, { noPreview }: ReplyOptions = {}): Promise<string | null> {
  const { botToken } = telegramConfig();
  if (!botToken) return "Falta la clave del bot en Vercel";
  const send = () => call(botToken, "sendMessage", {
    chat_id: to.chatId,
    text,
    reply_parameters: { message_id: to.messageId, allow_sending_without_reply: true },
    ...(noPreview && { link_preview_options: { is_disabled: true } }),
  });
  let result = await send();
  const wait = result.ok ? undefined : result.retryAfter;
  if (wait && wait <= MAX_WAIT_SECONDS) {
    await new Promise((resolve) => setTimeout(resolve, wait * 1000));
    result = await send();
  }
  return result.ok ? null : result.description;
}

let username: string | null = null;
/** Nombre del bot, sin la @. No cambia: se pregunta una vez. */
export async function botUsername(): Promise<string | null> {
  const { botToken } = telegramConfig();
  if (!username && botToken) {
    const me = await call<{ username?: string }>(botToken, "getMe");
    username = me.ok ? (me.result.username ?? null) : null;
  }
  return username;
}

/** Si una persona administra un grupo; null si Telegram no lo dice. */
export async function isGroupAdmin(chatId: number, userId: number): Promise<boolean | null> {
  const { botToken } = telegramConfig();
  const member = botToken ? await call<{ status?: string }>(botToken, "getChatMember", { chat_id: chatId, user_id: userId }) : null;
  return member?.ok ? member.result.status === "creator" || member.result.status === "administrator" : null;
}

/** Si una persona está en un grupo; null si Telegram no lo dice. */
export async function isGroupMember(chatId: number, userId: number): Promise<boolean | null> {
  const { botToken } = telegramConfig();
  const member = botToken ? await call<{ status?: string; is_member?: boolean }>(botToken, "getChatMember", { chat_id: chatId, user_id: userId }) : null;
  if (!member?.ok) return null;
  const { status = "", is_member } = member.result;
  return ["creator", "administrator", "member"].includes(status) || (status === "restricted" && is_member === true);
}

/** Personas que administran un grupo, sin los bots. Vacío si Telegram no lo dice. */
export async function groupAdmins(chatId: number): Promise<number[]> {
  const { botToken } = telegramConfig();
  const list = botToken ? await call<{ user?: { id?: number; is_bot?: boolean } }[]>(botToken, "getChatAdministrators", { chat_id: chatId }) : null;
  return list?.ok && Array.isArray(list.result) ? list.result.flatMap(({ user }) => (user?.id && !user.is_bot ? [user.id] : [])) : [];
}

/** Escribe en un grupo sin contestar a nadie y sin sonido. Devuelve el motivo si no se puede. */
export async function sendToGroup(chatId: number, text: string): Promise<string | null> {
  const { botToken } = telegramConfig();
  if (!botToken) return "Falta la clave del bot en Vercel";
  const result = await call(botToken, "sendMessage", { chat_id: chatId, text, disable_notification: true, link_preview_options: { is_disabled: true } });
  return result.ok ? null : result.description;
}

/**
 * Vuelve a leer un mensaje antiguo de un grupo; null si no se puede. Telegram no deja pedirlo sin más:
 * hay que reenviarlo, y la copia se borra en cuanto se ha leído.
 */
export async function rereadMessage({ chatId, messageId }: ReplyTarget): Promise<object | null> {
  const { botToken } = telegramConfig();
  if (!botToken) return null;
  const copy = await call<{ message_id: number }>(botToken, "forwardMessage", { chat_id: chatId, from_chat_id: chatId, message_id: messageId, disable_notification: true });
  if (!copy.ok) return null;
  await call(botToken, "deleteMessage", { chat_id: chatId, message_id: copy.result.message_id });
  return copy.result;
}

/** Escribe a una persona. Telegram solo lo permite si ha abierto antes el chat del bot. */
export async function sendPrivate(userId: number, text: string): Promise<boolean> {
  const { botToken } = telegramConfig();
  return !!botToken && (await call(botToken, "sendMessage", { chat_id: userId, text, link_preview_options: { is_disabled: true } })).ok;
}

/** Órdenes que enseña Telegram al escribir «/», según quién escriba. En los canales no se usan. */
const COMMAND_LISTS = [
  { scope: { type: "all_group_chats" }, commands: COMMANDS },
  { scope: { type: "all_private_chats" }, commands: COMMANDS },
  { scope: { type: "all_chat_administrators" }, commands: [...COMMANDS, ...ADMIN_COMMANDS] },
] as const;
/** La lista más completa: si le falta alguna, el bot se conectó con una versión anterior. */
const FULL_LIST = COMMAND_LISTS[2];

/** Por qué no se pueden guardar los mensajes; null si la base de datos está lista. */
export const databaseProblem = cache(async (): Promise<string | null> => {
  const { databaseUrl } = telegramConfig();
  if (!databaseUrl) return "Falta AUTOMATION_DATABASE_URL en Vercel";
  const inUrl = databaseUrlProblem(databaseUrl, projectRef(process.env.NEXT_PUBLIC_SUPABASE_URL));
  if (inUrl) return inUrl;
  try {
    await openQueue(databaseUrl).check();
    return null;
  } catch (e) {
    return explainDatabaseError(e);
  }
});

export interface BotStatus {
  /** Variables que faltan en Vercel, o que no tienen un valor válido. */
  missing: string[];
  username: string | null;
  connected: boolean;
  /** Está conectado con una versión anterior: le faltan avisos u órdenes y hay que volver a conectarlo. */
  outdated: boolean;
  pending: number;
  /** Último fallo al entregar un mensaje, según Telegram. */
  problem: string | null;
  /** Por qué no se pueden guardar los mensajes; null si todo va bien o falta la variable. */
  database: string | null;
}

type WebhookInfo = { url?: string; pending_update_count?: number; last_error_message?: string; last_error_date?: number; allowed_updates?: string[] };

/** Qué falla ahora mismo al entregar los mensajes; null si nada. Desconectado a propósito no es una avería. */
export async function connectionProblem(): Promise<string | null> {
  const { botToken } = telegramConfig();
  const hook = botToken ? await call<WebhookInfo>(botToken, "getWebhookInfo") : null;
  if (!hook?.ok) return null;
  const { url, pending_update_count: pending = 0, last_error_message, last_error_date = 0 } = hook.result;
  if (url && url !== webhookUrl()) return "Está conectado a otra dirección, así que los mensajes no llegan a Chollista";
  if (pending === 0 || Date.now() / 1000 - last_error_date > 3600) return null;
  return `Telegram no consigue entregar ${pending === 1 ? "un mensaje" : `${pending} mensajes`}${last_error_message ? `: ${last_error_message}` : ""}`;
}

export async function botStatus(): Promise<BotStatus> {
  const { botToken, webhookSecret, databaseUrl } = telegramConfig();
  const missing = [!botToken && "TELEGRAM_BOT_TOKEN", !webhookSecret && "TELEGRAM_WEBHOOK_SECRET", !databaseUrl && "AUTOMATION_DATABASE_URL"].filter((v) => v !== false);
  const status: BotStatus = { missing, username: null, connected: false, outdated: false, pending: 0, problem: null, database: null };
  const [database, me, hook, commands] = await Promise.all([
    databaseUrl ? databaseProblem() : null,
    botToken ? call<{ username?: string }>(botToken, "getMe") : null,
    botToken ? call<WebhookInfo>(botToken, "getWebhookInfo") : null,
    botToken ? call<{ command: string }[]>(botToken, "getMyCommands", { scope: FULL_LIST.scope }) : null,
  ]);
  status.database = database;
  if (!me || !hook) return status;
  if (!me.ok) return { ...status, problem: me.description };
  if (!hook.ok) return { ...status, username: me.result.username ?? null, problem: hook.description };
  const { url, pending_update_count = 0, last_error_message, last_error_date = 0, allowed_updates = [] } = hook.result;
  const noCommands = commands?.ok === true && Array.isArray(commands.result) && FULL_LIST.commands.some((c) => !commands.result.some((r) => r.command === c.command));
  const recent = Date.now() / 1000 - last_error_date < 24 * 3600;
  return {
    ...status,
    username: me.result.username ?? null,
    connected: url === webhookUrl(),
    outdated: url === webhookUrl() && (noCommands || ALLOWED_UPDATES.some((u) => !allowed_updates.includes(u))),
    pending: pending_update_count,
    problem: url && url !== webhookUrl() ? "El bot está conectado a otra dirección" : recent ? (last_error_message ?? null) : null,
  };
}

/** `max_connections: 1`: los mensajes llegan de uno en uno y en orden. */
export async function connectBot(): Promise<ApiResult<boolean>> {
  const { botToken, webhookSecret, databaseUrl } = telegramConfig();
  if (!botToken || !webhookSecret || !databaseUrl) return { ok: false, description: "Faltan claves en Vercel" };
  if (!webhookUrl().startsWith("https://")) return { ok: false, description: "Telegram solo admite una dirección https" };
  // Sin base de datos, Telegram descartaría los mensajes a las 24 horas.
  const problem = await databaseProblem();
  if (problem) return { ok: false, description: problem };
  const connected = await call<boolean>(botToken, "setWebhook", { url: webhookUrl(), secret_token: webhookSecret, allowed_updates: ALLOWED_UPDATES, max_connections: 1 });
  // Sin la lista de órdenes el bot funciona igual: solo dejan de sugerirse. El panel avisa y se puede repetir.
  if (connected.ok) await Promise.all(COMMAND_LISTS.map((list) => call(botToken, "setMyCommands", list)));
  return connected;
}

export async function disconnectBot(): Promise<ApiResult<boolean>> {
  const { botToken } = telegramConfig();
  return botToken ? call<boolean>(botToken, "deleteWebhook") : { ok: false, description: "Falta la clave del bot en Vercel" };
}
