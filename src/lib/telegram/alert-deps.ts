/** Une los avisos de averías con Telegram, la base de datos y la caché de Vercel. */
import "server-only";
import { getCache } from "@vercel/functions";
import type { AlertDeps, Memory } from "./alerts";
import { connectionProblem, groupAdmins, sendPrivate } from "./bot";
import type { Queue } from "./queue";

/** Guarda números de grupos, marcas de tiempo y cuántos productos ha añadido cada código del día (allowance.ts). Si falla, los límites que importan los pone la base de datos. */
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
