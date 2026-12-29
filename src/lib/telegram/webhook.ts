import { createHash, timingSafeEqual } from "node:crypto";
import { explainDatabaseError } from "./diagnosis";
import type { BotProduct } from "./catalog";
import { handleGroupCommand, handlePrivateMessage, knownCommand } from "./commands";
import { handleGroupMessage } from "./group";
import { adminCommand, handleCorrection } from "./moderation";
import { describeReceived } from "./journal";
import type { Queue } from "./queue";
import type { Reply } from "./replies";
import { readOffer } from "./store-link";
import { addFromPrivate } from "./private";
import { parseTelegramUpdate } from "./update";

const MAX_BODY = 256 * 1024;
const digest = (s: string) => createHash("sha256").update(s).digest();

/** Lee el cuerpo sin pasar del límite, aunque la cabecera mienta sobre su tamaño. */
async function readBody(request: Request): Promise<string | null> {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = request.body?.getReader();
  for (let part = await reader?.read(); part && !part.done; part = await reader?.read()) {
    size += part.value.byteLength;
    if (size > MAX_BODY) {
      await reader?.cancel();
      return null;
    }
    chunks.push(part.value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

export interface WebhookDeps {
  secret: string;
  queue: () => Queue;
  /** Hay mensajes guardados por analizar. */
  onPending: (queue: Queue) => void;
  /** Una edición ha retirado un chollo publicado: la web tiene que dejar de enseñarlo. */
  onRetired: () => void;
  /** Ha llegado algo para el bot, de un grupo autorizado o en privado. */
  onReceived: (what: string) => void;
  /** Número de este bot, para reconocer las respuestas a sus mensajes. */
  botId: number | null;
  /** Un grupo ha publicado un producto. */
  onPublished: () => void;
  reply: Reply;
  /** Productos que enseña la web, para contestar a las consultas. */
  catalog: () => Promise<BotProduct[]>;
  /** Nombre del bot, sin la @. */
  username: () => Promise<string | null>;
  /** Si una persona administra el grupo; null si Telegram no lo dice. */
  isAdmin: (chatId: number, userId: number) => Promise<boolean | null>;
  /** Si una persona está en el grupo; null si Telegram no lo dice. */
  isMember: (chatId: number, userId: number) => Promise<boolean | null>;
}

/**
 * Recibe un aviso de Telegram. Responde 200 a lo que se guarda, se ignora o ya se
 * tenía, y 500 solo si no se ha podido guardar, para que Telegram lo reintente.
 */
export async function receiveUpdate(request: Request, deps: WebhookDeps): Promise<Response> {
  const reply = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });
  const given = request.headers.get("x-telegram-bot-api-secret-token") ?? "";
  if (!timingSafeEqual(digest(given), digest(deps.secret))) return reply(401);

  const body = await readBody(request);
  if (body === null) return reply(413);
  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    return reply(400);
  }

  const update = parseTelegramUpdate(json, deps.botId);
  if (update.kind === "ignored") return reply(200);
  // En un álbum, Telegram envía cada foto aparte y solo una lleva el texto.
  if (update.kind === "post" && !update.text.trim() && update.links.length === 0) return reply(200);

  try {
    // Lo que comparten el grupo y el chat privado para añadir productos.
    const publishing = (queue: Queue) => ({
      publish: queue.publishGroupProduct,
      offers: { read: readOffer, publish: queue.publishGroupOffer },
      reply: deps.reply,
      onPublished: deps.onPublished,
      // Es solo una nota: si falla (o falta la migración 0009), el mensaje se atiende igual.
      onUnknown: async (links: string[], groupId: number) => {
        for (const host of new Set(links.map((l) => new URL(l).hostname))) await queue.reportUnknownLink(groupId, host).catch(() => {});
      },
    });
    if (update.kind === "private") {
      deps.onReceived(describeReceived(update)!);
      // Las consultas no necesitan la base de datos de la automatización: solo leen lo que ya es público.
      if (update.links.length > 0) {
        const queue = deps.queue();
        const added = await addFromPrivate(update, { ...publishing(queue), groups: async () => (await queue.alertState()).groupIds, active: queue.groupIsActive, isMember: deps.isMember });
        if (added) return reply(200);
      }
      await handlePrivateMessage(update, deps);
      return reply(200);
    }
    const queue = deps.queue();
    if (update.kind === "move") {
      await queue.moveGroup(update);
      return reply(200);
    }
    if (update.kind === "group") {
      // Se necesita en varios pasos, pero basta con preguntarlo una vez por mensaje.
      let asked: Promise<boolean> | null = null;
      const isActive = () => (asked ??= queue.groupIsActive(update.chatId));
      const received = describeReceived(update);
      if (received && (await isActive())) deps.onReceived(received);
      // Una orden corregida no se repite: la primera ya tuvo respuesta.
      if (update.edited && update.command) return reply(200);
      const command = update.links.length === 0 ? await knownCommand(update.command, deps) : null;
      if (command) {
        if (await isActive()) await handleGroupCommand(update, command, update.command!.args, deps);
        return reply(200);
      }
      const correction = await adminCommand(update.command, deps);
      if (correction) {
        if (await isActive()) await handleCorrection(update, correction, { isAdmin: deps.isAdmin, reply: deps.reply, onChanged: deps.onPublished, correct: (c) => queue.correctGroupProduct(update.chatId, c) });
        return reply(200);
      }
      await handleGroupMessage(update, { ...publishing(queue), active: isActive });
      return reply(200);
    }
    if (update.kind === "membership") {
      await queue.membership(update);
      return reply(200);
    }
    const result = await queue.ingest(update);
    if (result === "updated") deps.onRetired();
    if (result !== "unauthorized") deps.onPending(queue);
    return reply(200);
  } catch (e) {
    console.error(`[telegram] No se ha podido guardar un aviso: ${explainDatabaseError(e)} (${e instanceof Error ? e.message : "error desconocido"})`);
    return reply(500);
  }
}
