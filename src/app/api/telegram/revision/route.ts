import { revalidateTag } from "next/cache";
import { CATALOG_TAG } from "@/lib/catalog/public";
import { alertDeps } from "@/lib/telegram/alert-deps";
import { checkBot } from "@/lib/telegram/alerts";
import { rereadMessage, sendToGroup } from "@/lib/telegram/bot";
import { botCatalog } from "@/lib/telegram/catalog";
import { telegramConfig } from "@/lib/telegram/config";
import { sendDigests } from "@/lib/telegram/digest";
import { processPending } from "@/lib/telegram/process";
import { openQueue, type Queue } from "@/lib/telegram/queue";
import { recoverLimited } from "@/lib/telegram/recover";

/** Segundos. Recuperar mensajes son varias llamadas a Telegram por cada uno. */
export const maxDuration = 60;

let queue: Queue | null = null;
let last = 0;

const madridHour = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Madrid", hour: "2-digit", hourCycle: "h23" });

/**
 * Revisión diaria (vercel.json): si no llega ningún mensaje, nada más despertaría al bot. También manda el resumen a los grupos que lo tengan activado.
 * Cualquiera puede abrir esta dirección, así que no devuelve nada y no hace nada si se repite.
 */
export async function GET(): Promise<Response> {
  const { botToken, webhookSecret, databaseUrl } = telegramConfig();
  if (!botToken || !webhookSecret || !databaseUrl) return new Response(null, { status: 404 });
  if (Date.now() - last > 10 * 60_000) {
    last = Date.now();
    const q = (queue ??= openQueue(databaseUrl));
    // Los productos cuyo nombre se averigua después se publican desde la base de datos: sin esto, la web tardaría en enseñarlos.
    revalidateTag(CATALOG_TAG, { expire: 0 });
    await recoverLimited({
      take: () => q.takeLimited(),
      reread: rereadMessage,
      publish: (m, p) => q.publishGroupProduct(m, p),
      onPublished: () => revalidateTag(CATALOG_TAG, { expire: 0 }),
      onUnknown: async () => {},
      send: sendToGroup,
      log: (message) => q.logError(message),
    }).catch((e) => console.error(`[telegram] No se han podido recuperar mensajes: ${e instanceof Error ? e.message : "error desconocido"}`));
    // Lo que se quedó a medias se intenta otra vez antes de dar por hecho que está atascado.
    const prepare = () => processPending(q, { reply: async () => {}, onPublished: () => revalidateTag(CATALOG_TAG, { expire: 0 }) }).then(() => {}, () => {});
    await checkBot(alertDeps(q), prepare).catch((e) => console.error(`[telegram] No se ha podido revisar el bot: ${e instanceof Error ? e.message : "error desconocido"}`));
    await sendDigests({
      hour: () => Number(madridHour.format(new Date())),
      due: () => q.dueDigests(),
      claim: (chatId) => q.claimDigest(chatId),
      catalog: botCatalog,
      send: sendToGroup,
      log: (message) => q.logError(message),
    }).catch((e) => console.error(`[telegram] No se ha podido enviar el resumen: ${e instanceof Error ? e.message : "error desconocido"}`));
  }
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
