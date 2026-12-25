import type { Metadata } from "next";
import { BulkEditor } from "@/components/admin/bulk-editor";
import { AdminHeader, Empty, Filters, Pager } from "@/components/admin/ui";
import { requirePanel } from "@/lib/admin/access";
import { brandFinder } from "@/lib/admin/brands";
import { productStatus } from "@/lib/admin/labels";
import { filteredProducts } from "@/lib/admin/product-list";
import { paginate, withParams } from "@/lib/admin/queries";
import { guessCategory } from "@/lib/telegram/group-rules";

export const metadata: Metadata = { title: "Editar varios productos" };
export const instant = false;

export default async function BulkEditPage({ searchParams }: PageProps<"/admin/productos/varios">) {
  const { db } = await requirePanel();
  const { brands, categories, found, filters, only, pagina, selects } = await filteredProducts(db, searchParams);
  const findBrand = brandFinder(brands);
  const { items, page, pages } = paginate(found, pagina);

  return (
    <>
      <AdminHeader
        title="Editar varios productos"
        back={only.length > 0 ? { href: "/admin/completar", label: "Completar fichas" } : { href: withParams("/admin/productos", filters), label: "Productos" }}
        description={`${found.length} ${found.length === 1 ? "producto" : "productos"}. Cambia lo que quieras y guárdalo todo de una vez: se ve en la web al momento.`}
      />
      {only.length === 0 && <Filters action="/admin/productos/varios" query={filters.q} placeholder="Nombre, marca, ASIN o palabra clave" selects={selects} />}
      {items.length === 0 ? <Empty>Ningún producto coincide con la búsqueda.</Empty> : (
        <BulkEditor
          categories={categories}
          statuses={Object.entries(productStatus).map(([value, { label }]) => ({ value, label }))}
          products={items.map((p) => ({
            id: p.id,
            updatedAt: p.updated_at,
            suggestedBrand: findBrand(p.name),
            suggestedCategory: guessCategory(p.name),
            values: { name: p.name, brand: p.brand ?? "", category_id: p.category_id, status: p.status, description: p.description, keywords: p.keywords.join(", ") },
          }))}
        />
      )}
      <Pager page={page} pages={pages} href={(n) => withParams("/admin/productos/varios", { ...filters, pagina: n })} />
    </>
  );
}
