import type { Metadata } from "next";
import { addPrice, setDealStatus, updateDeal } from "@/app/admin/_acciones/catalogo";
import { DealExtraFields, DealFields } from "@/components/admin/deal-fields";
import { ActionButton, ActionForm, CheckField, SubmitButton, TextField } from "@/components/admin/form";
import { RecordHistory } from "@/components/admin/history";
import { CopyText } from "@/components/admin/copy-text";
import { AdminHeader, Badge, Empty, RowItem, Rows, Section } from "@/components/admin/ui";
import { announcement } from "@/lib/admin/announcement";
import { formatDateTime, formatPrice } from "@/lib/format";
import { requirePanel } from "@/lib/admin/access";
import { dealStatus, linkStatus, priceSource, productStatus } from "@/lib/admin/labels";
import { categoryOptions, one, rows } from "@/lib/admin/queries";

export const metadata: Metadata = { title: "Chollo" };
export const instant = false;

export default async function DealPage({ params }: PageProps<"/admin/chollos/[id]">) {
  const { db, role } = await requirePanel();
  const { id } = await params;
  const [result, categories] = await Promise.all([
    db.from("deals").select("*, products(id, name, slug, asin, status, link_status)").eq("id", id).maybeSingle(),
    categoryOptions(db),
  ]);
  const d = one(result);
  const prices = rows(await db.from("deal_prices").select("*").eq("deal_id", d.id).order("observed_at", { ascending: false }).order("created_at", { ascending: false }));
  const version = { id: d.id, updated_at: d.updated_at };
  const visible = d.status === "published" && d.products.status === "active";
  const amazonText = visible && d.products.link_status !== "pending_review" ? announcement(d, d.products, "amazon") : null;
  const closed = d.status === "unavailable" || d.status === "rejected";

  return (
    <>
      <AdminHeader title={d.headline} back={{ href: "/admin/chollos", label: "Chollos" }} description={d.published_at ? `Publicado por primera vez el ${formatDateTime(d.published_at)}` : "Nunca se ha publicado"} action={<Badge {...dealStatus[d.status]} />} />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Section title="Datos">
          <ActionForm action={updateDeal} hidden={version}>
            <DealFields deal={d} categories={categories} />
            <DealExtraFields highlights={d.highlights} source={d.source_reference ?? ""} />
            <SubmitButton>Guardar</SubmitButton>
          </ActionForm>
        </Section>
        <div className="space-y-5">
          <Section title="Publicación" description="Pausar o retirar un chollo no lo borra, ni toca el producto ni su Favorito.">
            <div className="flex flex-wrap items-start gap-2">
              {d.status !== "published" && <ActionButton action={setDealStatus} fields={{ ...version, status: "published" }} variant="primary">Publicar</ActionButton>}
              {d.status !== "pending" && <ActionButton action={setDealStatus} fields={{ ...version, status: "pending" }}>Pausar</ActionButton>}
              {d.status === "published" && <ActionButton action={setDealStatus} fields={{ ...version, status: "pending_review" }}>Marcar para revisar</ActionButton>}
              {d.status === "published" && <ActionButton action={setDealStatus} fields={{ ...version, status: "expired" }}>Marcar como caducado</ActionButton>}
              {!closed && <ActionButton action={setDealStatus} fields={{ ...version, status: "unavailable" }} confirm="¿Retirar este chollo?">Retirar</ActionButton>}
            </div>
          </Section>
          <Rows label="Relacionado">
            <RowItem href={`/admin/productos/${d.products.id}`} title={d.products.name} detail="Producto" badges={<><Badge {...linkStatus[d.products.link_status]} /><Badge {...productStatus[d.products.status]} /></>} />
            {d.source_post_id && <RowItem href={`/admin/revision/${d.source_post_id}`} title="Mensaje original" detail="Cola de revisión" />}
          </Rows>
          <Section title="Texto para Telegram" description="Listo para pegar en un canal. Puedes retocarlo aquí: los retoques no se guardan.">
            {visible ? (
              <>
                {/* La clave rehace el texto cuando se guarda el chollo. */}
                <CopyText key={d.updated_at} label="Con enlace a la ficha en Chollista" text={announcement(d, d.products, "web")!} />
                {amazonText && (
                  <details className="mt-4 border-t border-line pt-3">
                    <summary className="min-h-11 cursor-pointer py-2.5 text-label font-medium text-accent-strong md:min-h-0">Con enlace directo a Amazon</summary>
                    <p className="mb-3 mt-1 text-caption text-warning">Antes de usarlo, el canal tiene que estar dado de alta en tu cuenta de Afiliados de Amazon.</p>
                    <CopyText key={d.updated_at} label="Con tu enlace de afiliado" text={amazonText} />
                  </details>
                )}
              </>
            ) : (
              <p className="text-label text-muted">Aparece cuando el chollo está publicado y su producto, activo.</p>
            )}
          </Section>
          <Section title="Precios anotados" description="El historial no se puede corregir: si uno está mal, anota otro.">
            {prices.length === 0 ? <Empty>Sin precios.</Empty> : (
              <ul className="divide-y divide-line text-label">
                {prices.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span>
                      <span className="tabular font-semibold">{formatPrice(r.price)}</span>
                      {r.previous_price && <span className="tabular text-muted"> antes {formatPrice(r.previous_price)}</span>}
                      <span className="block text-caption text-muted">{formatDateTime(r.observed_at)} · {r.reference}</span>
                    </span>
                    <Badge label={r.verified_at ? priceSource.manual_verified : "Sin verificar"} tone={r.verified_at ? "positive" : "warning"} />
                  </li>
                ))}
              </ul>
            )}
            <ActionForm action={addPrice} hidden={{ deal_id: d.id }} className="mt-4 flex flex-col gap-3 border-t border-line pt-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <TextField name="price" label="Precio" inputMode="decimal" placeholder="24,95" />
                <TextField name="previous_price" label="Precio anterior" inputMode="decimal" />
              </div>
              <TextField name="reference" label="De dónde sale" />
              <CheckField name="checked" label="Lo acabo de ver en la ficha de Amazon" hint="Sin marcar, queda como no verificado." />
              <SubmitButton size="sm" variant="outline">Anotar precio</SubmitButton>
            </ActionForm>
          </Section>
        </div>
      </div>
      {role === "owner" && <RecordHistory db={db} table="deals" id={d.id} />}
    </>
  );
}
