import { after } from "next/server";
import postgres from "postgres";
import { clickPage } from "@/lib/clicks";
import { telegramConfig } from "@/lib/telegram/config";

let sql: postgres.Sql | null = null;

/** Suma una pulsación en un enlace a Amazon. No lee ni guarda nada de quien pulsa. Ver docs/PANEL.md. */
export async function POST(request: Request): Promise<Response> {
  const done = new Response(null, { status: 204 });
  // La misma conexión que el bot: un usuario que solo puede ejecutar sus funciones.
  const { databaseUrl } = telegramConfig();
  if (!databaseUrl || process.env.VERCEL_ENV === "preview" || request.headers.get("sec-fetch-site") !== "same-origin") return done;

  const click = await request.json().catch(() => null);
  if (typeof click?.page !== "string" || typeof click.slug !== "string" || click.slug.length > 200) return done;
  const page = clickPage(click.page, click.slug);
  if (!page) return done;

  after(async () => {
    try {
      const local = ["localhost", "127.0.0.1"].includes(new URL(databaseUrl).hostname);
      sql ??= postgres(databaseUrl, { max: 1, prepare: false, idle_timeout: 10, connect_timeout: 10, ssl: local ? false : "require", onnotice: () => {} });
      await sql`select public.count_amazon_click(${click.slug}, ${page})`;
    } catch (e) {
      // Perder una pulsación no le importa a quien está en la web.
      console.error(`[pulsaciones] No se ha podido sumar: ${(e as { code?: string }).code ?? "error desconocido"}`);
    }
  });
  return done;
}
