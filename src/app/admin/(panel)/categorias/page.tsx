import type { Metadata } from "next";
import { createCategory, updateCategory } from "@/app/admin/_acciones/catalogo";
import { ActionForm, CheckField, SubmitButton, TextField } from "@/components/admin/form";
import { AdminHeader, Badge, Section } from "@/components/admin/ui";
import type { Row } from "@/lib/admin/database.types";
import { requirePanel } from "@/lib/admin/access";
import { rows } from "@/lib/admin/queries";

export const metadata: Metadata = { title: "Categorías" };
export const instant = false;

function Fields({ category }: { category?: Row<"categories"> }) {
  return (
    <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_6rem]">
      <TextField name="name" label="Nombre" defaultValue={category?.name} maxLength={60} />
      <TextField name="sort_order" label="Orden" inputMode="numeric" defaultValue={category?.sort_order} />
      <TextField name="description" label="Descripción" defaultValue={category?.description ?? ""} maxLength={200} className="sm:col-span-2" />
    </div>
  );
}

export default async function CategoriesPage() {
  const { db, role } = await requirePanel();
  const categories = rows(await db.from("categories").select("*, products(count)").order("sort_order"));
  return (
    <div className="max-w-3xl">
      <AdminHeader title="Categorías" description="El identificador no se puede cambiar porque los productos dependen de él." />
      <ul className="space-y-3">
        {categories.map((c) => (
          <li key={c.id}>
            <details className="rounded-card border border-line bg-panel">
              <summary className="flex min-h-14 cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2">
                <span className="font-medium">{c.name}</span>
                <span className="text-caption text-muted">{c.id} · {c.products[0].count} productos</span>
                <span className="ml-auto"><Badge label={c.is_active ? "Visible" : "Oculta"} tone={c.is_active ? "positive" : "neutral"} /></span>
              </summary>
              <div className="border-t border-line p-4">
                <ActionForm action={updateCategory} hidden={{ id: c.id, updated_at: c.updated_at }} label={`Editar ${c.name}`}>
                  <Fields category={c} />
                  <CheckField name="is_active" label="Visible" hint="Si la ocultas, sus productos, favoritos y chollos desaparecen de la web hasta que la vuelvas a activar." defaultChecked={c.is_active} />
                  <SubmitButton>Guardar</SubmitButton>
                </ActionForm>
              </div>
            </details>
          </li>
        ))}
      </ul>
      {role === "owner" && (
        <Section title="Crear una categoría" description="Se crea oculta. El menú de la web agrupa las categorías en el código, así que una nueva también habrá que añadirla allí." className="mt-8">
          <ActionForm action={createCategory}>
            <Fields />
            <SubmitButton>Crear categoría</SubmitButton>
          </ActionForm>
        </Section>
      )}
    </div>
  );
}
