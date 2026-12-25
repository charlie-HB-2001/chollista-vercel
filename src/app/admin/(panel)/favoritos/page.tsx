import type { Metadata } from "next";
import Link from "next/link";
import { addFavorite, setFavoriteStatus, updateFavorites } from "@/app/admin/_acciones/catalogo";
import { ActionButton, ActionForm, SearchSelectField, SubmitButton } from "@/components/admin/form";
import { MarkedRows } from "@/components/admin/marked-rows";
import { AdminHeader, Badge, Empty, Filters, Pager } from "@/components/admin/ui";
import { buttonClass } from "@/components/button";
import { allRows } from "@/lib/all-rows";
import { requirePanel } from "@/lib/admin/access";
import { favoriteOrigin, favoriteStatus, productStatus } from "@/lib/admin/labels";
import { categoryOptions, matches, paginate, productOptions, readParams, rows, withParams } from "@/lib/admin/queries";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "Favoritos" };
export const instant = false;

export default async function FavoritesPage({ searchParams }: PageProps<"/admin/favoritos">) {
  const { db } = await requirePanel();
  const { q, estado, categoria, origen, orden, pagina } = await readParams(searchParams, "q", "estado", "categoria", "origen", "orden", "pagina");
  const [categories, products, favorites] = await Promise.all([
    categoryOptions(db),
    productOptions(db),
    allRows((from, to) => db.from("favorites").select("id, product_id, category_id, status, featured, sort_order, origin, created_at, updated_at, products(name, brand, asin, status)").order("sort_order").order("id").range(from, to)),
  ]);
  const all = rows(favorites);
  const found = all.filter((x) => (!estado || x.status === estado) && (!categoria || x.category_id === categoria) && (!origen || (origen === "telegram" ? x.origin !== "editorial" : x.origin === origen)) && matches(q, x.products.name, x.products.brand, x.products.asin));
  if (orden === "recientes") found.sort((a, b) => b.created_at.localeCompare(a.created_at));
  const { items, page, pages } = paginate(found, pagina);
  const included = new Set(all.map((x) => x.product_id));
  const names = Object.fromEntries(categories.map((c) => [c.value, c.label]));

  return (
    <>
      <AdminHeader title="Favoritos" description={`${found.length} en la lista. Activar o desactivar uno no cambia su producto ni sus chollos. Lo que desactivas deja de verse en la web y Telegram no puede volver a publicarlo.`} action={<Link href={withParams("/admin/favoritos/ordenar", { categoria })} className={buttonClass({ variant: "outline" })}>Ordenar y portada</Link>} />
      <Filters
        action="/admin/favoritos"
        query={q}
        placeholder="Nombre, marca o ASIN"
        selects={[
          { name: "estado", label: "Estado", value: estado, options: Object.entries(favoriteStatus).map(([value, { label }]) => ({ value, label })) },
          { name: "categoria", label: "Categoría", value: categoria, options: categories },
          { name: "origen", label: "Origen", value: origen, options: [{ value: "telegram", label: "Todo lo de Telegram" }, ...Object.entries(favoriteOrigin).map(([value, label]) => ({ value, label }))] },
          { name: "orden", label: "Orden", value: orden, all: "Orden de la web", options: [{ value: "recientes", label: "Más recientes primero" }] },
        ]}
      />
      {items.length === 0 ? <Empty>Ningún Favorito coincide con la búsqueda.</Empty> : (
        <MarkedRows
          label="Favoritos"
          action={updateFavorites}
          messageParam="favoritos"
          choices={[
            { name: "status", label: "Estado", options: [{ value: "published", label: "Activar" }, { value: "archived", label: "Desactivar" }] },
            { name: "featured", label: "Portada", options: [{ value: "si", label: "Destacar" }, { value: "no", label: "Quitar de destacados" }] },
          ]}
          rows={items.map((x) => ({
            id: x.id,
            updatedAt: x.updated_at,
            href: `/admin/favoritos/${x.id}`,
            title: x.products.name,
            detail: [x.origin === "editorial" ? `Orden ${x.sort_order}` : `${favoriteOrigin[x.origin]}, ${formatDateTime(x.created_at)}`, names[x.category_id], x.featured && "Destacado"].filter(Boolean).join(" · "),
            badges: <>{x.products.status !== "active" && <Badge label={`Producto: ${productStatus[x.products.status].label.toLowerCase()}`} tone="warning" />}<Badge {...favoriteStatus[x.status]} /></>,
            actions: (
              <ActionButton action={setFavoriteStatus} describe={x.products.name} fields={{ id: x.id, updated_at: x.updated_at, status: x.status === "published" ? "archived" : "published" }}>
                {x.status === "published" ? "Desactivar" : "Activar"}
              </ActionButton>
            ),
          }))}
        />
      )}
      <Pager page={page} pages={pages} href={(n) => withParams("/admin/favoritos", { q, estado, categoria, origen, orden, pagina: n })} />
      <section className="mt-8 max-w-xl">
        <h2 className="mb-3 text-heading font-semibold">Añadir un producto</h2>
        <ActionForm action={addFavorite}>
          <SearchSelectField name="product_id" label="Producto" placeholder="Elige uno" options={products.filter((p) => !included.has(p.value))} hint="Entra como borrador. Si no está en la lista, créalo antes en Productos." />
          <SubmitButton>Añadir a Favoritos</SubmitButton>
        </ActionForm>
      </section>
    </>
  );
}
