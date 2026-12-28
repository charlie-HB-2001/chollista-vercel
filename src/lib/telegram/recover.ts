/**
 * Añade los productos de los mensajes que rechazó el límite diario, que ya no existe (migración 0014).
 * De esos mensajes solo se guardó el número, así que hay que volver a leerlos en Telegram.
 */
import { handleGroupMessage, type GroupDeps } from "./group";
import { listReply, type ReplyTarget } from "./replies";
import { parseTelegramUpdate } from "./update";

export interface LimitedMessage extends ReplyTarget {
  updateId: number;
}

export interface RecoverDeps extends Pick<GroupDeps, "publish" | "onUnknown" | "onPublished"> {
  take(): Promise<LimitedMessage[]>;
  /** El mensaje tal como lo describe Telegram; null si ya no se puede leer. */
  reread(m: ReplyTarget): Promise<object | null>;
  /** Escribe en el grupo; devuelve el motivo si no se puede. */
  send(chatId: number, text: string): Promise<string | null>;
  log(message: string): Promise<void>;
}

/** Contesta una sola vez por grupo, con todo lo añadido. */
export async function recoverLimited(deps: RecoverDeps): Promise<void> {
  const added = new Map<number, { name: string; slug: string }[]>();
  let failed = 0;
  for (const m of await deps.take()) {
    try {
      const original = await deps.reread(m);
      // Quien figura como autor de la copia es el bot, y a los bots no se les hace caso. El aviso original
      // ya está anotado: con su número en negativo no parece repetido.
      const update = original && parseTelegramUpdate({ update_id: -m.updateId, message: { ...original, message_id: m.messageId, from: undefined } });
      if (!update || update.kind !== "group") throw new Error("Telegram no deja leer el mensaje");
      await handleGroupMessage(update, {
        active: async () => true,
        reply: async () => {},
        onUnknown: deps.onUnknown,
        onPublished: deps.onPublished,
        publish: async (message, product) => {
          const result = await deps.publish(message, product);
          if (result.outcome === "published") added.set(m.chatId, [...(added.get(m.chatId) ?? []), { name: result.name!, slug: result.slug! }]);
          // La búsqueda de nombres saca de las anotaciones los productos que esperan uno.
          if (result.outcome === "needs_name") await deps.log(`Mensaje recuperado sin nombre (ref. ${product.asin})`);
          return result;
        },
      });
    } catch (e) {
      failed++;
      console.error(`[telegram] No se ha podido recuperar un mensaje: ${e instanceof Error ? e.message : "error desconocido"}`);
    }
  }
  if (failed) await deps.log(`No se han podido recuperar ${failed} mensajes que rechazó el límite diario`);
  for (const [chatId, items] of added) {
    const problem = await deps.send(chatId, listReply("Añadidos a Chollista, de los que antes no cabían", items));
    if (problem) await deps.log(`El bot no ha podido contestar: ${problem}`);
  }
}
