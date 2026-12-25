import type { Metadata } from "next";
import { setFavoriteStatus, updateFavorite } from "@/app/admin/_acciones/catalogo";
import { ActionButton, ActionForm, CheckField, SelectField, SubmitButton, TextArea, TextField } from "@/components/admin/form";
import { RecordHistory } from "@/components/admin/history";
import { AdminHeader, Badge, RowItem, Rows, Section } from "@/components/admin/ui";
import { formatDateTime } from "@/lib/format";
import { requirePanel } from "@/lib/admin/access";
import { favoriteStatus, productStatus } from "@/lib/admin/labels";
import { categoryOptions, one } from "@/lib/admin/queries";

export const metadata: Metadata = { title: "Favorito" };
export const instant = false;

export default async function FavoritePage({ params }: PageProps<"/admin/favoritos/[id]">) {
  const { db, role } = await requirePanel();
  const { id } = await params;
  const [result, categories] = await Promise.all([db.from("favorites").select("*, products(id, name, status)").eq("id", id).maybeSingle(), categoryOptions(db)]);
  const x = one(result);
  const version = { id: x.id, updated_at: x.updated_at };
  const on = x.status === "published";
  return (
    <div className="max-w-3xl">
      <AdminHeader title={x.products.name} back={{ href: "/admin/favoritos", label: "Favoritos" }} description={x.published_at ? `Publicado el ${formatDateTime(x.published_at)}` : "Nunca se ha publicado"} action={<Badge {...favoriteStatus[x.status]} />} />
      <div className="space-y-5">
        <Section title="En la lista">
          <ActionForm action={updateFavorite} hidden={version}>
            <TextArea name="editorial_note" label="Nota propia" hint="Por qué lo recomendamos. Sin enlaces, máximo 400 caracteres." defaultValue={x.editorial_note ?? ""} />
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField name="category_id" label="Categoría" options={categories} defaultValue={x.category_id} hint="Cambia también en su ficha." />
              <TextField name="sort_order" label="Orden" inputMode="numeric" defaultValue={x.sort_order} hint="Los números menores salen antes." />
            </div>
            <CheckField name="featured" label="Puede salir en la portada" defaultChecked={x.featured} />
            <SubmitButton>Guardar</SubmitButton>
          </ActionForm>
        </Section>
        <Section title="Visibilidad" description="Desactivarlo conserva la nota, el orden y el producto.">
          <ActionButton action={setFavoriteStatus} fields={{ ...version, status: on ? "archived" : "published" }}>{on ? "Desactivar" : "Activar"}</ActionButton>
        </Section>
        <Rows label="Producto">
          <RowItem href={`/admin/productos/${x.products.id}`} title={x.products.name} detail="Producto" badges={<Badge {...productStatus[x.products.status]} />} />
        </Rows>
      </div>
      {role === "owner" && <RecordHistory db={db} table="favorites" id={x.id} />}
    </div>
  );
}
