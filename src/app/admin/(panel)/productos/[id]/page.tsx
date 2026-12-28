import type { Metadata } from "next";
import Link from "next/link";
import { addFavorite, changeAsin, unverifyLink, updateProduct, verifyLink } from "@/app/admin/_acciones/catalogo";
import { ActionButton, ActionForm, CheckField, SelectField, SubmitButton, TextField } from "@/components/admin/form";
import { RecordHistory } from "@/components/admin/history";
import { ProductFields } from "@/components/admin/product-fields";
import { AdminHeader, Badge, Details, Notice, RowItem, Rows, Section } from "@/components/admin/ui";
import { buttonClass } from "@/components/button";
import { amazonProductUrl } from "@/lib/amazon";
import { formatDate, formatDateTime } from "@/lib/format";
import { requirePanel } from "@/lib/admin/access";
import { dealStatus, favoriteStatus, linkStatus, productStatus } from "@/lib/admin/labels";
import { categoryOptions, linkedPost, one, readParams } from "@/lib/admin/queries";

export const metadata: Metadata = { title: "Producto" };
export const instant = false;

export default async function ProductPage({ params, searchParams }: PageProps<"/admin/productos/[id]">) {
  const { db, role } = await requirePanel();
  const { id } = await params;
  const { mensaje } = await readParams(searchParams, "mensaje");
  const [result, categories, post] = await Promise.all([
    db.from("products").select("*, favorites(id, status), deals(id, headline, status)").eq("id", id).maybeSingle(),
    categoryOptions(db),
    linkedPost(db, mensaje),
  ]);
  const p = one(result);
  const version = { id: p.id, updated_at: p.updated_at };

  const publishable = p.status === "active" && p.link_status !== "pending_review";

  return (
    <>
      <AdminHeader title={p.name} back={{ href: "/admin/productos", label: "Productos" }} description={`Actualizado el ${formatDateTime(p.updated_at)}`} action={<div className="flex gap-1.5"><Badge {...linkStatus[p.link_status]} /><Badge {...productStatus[p.status]} /></div>} />
      {post && (
        <Notice tone={publishable ? "positive" : "warning"}>
          {publishable ? "Este producto ya se puede publicar." : "Para publicar su chollo, comprueba el enlace de Amazon y activa el producto."}{" "}
          <Link href={`/admin/revision/${post.id}?producto=${p.id}`} className="font-medium underline">Volver al mensaje</Link>
        </Notice>
      )}
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Section title="Ficha">
          <ActionForm action={updateProduct} hidden={version}>
            <ProductFields product={p} categories={categories} />
            <SelectField name="status" label="Estado" options={Object.entries(productStatus).map(([value, { label }]) => ({ value, label }))} defaultValue={p.status} hint="Si no está activo, tampoco se ven su Favorito ni sus chollos." />
            <SubmitButton>Guardar</SubmitButton>
          </ActionForm>
        </Section>
        <div className="space-y-5">
          <Section title={p.store ? `Enlace de ${p.store}` : "Enlace de Amazon"}>
            <Details
              items={[
                ...(p.store ? [] : [["ASIN", p.asin] as [string, string | null]]),
                ["Comprobado", p.verified_on && `${formatDate(p.verified_on)}, ${p.verification_method === "manual" ? "a mano" : "siguiendo el enlace"}`],
                ["Referencia", p.verification_reference],
              ]}
            />
            {p.store_url && (
              <a href={p.store_url} target="_blank" rel="noopener noreferrer" className={buttonClass({ variant: "outline", size: "sm", className: "mt-4" })}>
                Abrir el producto sin enlace de afiliado
              </a>
            )}
            {p.asin && (
              // Sin etiqueta de afiliado: las visitas propias no deben contar como recomendación.
              <a href={amazonProductUrl(p.asin, null)!} target="_blank" rel="noopener noreferrer" className={buttonClass({ variant: "outline", size: "sm", className: "mt-4" })}>
                Abrir la ficha sin etiqueta de afiliado
              </a>
            )}
            {(p.asin || p.store_url) && p.link_status !== "verified" && (
              <ActionForm action={verifyLink} hidden={version} className="mt-5 flex flex-col gap-3 border-t border-line pt-4">
                <TextField name="reference" label="Qué has comprobado" hint="Por ejemplo: título y foto coinciden." />
                <CheckField name="confirmed" label={`He abierto la ficha en ${p.store ?? "Amazon"} y es este producto`} />
                {p.status === "pending_review" && <CheckField name="activate" label="Activar también el producto" />}
                <SubmitButton size="sm">Marcar como verificado</SubmitButton>
              </ActionForm>
            )}
            {p.link_status !== "pending_review" && (
              <div className="mt-5 border-t border-line pt-4">
                <ActionButton action={unverifyLink} fields={version} confirm="Su botón dejará de mostrarse hasta que se compruebe.">Marcar como no verificado</ActionButton>
              </div>
            )}
            {!p.store && <details className="mt-4 border-t border-line pt-3">
              <summary className="min-h-11 cursor-pointer py-2.5 text-label font-medium text-accent-strong md:min-h-0">Cambiar el ASIN</summary>
              <ActionForm action={changeAsin} hidden={version} className="mt-2 flex flex-col gap-3">
                <TextField name="asin" label="ASIN o dirección de la ficha" hint="El enlace quedará sin verificar hasta que lo compruebes." />
                <SubmitButton size="sm" variant="outline">Cambiar el ASIN</SubmitButton>
              </ActionForm>
            </details>}
          </Section>
          <Section title="Dónde aparece">
            <Rows label="Dónde aparece">
              {p.favorites && <RowItem href={`/admin/favoritos/${p.favorites.id}`} title="Favoritos" badges={<Badge {...favoriteStatus[p.favorites.status]} />} />}
              {p.deals.map((d) => <RowItem key={d.id} href={`/admin/chollos/${d.id}`} title={d.headline} badges={<Badge {...dealStatus[d.status]} />} />)}
              {!p.favorites && p.deals.length === 0 && <RowItem title="En ningún sitio todavía" />}
            </Rows>
            <div className="mt-4 flex flex-wrap items-start gap-2">
              {!p.favorites && <ActionButton action={addFavorite} fields={{ product_id: p.id }}>Añadir a Favoritos</ActionButton>}
              <Link href={`/admin/chollos/nuevo?producto=${p.id}`} className={buttonClass({ variant: "outline", size: "sm" })}>Crear un chollo</Link>
            </div>
          </Section>
          <Section title="Origen">
            <Details items={[["Identificador", p.app_id], ["Dirección en la web", `/producto/${p.slug}`], ["Procedencia", p.source_reference], ["Alta", formatDateTime(p.created_at)]]} />
          </Section>
        </div>
      </div>
      {role === "owner" && <RecordHistory db={db} table="products" id={p.id} />}
    </>
  );
}
