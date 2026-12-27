/**
 * Conexión con la base de datos del bot y del recuento de pulsaciones.
 *
 * En Vercel el servidor se queda congelado en cuanto termina de atender un aviso. Una consulta a medias
 * en ese momento deja ocupada su conexión en Supabase, y la siguiente consulta que la recibe falla
 * («canceling statement due to statement timeout»). Por eso:
 *  - ninguna consulta se deja para después de responder (ver src/app/api/telegram/route.ts), y
 *  - si aun así la primera consulta de un aviso falla o no contesta, se repite al momento con una conexión nueva,
 *    en lugar de esperar a que Telegram repita el aviso medio minuto o más después.
 */
import postgres from "postgres";

const isLocal = (url: string) => /@(localhost|127\.0\.0\.1)[:/]/.test(url);
/** Una consulta normal tarda milésimas. */
const HANG_MS = 3_000;
/** La base de datos ha cancelado la consulta sin cambiar nada, o la conexión se ha perdido. */
const STALE = new Set(["57014", "57P01", "CONNECTION_CLOSED", "CONNECTION_DESTROYED", "CONNECTION_ENDED", "ECONNRESET", "EPIPE", "COLGADA"]);

export interface Connection<Sql> {
  /** La conexión de ahora. No guardarla: puede cambiarse por otra. */
  sql(): Sql;
  /** Para consultas que dan lo mismo si se hacen dos veces: si la conexión estaba estropeada, la repite una vez con otra. */
  retry<T>(query: (sql: Sql) => PromiseLike<T>): Promise<T>;
}

/** Separado de Postgres para poder probarlo. */
export function reconnecting<Sql>(open: () => Sql, close: (old: Sql) => void, hangMs = HANG_MS): Connection<Sql> {
  let current = open();
  const limited = async <T>(query: PromiseLike<T>): Promise<T> => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const hang = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(Object.assign(new Error("La base de datos no contesta"), { code: "COLGADA" })), hangMs);
    });
    try {
      return await Promise.race([query, hang]);
    } finally {
      clearTimeout(timer);
    }
  };
  return {
    sql: () => current,
    async retry(query) {
      const used = current;
      try {
        return await limited(query(used));
      } catch (e) {
        if (!STALE.has((e as { code?: string } | null)?.code ?? "")) throw e;
        if (current === used) {
          current = open();
          close(used);
        }
        return query(current);
      }
    },
  };
}

/** Una sola conexión, que se cierra sola: Telegram envía los avisos de uno en uno. */
export const openConnection = (databaseUrl: string): Connection<postgres.Sql> =>
  reconnecting(
    () => postgres(databaseUrl, { max: 1, prepare: false, idle_timeout: 10, connect_timeout: 10, ssl: isLocal(databaseUrl) ? false : "require", onnotice: () => {} }),
    (old) => void old.end({ timeout: 0 }).catch(() => {}),
  );
