/**
 * Lectura de los avisos («updates») que envía Telegram Bot API.
 *
 * Los recibe src/app/api/telegram: ver docs/AUTOMATIZACION.md.
 * Un aviso llega de fuera, así que se valida campo a campo y solo se conserva lo
 * necesario. No se guarda la firma del autor ni ningún otro dato de personas.
 */
export interface ChannelPost {
  kind: "post" | "edit";
  updateId: number;
  chatId: number;
  messageId: number;
  /** Fecha de publicación o, si es una edición, de la edición. */
  sentAt: string; // ISO 8601
  text: string;
  /** Direcciones que contiene el mensaje, sin repetir y en orden de aparición. */
  links: string[];
  /** true si el mensaje se ha reenviado: el contenido puede ser de otra persona. */
  forwarded: boolean;
}

/** El bot entra o sale de un canal. */
export interface BotMembership {
  kind: "membership";
  updateId: number;
  chatId: number;
  channelName: string;
  isMember: boolean;
}

export type TelegramUpdate = ChannelPost | BotMembership | { kind: "ignored" };

/** Tipos de aviso que hay que pedir en setWebhook (allowed_updates). */
export const ALLOWED_UPDATES = ["channel_post", "edited_channel_post", "my_chat_member"] as const;

const MAX_TEXT = 4096; // máximo de un mensaje de Telegram
const MAX_LINKS = 20;
const MAX_URL = 2048;

type Json = Record<string, unknown>;
const object = (v: unknown): Json | null => (typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Json) : null);
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const string = (v: unknown): string => (typeof v === "string" ? v : "");
/** PostgreSQL no admite el carácter nulo: sin quitarlo, el aviso fallaría y Telegram lo repetiría sin fin. */
const withoutNull = (s: string) => s.replaceAll("\0", "");
const integer = (v: unknown): number | null => (Number.isSafeInteger(v) ? (v as number) : null);

function findLinks(message: Json, text: string): string[] {
  const found: string[] = [];
  for (const raw of list(message.entities ?? message.caption_entities)) {
    const entity = object(raw);
    if (entity?.type === "text_link") found.push(string(entity.url));
    if (entity?.type === "url") {
      // Telegram mide las posiciones en unidades UTF-16, igual que JavaScript.
      const offset = integer(entity.offset) ?? 0;
      const url = text.slice(offset, offset + (integer(entity.length) ?? 0));
      found.push(/^https?:\/\//i.test(url) ? url : `https://${url}`);
    }
  }
  for (const row of list(object(message.reply_markup)?.inline_keyboard)) {
    for (const button of list(row)) found.push(string(object(button)?.url));
  }
  return [...new Set(found.map(withoutNull).filter((u) => u.length <= MAX_URL && /^https?:\/\/./i.test(u)))].slice(0, MAX_LINKS);
}

function isoDate(seconds: number): string | null {
  const date = new Date(seconds * 1000);
  return seconds > 0 && !Number.isNaN(date.getTime()) ? date.toISOString() : null;
}

/** Devuelve `ignored` para todo lo que no sea un canal o no tenga el formato esperado. */
export function parseTelegramUpdate(input: unknown): TelegramUpdate {
  const ignored = { kind: "ignored" } as const;
  const update = object(input);
  const updateId = integer(update?.update_id);
  if (!update || updateId === null) return ignored;

  const membership = object(update.my_chat_member);
  const edit = object(update.edited_channel_post);
  const message = object(update.channel_post) ?? edit;
  const chat = object((membership ?? message)?.chat);
  const chatId = integer(chat?.id);
  if (chat?.type !== "channel" || chatId === null) return ignored;

  if (membership) {
    const status = string(object(membership.new_chat_member)?.status);
    return { kind: "membership", updateId, chatId, channelName: withoutNull(string(chat.title)).slice(0, 255), isMember: status === "administrator" || status === "member" };
  }

  const messageId = integer(message?.message_id);
  const sentAt = isoDate(integer(edit ? edit.edit_date : message?.date) ?? 0);
  if (!message || messageId === null || sentAt === null) return ignored;
  const text = (string(message.text) || string(message.caption)).slice(0, MAX_TEXT);
  return {
    kind: edit ? "edit" : "post",
    updateId,
    chatId,
    messageId,
    sentAt,
    text: withoutNull(text),
    // Con el texto original: las posiciones de los enlaces cuentan todos los caracteres.
    links: findLinks(message, text),
    forwarded: object(message.forward_origin) !== null,
  };
}
