// Sustituye a Telegram en las pruebas del panel: nada sale a la red y se apunta lo que el bot habría enviado.
import { appendFileSync } from "node:fs";

const real = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = String(input?.url ?? input);
  if (!url.startsWith("https://api.telegram.org/")) return real(input, init);
  const method = url.split("/").at(-1);
  appendFileSync(process.env.TELEGRAM_FALSO, `${JSON.stringify({ method, ...JSON.parse(init?.body ?? "{}") })}\n`);
  return Response.json({ ok: true, result: method === "getMe" ? { username: "Chollista_Bot" } : method === "getWebhookInfo" ? {} : method === "getMyCommands" ? [] : true });
};
