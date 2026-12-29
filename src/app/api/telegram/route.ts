import { revalidateTag } from "next/cache";
import { alertDeps, botMemory } from "@/lib/telegram/alert-deps";
import { checkBot } from "@/lib/telegram/alerts";
import { CATALOG_TAG } from "@/lib/catalog/public";
import { botUsername, isGroupAdmin, isGroupMember, sendReply } from "@/lib/telegram/bot";
import { botCatalog } from "@/lib/telegram/catalog";
import { telegramConfig } from "@/lib/telegram/config";
import { processPending } from "@/lib/telegram/process";
import { describeSent, pendingNames, takeNotes } from "@/lib/telegram/journal";
import { openQueue, type Queue } from "@/lib/telegram/queue";
import type { Reply } from "@/lib/telegram/replies";
import { receiveUpdate } from "@/lib/telegram/webhook";

/** Segundos. Deja sitio a la espera de sendReply. */
export const maxDuration = 60;

let queue: Queue | null = null;

const refreshCatalog = () => revalidateTag(CATALOG_TAG, { expire: 0 });

/** Dirección a la que Telegram envía los mensajes de canales y grupos. Ver docs/AUTOMATIZACION.md. */
export async function POST(request: Request): Promise<Response> {
  const { botToken, webhookSecret, databaseUrl } = telegramConfig();
  if (!webhookSecret || !databaseUrl) return new Response(null, { status: 404 });
  const getQueue = () => (queue ??= openQueue(databaseUrl));
  // Todo se termina antes de responder a Telegram, que espera sin problema: quien ha escrito ya tiene su respuesta en el chat.
  // Lo que se deja para después (`after`) puede quedarse a medias y estropear la conexión del mensaje siguiente: ver connection.ts.
  const notes: string[] = [];
  const note = (message: string) => void notes.push(message);
  let pending: Queue | null = null;
  const reply: Reply = async (to, text, options) => {
    const problem = await sendReply(to, text, options);
    if (!problem) return note(describeSent(to.chatId, text));
    console.error(`[telegram] No se ha podido contestar: ${problem}`);
    // En privado suele ser que esa persona ha bloqueado al bot: no es un fallo que haya que mirar.
    // Los productos que esperan un nombre se anotan de todas formas, o se perderían.
    const waiting = pendingNames(text);
    if (to.chatId > 0) return waiting ? note(`Contestado en privado: sin entregar${waiting}`) : undefined;
    // Que no se pueda anotar tampoco debe hacer que Telegram repita el aviso.
    await getQueue().logError(`El bot no ha podido contestar: ${problem}${pendingNames(text)}`).catch(() => {});
  };
  const response = await receiveUpdate(request, {
    secret: webhookSecret,
    queue: getQueue,
    onPending: (q) => {
      pending = q;
    },
    onReceived: note,
    onRetired: refreshCatalog,
    onPublished: refreshCatalog,
    botId: Number.parseInt(botToken ?? "", 10) || null,
    reply,
    catalog: botCatalog,
    username: botUsername,
    isAdmin: isGroupAdmin,
    isMember: isGroupMember,
  });
  if (pending) {
    try {
      await processPending(pending, { reply, onPublished: refreshCatalog });
    } catch (e) {
      // El mensaje ya está guardado: se analizará con el siguiente aviso.
      console.error(`[telegram] Análisis pendiente: ${e instanceof Error ? e.message : "error desconocido"}`);
    }
  }
  await takeNotes(notes, botMemory(), (...all) => getQueue().logActivity(...all));
  // También si no se ha podido guardar: es justo cuando hay que avisar.
  if (response.status === 200 || response.status === 500) await checkBot(alertDeps(getQueue())).catch((e) => console.error(`[telegram] No se ha podido comprobar el bot: ${e instanceof Error ? e.message : "error desconocido"}`));
  return response;
}
