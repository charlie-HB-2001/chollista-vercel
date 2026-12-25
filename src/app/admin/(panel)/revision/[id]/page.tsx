import type { Metadata } from "next";
import Link from "next/link";
import { approvePost, dismissPost, findLinkedProducts } from "@/app/admin/_acciones/cola";
import { DealFields } from "@/components/admin/deal-fields";
import { ActionForm, SearchSelectField, SubmitButton, TextField } from "@/components/admin/form";
import { RecordHistory } from "@/components/admin/history";
import { AdminHeader, Badge, Details, Notice, RowItem, Rows, Section } from "@/components/admin/ui";
import { buttonClass } from "@/components/button";
import { formatDateTime } from "@/lib/format";
import { requirePanel } from "@/lib/admin/access";
import { endFromText } from "@/lib/admin/end-date";
import { dealStatus, OPEN_POSTS, postStatus, reviewReason, sourceStatus } from "@/lib/admin/labels";
import { categoryOptions, one, productList, productOption, readParams, rows } from "@/lib/admin/queries";
import { isShortLink } from "@/lib/telegram/short-links";
import { asinsFromParam, linkedAsins, saysEnded, suggestProducts } from "@/lib/telegram/suggest";

export const metadata: Metadata = { title: "Mensaje" };
export const instant = false;

