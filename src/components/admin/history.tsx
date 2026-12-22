import { formatDateTime } from "@/lib/format";
import type { Db } from "@/lib/admin/access";
import type { Json, Row } from "@/lib/admin/database.types";
import { actionLabel, tableLabel } from "@/lib/admin/labels";
import { rows } from "@/lib/admin/queries";
import { Empty } from "./ui";

const show = (value: Json | undefined) => {
  if (value === null || value === undefined || value === "") return "vacío";
  const text = typeof value === "string" ? value : JSON.stringify(value);
  return text.length > 160 ? `${text.slice(0, 160)}…` : text;
};

/** Correos de las cuentas, para decir quién hizo cada cambio. Solo los puede leer el propietario. */
export async function accountEmails(db: Db): Promise<Record<string, string>> {
  return Object.fromEntries(rows(await db.rpc("panel_users")).map((u) => [u.id, u.email]));
}

export function History({ entries, emails }: { entries: Row<"audit_log">[]; emails: Record<string, string> }) {
  if (entries.length === 0) return <Empty>No hay cambios registrados.</Empty>;
  return (
    <ol className="divide-y divide-line overflow-hidden rounded-card border border-line bg-panel">
      {entries.map((e) => {
        const changes = Object.entries((e.changes ?? {}) as Record<string, [Json, Json]>);
        return (
          <li key={e.id} className="px-4 py-3">
            <details>
              <summary className="flex min-h-11 cursor-pointer flex-wrap items-center gap-x-2 text-label md:min-h-0">
                <span className="font-medium">
                  {tableLabel[e.table_name] ?? e.table_name}: {(actionLabel[e.action] ?? e.action).toLowerCase()}
                </span>
                <span className="text-muted">
                  {formatDateTime(e.created_at)} · {e.actor ? (emails[e.actor] ?? "Cuenta borrada") : "Sistema o carga de datos"}
                </span>
              </summary>
              <dl className="mt-2 space-y-1 text-caption">
                {changes.map(([field, [before, after]]) => (
                  <div key={field} className="break-words">
                    <dt className="inline font-medium">{field}: </dt>
                    <dd className="inline text-ink-soft">{e.action === "insert" ? show(after) : <><del className="text-muted">{show(before)}</del> → {show(after)}</>}</dd>
                  </div>
                ))}
              </dl>
            </details>
          </li>
        );
      })}
    </ol>
  );
}

/** Últimos cambios de un registro. Solo se muestra al propietario, como en la base de datos. */
export async function RecordHistory({ db, table, id }: { db: Db; table: string; id: string }) {
  const [entries, emails] = await Promise.all([
    db.from("audit_log").select("*").eq("table_name", table).eq("record_id", id).order("id", { ascending: false }).limit(20),
    accountEmails(db),
  ]);
  return (
    <section className="mt-8">
      <h2 className="mb-3 text-heading font-semibold">Historial de cambios</h2>
      <History entries={rows(entries)} emails={emails} />
    </section>
  );
}
