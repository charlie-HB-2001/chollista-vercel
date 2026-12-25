/**
 * Lectura de los avisos («updates») que envía Telegram Bot API.
 *
 * Los recibe src/app/api/telegram: ver docs/AUTOMATIZACION.md.
 * Un aviso llega de fuera, así que se valida campo a campo y solo se conserva lo
 * necesario. No se guarda la firma del autor ni ningún otro dato de personas.
 */
import { namedPage } from "./group-rules";
import { textByLink, type LinkSpan } from "./link-text";
import { askedProduct } from "./replies";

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

/** Mensaje de un grupo. No incluye a quien lo escribe, y nada de esto se guarda: ver group.ts. */
export interface GroupMessage {
  kind: "group";
  updateId: number;
  chatId: number;
  messageId: number;
  text: string;
  links: string[];
  /** Texto que acompaña a cada enlace, en el mismo orden: de ahí sale el nombre cuando hay varios productos. */
  linkTexts: string[];
  /** Si contesta a un mensaje de este mismo bot, el texto de ese mensaje. */
  replyToBot: string | null;
}

/** Telegram ha cambiado el número de un grupo al ampliarlo. */
export interface GroupMove {
  kind: "move";
  from: number;
  to: number;
}

/** El bot entra o sale de un canal o de un grupo. */
export interface BotMembership {
  kind: "membership";
  updateId: number;
  chatId: number;
  channelName: string;
  isMember: boolean;
  isGroup: boolean;
}

export type TelegramUpdate = ChannelPost | BotMembership | GroupMessage | GroupMove | { kind: "ignored" };

/** Tipos de aviso que hay que pedir en setWebhook (allowed_updates). */
export const ALLOWED_UPDATES = ["channel_post", "edited_channel_post", "my_chat_member", "message"] as const;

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

function findLinks(message: Json, text: string): LinkSpan[] {
  const found: LinkSpan[] = [];
  for (const raw of list(message.entities ?? message.caption_entities)) {
    const entity = object(raw);
    // Telegram mide las posiciones en unidades UTF-16, igual que JavaScript.
    const start = integer(entity?.offset) ?? 0;
    const end = start + (integer(entity?.length) ?? 0);
    if (entity?.type === "text_link") found.push({ url: string(entity.url), start, end });
    if (entity?.type === "url") {
      const url = text.slice(start, end);
      found.push({ url: /^https?:\/\//i.test(url) ? url : `https://${url}`, start, end });
    }
  }
  for (const row of list(object(message.reply_markup)?.inline_keyboard)) {
    // Un botón no está en el texto: su sitio es el final.
    for (const button of list(row)) found.push({ url: string(object(button)?.url), start: text.length, end: text.length });
  }
  const seen = new Set<string>();
  return found
    .map((l) => ({ ...l, url: withoutNull(l.url) }))
    .filter(({ url }) => url.length <= MAX_URL && /^https?:\/\/./i.test(url) && !seen.has(url) && seen.add(url))
    .slice(0, MAX_LINKS);
}

function isoDate(seconds: number): string | null {
  const date = new Date(seconds * 1000);
  return seconds > 0 && !Number.isNaN(date.getTime()) ? date.toISOString() : null;
}

const isGroupChat = (chat: Json | null) => chat?.type === "group" || chat?.type === "supergroup";

function parseGroupMessage(message: Json, updateId: number, botId: number | null): GroupMessage | GroupMove | null {
  const chat = object(message.chat);
  const chatId = integer(chat?.id);
  const messageId = integer(message.message_id);
  if (!chat || !isGroupChat(chat) || chatId === null || messageId === null) return null;
  const to = integer(message.migrate_to_chat_id);
  if (to !== null) return { kind: "move", from: chatId, to };
  if (object(message.from)?.is_bot === true && !object(message.sender_chat)) return null;
  const text = (string(message.text) || string(message.caption)).slice(0, MAX_TEXT);
  const answered = object(message.reply_to_message);
  const isOwn = botId !== null && integer(object(answered?.from)?.id) === botId;
  const links = findLinks(message, text);
  return {
    kind: "group",
    updateId,
    chatId,
    messageId,
    text: withoutNull(text),
    links: links.map((l) => l.url),
    linkTexts: textByLink(text, links).map(withoutNull),
    replyToBot: isOwn ? string(answered?.text) : null,
  };
}

/**
 * Devuelve `ignored` para los chats privados y lo que no tenga el formato esperado.
 * `botId` es el número de este bot: sirve para reconocer las respuestas a sus mensajes.
 */
export function parseTelegramUpdate(input: unknown, botId: number | null = null): TelegramUpdate {
  const ignored = { kind: "ignored" } as const;
  const update = object(input);
  const updateId = integer(update?.update_id);
  if (!update || updateId === null) return ignored;

  const inGroup = object(update.message);
  if (inGroup) return parseGroupMessage(inGroup, updateId, botId) ?? ignored;

  const membership = object(update.my_chat_member);
  const edit = object(update.edited_channel_post);
  const message = object(update.channel_post) ?? edit;
  const chat = object((membership ?? message)?.chat);
  const chatId = integer(chat?.id);
  const isGroup = membership !== null && isGroupChat(chat);
  if (!chat || chatId === null || (chat.type !== "channel" && !isGroup)) return ignored;

  if (membership) {
    const status = string(object(membership.new_chat_member)?.status);
    return { kind: "membership", updateId, chatId, channelName: withoutNull(string(chat.title)).slice(0, 255), isMember: status === "administrator" || status === "member", isGroup };
  }

  const messageId = integer(message?.message_id);
  const sentAt = isoDate(integer(edit ? edit.edit_date : message?.date) ?? 0);
  if (!message || messageId === null || sentAt === null) return ignored;
  const text = (string(message.text) || string(message.caption)).slice(0, MAX_TEXT);
  // Con el texto original: las posiciones de los enlaces cuentan todos los caracteres.
  const links = findLinks(message, text).map((l) => l.url);
  // En un canal solo escriben sus administradores: contestar a una pregunta del bot da nombre al producto.
  const asked = askedProduct(string(object(message.reply_to_message)?.text));
  if (asked && links.length === 0) links.push(namedPage(asked, text));
  return {
    kind: edit ? "edit" : "post",
    updateId,
    chatId,
    messageId,
    sentAt,
    text: withoutNull(text),
    links,
    forwarded: object(message.forward_origin) !== null,
  };
}
