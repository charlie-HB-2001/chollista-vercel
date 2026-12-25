import type { Metadata } from "next";
import { accountEmails, auditSubjects, History } from "@/components/admin/history";
import { AdminHeader, Filters, Pager } from "@/components/admin/ui";
import { requirePanel } from "@/lib/admin/access";
import { actionLabel, tableLabel } from "@/lib/admin/labels";
import { paginate, readParams, rows, withParams } from "@/lib/admin/queries";

export const metadata: Metadata = { title: "Auditoría" };
export const instant = false;

const options = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => ({ value, label }));

export default async function AuditPage({ searchParams }: PageProps<"/admin/auditoria">) {
  const { db } = await requirePanel("owner");
  const { tabla, accion, persona, pagina } = await readParams(searchParams, "tabla", "accion", "persona", "pagina");
  const emails = await accountEmails(db);
  let query = db.from("audit_log").select("*").order("id", { ascending: false }).limit(1000);
  if (tabla in tableLabel) query = query.eq("table_name", tabla);
  if (accion in actionLabel) query = query.eq("action", accion);
  if (persona in emails) query = query.eq("actor", persona);
  const { items, page, pages } = paginate(rows(await query), pagina);
  return (
    <>
      <AdminHeader title="Auditoría" description="Quién ha cambiado qué. La escribe la base de datos y nadie la puede modificar desde el panel. Se muestran los últimos 1000 cambios. Marca los que quieras deshacer: vuelven a como estaban, y eso también queda anotado." />
      <Filters
        action="/admin/auditoria"
        selects={[
          { name: "tabla", label: "Qué", value: tabla, options: options(tableLabel) },
          { name: "accion", label: "Acción", value: accion, options: options(actionLabel) },
          { name: "persona", label: "Quién", value: persona, options: options(emails) },
        ]}
      />
      <History entries={items} emails={emails} subjects={await auditSubjects(db, items)} />
      <Pager page={page} pages={pages} href={(n) => withParams("/admin/auditoria", { tabla, accion, persona, pagina: n })} />
    </>
  );
}