export default async function PostPage({ params, searchParams }: PageProps<"/admin/revision/[id]">) {
  const { db, role } = await requirePanel();
  const { id } = await params;
  const { producto, asin } = await readParams(searchParams, "producto", "asin");
  const [result, categories, products] = await Promise.all([
    db.from("source_posts").select("*, sources(channel_name, external_chat_id, status, authorized_at), products(id, category_id), deals(id, headline, summary, status, category_id, product_id, valid_until)").eq("id", id).maybeSingle(),
    categoryOptions(db),
    productList(db),
  ]);
  const p = one(result);
  // La relación admite uno como máximo por un índice parcial, que la API devuelve como lista.
  const deal = [p.deals].flat()[0];
  const versions = rows(await db.from("source_events").select("id, kind, text, sent_at").eq("source_id", p.source_id).eq("message_id", p.message_id).order("sent_at", { ascending: false }).limit(20));
  const open = OPEN_POSTS.includes(p.status);
  const authorized = p.sources.status === "active";
  // Con el mensaje ya decidido se ofrece el pendiente más antiguo.
  const next = open ? null : rows(await db.from("source_posts").select("id").in("status", OPEN_POSTS).neq("id", p.id).order("received_at").limit(1))[0];
  // `producto` llega al volver de crear su ficha desde este mensaje.
  const chosen = products.find((x) => x.id === (deal?.product_id ?? p.product_id ?? producto));
  const resolved = asinsFromParam(asin);
  const asins = [...new Set([...linkedAsins(p.links), ...resolved])];
  const linked = products.filter((x) => x.asin && asins.includes(x.asin));
  const suggested = linked.length > 0 ? linked : suggestProducts(p.text, products);
  // Otros chollos publicados del mismo producto: dos a la vez confunden en la web.
  const repeated = open && chosen ? rows(await db.from("deals").select("id, headline").eq("product_id", chosen.id).eq("status", "published")).filter((x) => x.id !== deal?.id) : [];
  const publishable = chosen && chosen.status === "active" && chosen.link_status !== "pending_review";

  return (
    <>
      <AdminHeader title="Mensaje recibido" back={{ href: "/admin/revision", label: "Cola de revisión" }} action={<Badge {...postStatus[p.status]} />} />
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <div className="space-y-5">
          <Section title="Mensaje original">
            <p className="whitespace-pre-wrap break-words rounded-control bg-subtle p-3 text-label">{p.text || "Sin texto"}</p>
            {p.links.length > 0 && (
              <div className="mt-4 text-label">
                <p className="text-caption text-muted">Enlaces del mensaje. Se muestran como texto: pueden llevar la etiqueta de otra persona.</p>
                <ul className="mt-1 space-y-1">{p.links.map((l) => <li key={l} className="break-all font-mono text-caption">{l}</li>)}</ul>
                {resolved.length > 0 ? (
                  <p className="mt-3">Los enlaces acortados llevan a: <span className="font-mono">{resolved.join(", ")}</span></p>
                ) : open && !p.product_id && p.links.some(isShortLink) && (
                  <div className="mt-3">
                    <ActionForm action={findLinkedProducts} hidden={{ id: p.id }} className="flex flex-col gap-2">
                      <SubmitButton size="sm" variant="outline" busy="Averiguando…">Averiguar a qué producto llevan</SubmitButton>
                    </ActionForm>
                    <p className="mt-1.5 text-caption text-muted">Lee la dirección del acortador, sin abrir Amazon.</p>
                  </div>
                )}
              </div>
            )}
          </Section>
          <Section title="Procedencia">
            <Details
              items={[
                ["Canal", <span key="canal" className="inline-flex flex-wrap items-center gap-2">{p.sources.channel_name}<Badge {...sourceStatus[p.sources.status]} /></span>],
                ["Autorizado desde", p.sources.authorized_at && formatDateTime(p.sources.authorized_at)],
                ["Recibido", formatDateTime(p.received_at)],
                ["Último cambio del creador", formatDateTime(p.last_event_at)],
                ["Mensaje", `N.º ${p.message_id}, versión ${p.revision}`],
                ["Reenviado de otro canal", p.forwarded ? "Sí" : "No"],
              ]}
            />
            {p.reasons.length > 0 && (
              <div className="mt-4 text-label">
                <p className="text-caption text-muted">Por qué está en revisión</p>
                <ul className="mt-1 list-disc pl-5">{p.reasons.map((r) => <li key={r}>{reviewReason[r] ?? r}</li>)}</ul>
              </div>
            )}
            {versions.length > 1 && (
              <details className="mt-4 text-label">
                <summary className="min-h-11 cursor-pointer py-2.5 font-medium text-accent-strong md:min-h-0">Versiones del mensaje ({versions.length})</summary>
                <ol className="space-y-2">{versions.map((v) => <li key={v.id}><span className="text-caption text-muted">{formatDateTime(v.sent_at)}</span><p className="whitespace-pre-wrap break-words">{v.text}</p></li>)}</ol>
              </details>
            )}
          </Section>
        </div>
        <div className="space-y-5">
          {next && (
            <Link href={`/admin/revision/${next.id}`} className={buttonClass({})}>
              Siguiente mensaje pendiente
            </Link>
          )}
          {deal && <Rows label="Chollo creado"><RowItem href={`/admin/chollos/${deal.id}`} title={deal.headline} detail="Chollo creado a partir de este mensaje" badges={<Badge {...dealStatus[deal.status]} />} /></Rows>}
          {open && saysEnded(p.text) && (
            <Notice tone="warning">
              Parece que la oferta se ha acabado. {deal ? `Su chollo ya no se ve en la web: con «El creador lo ha borrado» queda retirado.` : "Si es así, recházalo."}
            </Notice>
          )}
          {open && !authorized && <Notice tone="warning">El canal no está autorizado ahora mismo, así que este mensaje no se puede aprobar.</Notice>}
          {open && authorized && (
            <Section title={deal ? "Aprobar los cambios" : "Aprobar"} description="Redacta el texto con tus palabras: recibir el mensaje no da permiso para copiarlo.">
              <ActionForm action={approvePost} hidden={{ id: p.id, revision: p.revision }}>
                {/* La clave lo rehace al volver con un producto recién creado: si no, React conserva lo que había. */}
                <SearchSelectField key={chosen?.id} name="product_id" label="Producto" options={products.map(productOption)} suggested={{ label: linked.length > 0 ? "Enlazados en el mensaje" : "Parecidos al mensaje", options: suggested.map(productOption) }} defaultValue={chosen?.id} placeholder="Elige uno" />
                {chosen && !publishable && (
                  <p className="text-caption text-warning">
                    Para publicar falta comprobar su enlace o activarlo. <Link href={`/admin/productos/${chosen.id}?mensaje=${p.id}`} className="font-medium underline">Abrir su ficha</Link>. En pausa sí se puede aprobar.
                  </p>
                )}
                <p className="text-caption text-muted">
                  ¿No está en la lista? <Link href={`/admin/productos/nuevo?mensaje=${p.id}${resolved.length > 0 ? `&asin=${resolved.join(",")}` : ""}`} className="font-medium text-accent-strong hover:underline">Crea su ficha a partir de este mensaje</Link>.
                </p>
                {repeated.length > 0 && (
                  <p className="text-caption text-warning">
                    Ya hay un chollo publicado de este producto: <Link href={`/admin/chollos/${repeated[0].id}`} className="font-medium underline">{repeated[0].headline}</Link>. Si es el mismo, cambia ese y rechaza este mensaje.
                  </p>
                )}
                <DealFields deal={deal ?? { category_id: p.products?.category_id }} categories={categories} suggestedEnd={endFromText(p.text, p.last_event_at)} />
                <div className="flex flex-wrap gap-2">
                  <SubmitButton intent="publish">Aprobar y publicar</SubmitButton>
                  <SubmitButton intent="draft" variant="outline">Aprobar en pausa</SubmitButton>
                </div>
              </ActionForm>
            </Section>
          )}
          {p.status !== "ignored" && p.status !== "removed" && (
            <Section title={open ? "Rechazar" : "Retirar"} description={deal ? "También retira su chollo." : undefined}>
              <ActionForm action={dismissPost} hidden={{ id: p.id, revision: p.revision }}>
                <TextField name="note" label="Motivo" maxLength={200} hint="Opcional. Queda guardado con el mensaje." />
                <div className="flex flex-wrap gap-2">
                  {open && <SubmitButton intent="reject" variant="outline">Rechazar</SubmitButton>}
                  <SubmitButton intent="remove" variant="outline">El creador lo ha borrado</SubmitButton>
                </div>
              </ActionForm>
            </Section>
          )}
        </div>
      </div>
      {role === "owner" && <RecordHistory db={db} table="source_posts" id={p.id} />}
    </>
  );
}
