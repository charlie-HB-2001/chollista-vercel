import type { Metadata } from "next";
import { createProduct } from "@/app/admin/_acciones/catalogo";
import { ActionForm, SubmitButton, TextField } from "@/components/admin/form";
import { ProductFields } from "@/components/admin/product-fields";
import { AdminHeader, Section } from "@/components/admin/ui";
import { requirePanel } from "@/lib/admin/access";
import { categoryOptions } from "@/lib/admin/queries";

export const metadata: Metadata = { title: "Añadir producto" };
export const instant = false;

export default async function NewProductPage() {
  const { db } = await requirePanel();
  const categories = await categoryOptions(db);
  return (
    <div className="max-w-3xl">
      <AdminHeader title="Añadir producto" back={{ href: "/admin/productos", label: "Productos" }} description="Entra por revisar y con el enlace sin verificar. Después podrás comprobarlo y activarlo." />
      <Section title="Ficha">
        <ActionForm action={createProduct}>
          <TextField name="asin" label="ASIN o dirección de la ficha en Amazon España" hint="Déjalo vacío si no lo sabes. No valen los enlaces acortados." />
          <ProductFields categories={categories} />
          <SubmitButton>Crear producto</SubmitButton>
        </ActionForm>
      </Section>
    </div>
  );
}
