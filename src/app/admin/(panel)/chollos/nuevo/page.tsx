import type { Metadata } from "next";
import Link from "next/link";
import { createDeal, startDeal } from "@/app/admin/_acciones/catalogo";
import { DealExtraFields, DealFields } from "@/components/admin/deal-fields";
import { ActionForm, SearchSelectField, SubmitButton, TextArea } from "@/components/admin/form";
import { AdminHeader, Notice, Section } from "@/components/admin/ui";
import { requirePanel } from "@/lib/admin/access";
import { fromLocalInput } from "@/lib/admin/forms";
import { categoryOptions, productList, productOption, readParams, rows } from "@/lib/admin/queries";

export const metadata: Metadata = { title: "Crear chollo" };
export const instant = false;

export default async function NewDealPage({ searchParams }: PageProps<"/admin/chollos/nuevo">) {
  const { db } = await requirePanel();
  // `parecidos` y `fin` llegan al buscar el producto de un mensaje pegado.
  const { producto, parecidos, fin } = await readParams(searchParams, "producto", "parecidos", "fin");
  const [categories, products] = await Promise.all([categoryOptions(db), productList(db)]);
  const chosen = products.find((p) => p.id === producto);
  const similar = products.filter((p) => parecidos.split(",").includes(p.id));
  const repeated = chosen ? rows(await db.from("deals").select("id, headline").eq("product_id", chosen.id).eq("status", "published").limit(1))[0] : undefined;
  return (
    <div className="max-w-3xl space-y-5">
      <AdminHeader title="Crear chollo" back={{ href: "/admin/chollos", label: "Chollos" }} description="Se guarda en pausa. Podrás revisarlo y publicarlo después." />
      <Section title="Empezar con un mensaje" description="Opcional. Pega el mensaje entero o solo el enlace de Amazon, aunque esté acortado, y se busca su producto. El texto no se guarda ni se copia al chollo.">
        <ActionForm action={startDeal}>
          <TextArea name="message" label="Mensaje o enlace" rows={4} />
          <SubmitButton variant="outline" busy="Buscando…">Buscar el producto</SubmitButton>
        </ActionForm>
      </Section>
      {chosen && repeated && (
        <Notice tone="warning">
          Ya hay un chollo publicado de este producto: <Link href={`/admin/chollos/${repeated.id}`} className="font-medium underline">{repeated.headline}</Link>.
        </Notice>
      )}
      <Section title="Datos">
        {/* La clave rehace el formulario al volver de buscar con otro producto. */}
        <ActionForm key={`${producto} ${parecidos} ${fin}`} action={createDeal}>
          <SearchSelectField name="product_id" label="Producto" options={products.map(productOption)} suggested={{ label: "Parecidos al mensaje", options: similar.map(productOption) }} defaultValue={chosen?.id} placeholder="Elige uno" />
          <DealFields deal={{ category_id: chosen?.category_id }} categories={categories} suggestedEnd={fromLocalInput(fin).ok ? fin : null} />
          <DealExtraFields />
          <SubmitButton>Crear en pausa</SubmitButton>
        </ActionForm>
      </Section>
    </div>
  );
}
