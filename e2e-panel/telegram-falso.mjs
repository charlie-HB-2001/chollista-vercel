// Sustituye a Telegram en las pruebas del panel: nada sale a la red y se apunta lo que el bot habría enviado.
import { appendFileSync } from "node:fs";

const real = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = String(input?.url ?? input);
  if (!url.startsWith("https://api.telegram.org/")) return real(input, init);
  const method = url.split("/").at(-1);
  const body = JSON.parse(init?.body ?? "{}");
  appendFileSync(process.env.TELEGRAM_FALSO, `${JSON.stringify({ method, ...body })}\n`);
  // La persona 1 administra todos los grupos y la 78 no está en ninguno.
  const results = { getMe: { username: "Chollista_Bot" }, getWebhookInfo: {}, getMyCommands: [], getChatAdministrators: [{ user: { id: 1, is_bot: false } }, { user: { id: 2, is_bot: true } }], getChatMember: { status: body.user_id === 1 ? "administrator" : body.user_id === 78 ? "left" : "member" } };
  return Response.json({ ok: true, result: results[method] ?? true });
};

// En Vercel, todas las páginas comparten la caché. Fuera de Vercel cada una tendría la suya, y el bot no se enteraría de lo que cambia el panel.
const kept = new Map();
const cache = { get: async (key) => kept.get(key) ?? null, set: async (key, value) => void kept.set(key, value), delete: async (key) => void kept.delete(key), expireTag: async () => {} };
globalThis[Symbol.for("@vercel/request-context")] = { get: () => ({ cache }) };
