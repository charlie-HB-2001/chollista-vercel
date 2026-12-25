import type { Metadata } from "next";
import { dismissPost } from "@/app/admin/_acciones/cola";
import { ActionButton } from "@/components/admin/form";
import { AdminHeader, Badge, Empty, Filters, Pager, RowItem, Rows } from "@/components/admin/ui";
import { formatDateTime } from "@/lib/format";
import { requirePanel } from "@/lib/admin/access";
import { OPEN_POSTS, postStatus, reviewReason } from "@/lib/admin/labels";
import { saysEnded } from "@/lib/telegram/suggest";
import { matches, paginate, readParams, rows, withParams } from "@/lib/admin/queries";

export const metadata: Metadata = { title: "Cola de revisión" };
export const instant = false;

/** Que el canal exija revisión vale para todos sus mensajes: en la lista solo estorba. */
const notable = (reasons: string[]) => reasons.filter((r) => r !== "canal_con_revision_manual");

export default async function QueuePage({ searchParams }: PageProps<"/admin/revision">) {
  const { db } = await requirePanel();
  const { q, estado, canal, pagina } = await readParams(searchParams, "q", "estado", "canal", "pagina");
  // El estado se filtra en la base de datos: así un pendiente antiguo no se pierde detrás de 1000 mensajes ya decididos.
  const states = Object.keys(postStatus) as (keyof typeof postStatus)[];
  const wanted = estado === "todos" ? states : estado ? states.filter((s) => s === estado) : OPEN_POSTS;
  const [posts, sources] = await Promise.all([
    db.from("source_posts").select("id, text, status, reasons, received_at, revision, source_id, products(name, asin), deals(id)").in("status", wanted).order("received_at", { ascending: false }).limit(1000),
    db.from("sources").select("id, channel_name").order("channel_name"),
  ]);
  const channels = Object.fromEntries(rows(sources).map((s) => [s.id, s.channel_name]));
  const found = rows(posts).filter(
    (p) => (!canal || p.source_id === canal) && matches(q, p.text, p.products?.name, p.products?.asin),
  );
  const { items, page, pages } = paginate(found, pagina);
  return (
    <>
      <AdminHeader title="Cola de revisión" description="Lo que no se ha podido publicar solo. No hace falta revisarlo: aquí queda por si quieres completarlo." />
      <Filters
        action="/admin/revision"
        query={q}
        placeholder="Texto del mensaje, producto o ASIN"
        selects={[
          { name: "estado", label: "Estado", all: "Pendientes", value: estado, options: [{ value: "todos", label: "Todos" }, ...Object.entries(postStatus).map(([value, { label }]) => ({ value, label }))] },
          { name: "canal", label: "Canal", value: canal, options: Object.entries(channels).map(([value, label]) => ({ value, label })) },
        ]}
      />
      {items.length === 0 ? (
        <Empty>{q || canal || (estado && estado !== "todos") ? "Ningún mensaje coincide con el filtro." : estado ? "Todavía no ha llegado ningún mensaje. El estado del bot está en Creadores y canales." : "No hay mensajes por revisar. Los ya decididos salen con el estado «Todos»."}</Empty>
      ) : (
        <Rows label="Mensajes">
          {items.map((p) => (
            <RowItem
              key={p.id}
              href={`/admin/revision/${p.id}`}
              title={<span className="line-clamp-2">{p.text || "Mensaje sin texto"}</span>}
              detail={
                <>
                  {channels[p.source_id]} · {formatDateTime(p.received_at)}
                  {p.revision > 1 && ` · Editado, versión ${p.revision}`}
                  {notable(p.reasons).length > 0 && <span className="block">{notable(p.reasons).map((r) => reviewReason[r] ?? r).join(" · ")}</span>}
                </>
              }
              badges={<>{OPEN_POSTS.includes(p.status) && saysEnded(p.text) && <Badge label="Parece agotado" tone="warning" />}<Badge {...postStatus[p.status]} /></>}
              // Con un chollo detrás, rechazar también lo retira: eso se decide al abrir el mensaje.
              actions={OPEN_POSTS.includes(p.status) && [p.deals].flat().length === 0 && (
                <ActionButton action={dismissPost} describe={p.text.slice(0, 60)} confirm="No se podrá aprobar después." fields={{ id: p.id, revision: p.revision, intent: "reject" }}>
                  Rechazar
                </ActionButton>
              )}
            />
          ))}
        </Rows>
      )}
      <Pager page={page} pages={pages} href={(n) => withParams("/admin/revision", { q, estado, canal, pagina: n })} />
    </>
  );
}
