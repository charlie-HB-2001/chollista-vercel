import { revalidateTag } from "next/cache";
import { after } from "next/server";
import { CATALOG_TAG } from "@/lib/catalog/public";
import { telegramConfig } from "@/lib/telegram/config";
import { processPending } from "@/lib/telegram/process";
import { openQueue, type Queue } from "@/lib/telegram/queue";
import { receiveUpdate } from "@/lib/telegram/webhook";

let queue: Queue | null = null;

/** Dirección a la que Telegram envía los mensajes de los canales. Ver docs/AUTOMATIZACION.md. */
export async function POST(request: Request): Promise<Response> {
  const { webhookSecret, databaseUrl } = telegramConfig();
  if (!webhookSecret || !databaseUrl) return new Response(null, { status: 404 });
  return receiveUpdate(request, {
    secret: webhookSecret,
    queue: () => (queue ??= openQueue(databaseUrl)),
    onPending: (q) =>
      after(async () => {
        try {
          await processPending(q);
        } catch (e) {
          // El mensaje ya está guardado: se analizará con el siguiente aviso.
          console.error(`[telegram] Análisis pendiente: ${e instanceof Error ? e.message : "error desconocido"}`);
        }
      }),
    onRetired: () => revalidateTag(CATALOG_TAG, { expire: 0 }),
  });
}
