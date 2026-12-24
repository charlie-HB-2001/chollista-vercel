import type { Metadata } from "next";
import { createProduct } from "@/app/admin/_acciones/catalogo";
import { ActionForm, SubmitButton, TextField } from "@/components/admin/form";
import { ProductFields } from "@/components/admin/product-fields";
import { AdminHeader, Section } from "@/components/admin/ui";
import { requirePanel } from "@/lib/admin/access";
import { categoryOptions, linkedPost, readParams } from "@/lib/admin/queries";
import { asinsFromParam, linkedAsins } from "@/lib/telegram/suggest";

export const metadata: Metadata = { title: "Añadir producto" };
export const instant = false;

export default async function NewProductPage({ searchParams }: PageProps<"/admin/productos/nuevo">) {
  const { db } = await requirePanel();
  const { mensaje, asin } = await readParams(searchParams, "mensaje", "asin");
  const [categories, post] = await Promise.all([categoryOptions(db), linkedPost(db, mensaje)]);
  const asins = [...new Set([...linkedAsins(post?.links ?? []), ...asinsFromParam(asin)])];
  return (
    <div className="max-w-3xl">
      <AdminHeader title="Añadir producto" back={post ? { href: `/admin/revision/${post.id}`, label: "Volver al mensaje" } : { href: "/admin/productos", label: "Productos" }} description="Entra por revisar y con el enlace sin verificar. Después podrás comprobarlo y activarlo." />
      {post && (
        <Section title="Mensaje del que sale" description="Para consultarlo mientras rellenas la ficha. No copies el texto: recibirlo no da permiso para usarlo." className="mb-5">
          <p className="max-h-60 overflow-y-auto whitespace-pre-wrap break-words rounded-control bg-subtle p-3 text-label" tabIndex={0}>{post.text || "Sin texto"}</p>
          {asins.length > 1 && <p className="mt-3 text-label">Enlaza varias fichas: <span className="font-mono">{asins.join(", ")}</span></p>}
          {asins.length === 0 && post.links.length > 0 && <p className="mt-3 text-label text-muted">Su enlace no dice qué producto es. Si está acortado, vuelve al mensaje y averigua a qué producto lleva. Si no, busca el producto en Amazon España y pega aquí la dirección de la ficha.</p>}
        </Section>
      )}
      <Section title="Ficha">
        <ActionForm key={`${post?.id} ${asin}`} action={createProduct} hidden={post ? { post_id: post.id } : undefined}>
          <TextField name="asin" label="ASIN o dirección de la ficha en Amazon España" defaultValue={asins.length === 1 ? asins[0] : undefined} hint="Déjalo vacío si no lo sabes. No valen los enlaces acortados." />
          <ProductFields categories={categories} />
          <SubmitButton>Crear producto</SubmitButton>
        </ActionForm>
      </Section>
    </div>
  );
}
