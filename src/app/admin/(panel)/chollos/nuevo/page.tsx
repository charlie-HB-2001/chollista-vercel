import type { Metadata } from "next";
import { createDeal } from "@/app/admin/_acciones/catalogo";
import { DealExtraFields, DealFields } from "@/components/admin/deal-fields";
import { ActionForm, SelectField, SubmitButton } from "@/components/admin/form";
import { AdminHeader, Section } from "@/components/admin/ui";
import { requirePanel } from "@/lib/admin/access";
import { categoryOptions, productOptions, readParams, rows } from "@/lib/admin/queries";

export const metadata: Metadata = { title: "Crear chollo" };
export const instant = false;

export default async function NewDealPage({ searchParams }: PageProps<"/admin/chollos/nuevo">) {
  const { db } = await requirePanel();
  const { producto } = await readParams(searchParams, "producto");
  const [categories, products, all] = await Promise.all([categoryOptions(db), productOptions(db), db.from("products").select("id, category_id")]);
  const chosen = rows(all).find((p) => p.id === producto);
  return (
    <div className="max-w-3xl">
      <AdminHeader title="Crear chollo" back={{ href: "/admin/chollos", label: "Chollos" }} description="Se guarda en pausa. Podrás revisarlo y publicarlo después." />
      <Section title="Datos">
        <ActionForm action={createDeal}>
          <SelectField name="product_id" label="Producto" options={products} defaultValue={chosen?.id} placeholder="Elige uno" />
          <DealFields deal={{ category_id: chosen?.category_id }} categories={categories} />
          <DealExtraFields />
          <SubmitButton>Crear en pausa</SubmitButton>
        </ActionForm>
      </Section>
    </div>
  );
}
