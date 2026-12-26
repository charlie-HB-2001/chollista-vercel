import { revalidateTag } from "next/cache";
import { after } from "next/server";
import { alertDeps, botMemory } from "@/lib/telegram/alert-deps";
import { checkBot } from "@/lib/telegram/alerts";
import { personalAllowance } from "@/lib/telegram/allowance";
import { CATALOG_TAG } from "@/lib/catalog/public";
import { botUsername, isGroupAdmin, sendReply } from "@/lib/telegram/bot";
import { botCatalog } from "@/lib/telegram/catalog";
import { telegramConfig } from "@/lib/telegram/config";
import { processPending } from "@/lib/telegram/process";
import { describeSent, takeNote } from "@/lib/telegram/journal";
import { openQueue, type Queue } from "@/lib/telegram/queue";
import type { Reply } from "@/lib/telegram/replies";
import { receiveUpdate } from "@/lib/telegram/webhook";

let queue: Queue | null = null;

const refreshCatalog = () => revalidateTag(CATALOG_TAG, { expire: 0 });

/** Dirección a la que Telegram envía los mensajes de canales y grupos. Ver docs/AUTOMATIZACION.md. */
export async function POST(request: Request): Promise<Response> {
  const { botToken, webhookSecret, databaseUrl } = telegramConfig();
  if (!webhookSecret || !databaseUrl) return new Response(null, { status: 404 });
  const getQueue = () => (queue ??= openQueue(databaseUrl));
  // Después de atender a Telegram: anotar no puede retrasar la respuesta.
  const note = (message: string) => after(() => takeNote(message, botMemory(), (m) => getQueue().logActivity(m)));
  const reply: Reply = async (to, text, options) => {
    const problem = await sendReply(to, text, options);
    if (!problem) return note(describeSent(to.chatId, text));
    console.error(`[telegram] No se ha podido contestar: ${problem}`);
    // En privado suele ser que esa persona ha bloqueado al bot: no es un fallo que haya que mirar.
    if (to.chatId > 0) return;
    // Que no se pueda anotar tampoco debe hacer que Telegram repita el aviso.
    await getQueue().logError(`El bot no ha podido contestar: ${problem}`).catch(() => {});
  };
  const response = await receiveUpdate(request, {
    secret: webhookSecret,
    queue: getQueue,
    onPending: (q) =>
      after(async () => {
        try {
          await processPending(q, { reply, onPublished: refreshCatalog });
        } catch (e) {
          // El mensaje ya está guardado: se analizará con el siguiente aviso.
          console.error(`[telegram] Análisis pendiente: ${e instanceof Error ? e.message : "error desconocido"}`);
        }
      }),
    onReceived: note,
    onRetired: refreshCatalog,
    onPublished: refreshCatalog,
    botId: Number.parseInt(botToken ?? "", 10) || null,
    reply,
    allowance: personalAllowance(botMemory(), webhookSecret, isGroupAdmin),
    catalog: botCatalog,
    username: botUsername,
    isAdmin: isGroupAdmin,
  });
  // También si no se ha podido guardar: es justo cuando hay que avisar.
  if (response.status === 200 || response.status === 500) after(() => checkBot(alertDeps(getQueue())).catch((e) => console.error(`[telegram] No se ha podido comprobar el bot: ${e instanceof Error ? e.message : "error desconocido"}`)));
  return response;
}
