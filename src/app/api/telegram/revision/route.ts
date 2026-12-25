import { revalidateTag } from "next/cache";
import { after } from "next/server";
import { CATALOG_TAG } from "@/lib/catalog/public";
import { alertDeps } from "@/lib/telegram/alert-deps";
import { checkBot } from "@/lib/telegram/alerts";
import { telegramConfig } from "@/lib/telegram/config";
import { processPending } from "@/lib/telegram/process";
import { openQueue, type Queue } from "@/lib/telegram/queue";

let queue: Queue | null = null;
let last = 0;

/**
 * Revisión diaria (vercel.json): si no llega ningún mensaje, nada más despertaría al bot.
 * Cualquiera puede abrir esta dirección, así que no devuelve nada y no hace nada si se repite.
 */
export async function GET(): Promise<Response> {
  const { botToken, webhookSecret, databaseUrl } = telegramConfig();
  if (!botToken || !webhookSecret || !databaseUrl) return new Response(null, { status: 404 });
  if (Date.now() - last > 10 * 60_000) {
    last = Date.now();
    const q = (queue ??= openQueue(databaseUrl));
    after(async () => {
      // Lo que se quedó a medias se intenta otra vez antes de dar por hecho que está atascado.
      const prepare = () => processPending(q, { reply: async () => {}, onPublished: () => revalidateTag(CATALOG_TAG, { expire: 0 }) }).then(() => {}, () => {});
      await checkBot(alertDeps(q), prepare).catch((e) => console.error(`[telegram] No se ha podido revisar el bot: ${e instanceof Error ? e.message : "error desconocido"}`));
    });
  }
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
