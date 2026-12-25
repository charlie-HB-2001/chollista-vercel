import Link from "next/link";
import { formatDateTime } from "@/lib/format";
import type { Db } from "@/lib/admin/access";
import type { Json, Row } from "@/lib/admin/database.types";
import { actionLabel, columnLabel, tableLabel } from "@/lib/admin/labels";
import { rows } from "@/lib/admin/queries";
import { canUndo, changesOf } from "@/lib/admin/undo";
import { undoChanges } from "@/app/admin/_acciones/propietario";
import { UndoForm } from "./undo-form";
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

interface Subject {
  name: string;
  href: string;
}

/** Nombre y ficha de cada registro que sigue existiendo, para saber de qué habla cada cambio. */
export async function auditSubjects(db: Db, entries: Row<"audit_log">[]): Promise<Record<string, Subject>> {
  const ids = (table: string) => [...new Set(entries.filter((e) => e.table_name === table).map((e) => e.record_id))];
  const [products, favorites, deals, categories] = await Promise.all([
    db.from("products").select("id, name").in("id", ids("products")),
    db.from("favorites").select("id, products(name)").in("id", ids("favorites")),
    db.from("deals").select("id, headline").in("id", ids("deals")),
    db.from("categories").select("id, name").in("id", ids("categories")),
  ]);
  return Object.fromEntries([
    ...rows(products).map((p) => [`products:${p.id}`, { name: p.name, href: `/admin/productos/${p.id}` }]),
    ...rows(favorites).map((f) => [`favorites:${f.id}`, { name: f.products.name, href: `/admin/favoritos/${f.id}` }]),
    ...rows(deals).map((d) => [`deals:${d.id}`, { name: d.headline, href: `/admin/chollos/${d.id}` }]),
    ...rows(categories).map((c) => [`categories:${c.id}`, { name: c.name, href: "/admin/categorias" }]),
  ]);
}

export function History({ entries, emails, subjects = {} }: { entries: Row<"audit_log">[]; emails: Record<string, string>; subjects?: Record<string, Subject> }) {
  if (entries.length === 0) return <Empty>No hay cambios registrados.</Empty>;
  const list = (
    <ol className="divide-y divide-line overflow-hidden rounded-card border border-line bg-panel">
      {entries.map((e) => {
        const changes = Object.entries(changesOf(e));
        const subject = subjects[`${e.table_name}:${e.record_id}`];
        const what = `${tableLabel[e.table_name] ?? e.table_name}: ${(actionLabel[e.action] ?? e.action).toLowerCase()}${subject ? `, ${subject.name}` : ""}`;
        return (
          <li key={e.id} className="flex items-start gap-3 px-4 py-3">
            {canUndo(e) ? (
              <input type="checkbox" name="entry" value={e.id} aria-label={`${what}, ${formatDateTime(e.created_at)}`} className="mt-3 size-5 shrink-0 accent-accent md:mt-0.5 md:size-4" />
            ) : (
              <span className="w-5 shrink-0 md:w-4" />
            )}
            <details className="min-w-0 flex-1">
              <summary className="flex min-h-11 cursor-pointer flex-wrap items-center gap-x-2 text-label md:min-h-0">
                <span className="font-medium">{what}</span>
                {e.action === "update" && <span className="text-ink-soft">({changes.map(([field]) => columnLabel[field] ?? field).join(", ")})</span>}
                <span className="text-muted">
                  {formatDateTime(e.created_at)} · {e.actor ? (emails[e.actor] ?? "Cuenta borrada") : "Sistema o carga de datos"}
                </span>
              </summary>
              <dl className="mt-2 space-y-1 text-caption">
                {changes.map(([field, [before, after]]) => (
                  <div key={field} className="break-words">
                    <dt className="inline font-medium">{columnLabel[field] ?? field}: </dt>
                    <dd className="inline text-ink-soft">{e.action === "insert" ? show(after) : <><del className="text-muted">{show(before)}</del> → {show(after)}</>}</dd>
                  </div>
                ))}
              </dl>
              {subject && (
                <Link href={subject.href} className="mt-2 inline-flex min-h-11 items-center text-caption font-medium text-accent-strong hover:underline md:min-h-0">
                  Abrir<span className="sr-only"> {subject.name}</span>
                </Link>
              )}
            </details>
          </li>
        );
      })}
    </ol>
  );
  return entries.some(canUndo) ? <UndoForm action={undoChanges}>{list}</UndoForm> : list;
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
