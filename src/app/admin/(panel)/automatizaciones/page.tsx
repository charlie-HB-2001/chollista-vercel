import type { Metadata } from "next";
import { AdminHeader, Badge, Empty, Filters, Pager, RowItem, Rows } from "@/components/admin/ui";
import { formatDateTime } from "@/lib/format";
import { requirePanel } from "@/lib/admin/access";
import { logStatus } from "@/lib/admin/labels";
import { paginate, readParams, rows, withParams } from "@/lib/admin/queries";

export const metadata: Metadata = { title: "Automatizaciones" };
export const instant = false;

export default async function AutomationsPage({ searchParams }: PageProps<"/admin/automatizaciones">) {
  const { db } = await requirePanel();
  const { estado, pagina } = await readParams(searchParams, "estado", "pagina");
  let query = db.from("automation_logs").select("*, sources(channel_name)").order("id", { ascending: false }).limit(1000);
  if (estado in logStatus) query = query.eq("status", estado);
  const { items, page, pages } = paginate(rows(await query), pagina);
  return (
    <>
      <AdminHeader title="Automatizaciones" description="Últimas 1000 ejecuciones registradas. No se pueden modificar desde el panel." />
      <Filters action="/admin/automatizaciones" selects={[{ name: "estado", label: "Resultado", value: estado, options: Object.entries(logStatus).map(([value, { label }]) => ({ value, label })) }]} />
      {items.length === 0 ? <Empty>No hay ejecuciones registradas. Ninguna automatización está conectada todavía.</Empty> : (
        <Rows label="Ejecuciones">
          {items.map((l) => (
            <RowItem
              key={l.id}
              href={l.source_post_id ? `/admin/revision/${l.source_post_id}` : undefined}
              title={l.message || l.workflow}
              detail={[l.workflow, l.sources?.channel_name, formatDateTime(l.created_at)].filter(Boolean).join(" · ")}
              badges={<Badge {...logStatus[l.status as keyof typeof logStatus]} />}
            />
          ))}
        </Rows>
      )}
      <Pager page={page} pages={pages} href={(n) => withParams("/admin/automatizaciones", { estado, pagina: n })} />
    </>
  );
}
