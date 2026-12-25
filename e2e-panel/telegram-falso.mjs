// Sustituye a Telegram en las pruebas del panel: nada sale a la red y se apunta lo que el bot habría enviado.
import { appendFileSync } from "node:fs";

const real = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = String(input?.url ?? input);
  if (!url.startsWith("https://api.telegram.org/")) return real(input, init);
  const method = url.split("/").at(-1);
  const body = JSON.parse(init?.body ?? "{}");
  appendFileSync(process.env.TELEGRAM_FALSO, `${JSON.stringify({ method, ...body })}\n`);
  // La persona 1 administra todos los grupos.
  const results = { getMe: { username: "Chollista_Bot" }, getWebhookInfo: {}, getMyCommands: [], getChatAdministrators: [{ user: { id: 1, is_bot: false } }, { user: { id: 2, is_bot: true } }], getChatMember: { status: body.user_id === 1 ? "administrator" : "member" } };
  return Response.json({ ok: true, result: results[method] ?? true });
};
