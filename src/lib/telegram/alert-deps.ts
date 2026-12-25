/** Une los avisos de averías con Telegram, la base de datos y la caché de Vercel. */
import "server-only";
import { getCache } from "@vercel/functions";
import type { AlertDeps, Memory } from "./alerts";
import { connectionProblem, groupAdmins, sendPrivate } from "./bot";
import type { Queue } from "./queue";

/** Solo guarda números de grupos y marcas de tiempo. Si falla, se comprueba más a menudo, pero el límite de envíos lo pone la base de datos. */
export function botMemory(): Memory {
  const cache = getCache({ namespace: "chollista-bot" });
  return {
    get: (key) => cache.get(key).catch(() => null),
    set: (key, value, seconds) => cache.set(key, value, { ttl: seconds }).catch(() => {}),
    delete: (key) => cache.delete(key).catch(() => {}),
  };
}

export const delivery = { admins: groupAdmins, send: sendPrivate };

export const alertDeps = (queue: Queue): AlertDeps => ({
  ...delivery,
  memory: botMemory(),
  state: () => queue.alertState(),
  claim: (problems) => queue.claimAlert(problems),
  connectionProblem,
  log: (message) => queue.logError(message),
  pause: () => new Promise((resolve) => setTimeout(resolve, 5000)),
});
