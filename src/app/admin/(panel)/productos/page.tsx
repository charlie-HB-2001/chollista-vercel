import type { Metadata } from "next";
import Link from "next/link";
import { AdminHeader, Badge, Empty, Filters, Pager, RowItem, Rows } from "@/components/admin/ui";
import { buttonClass } from "@/components/button";
import { requirePanel } from "@/lib/admin/access";
import { linkStatus, productStatus } from "@/lib/admin/labels";
import { filteredProducts } from "@/lib/admin/product-list";
import { paginate, withParams } from "@/lib/admin/queries";

export const metadata: Metadata = { title: "Productos" };
export const instant = false;

export default async function ProductsPage({ searchParams }: PageProps<"/admin/productos">) {
  const { db } = await requirePanel();
  const { categories, found, filters, pagina, selects } = await filteredProducts(db, searchParams);
  const { items, page, pages } = paginate(found, pagina);
  const names = Object.fromEntries(categories.map((c) => [c.value, c.label]));

  return (
    <>
      <AdminHeader
        title="Productos"
        description={`${found.length} ${found.length === 1 ? "producto" : "productos"}`}
        action={
          <div className="flex flex-wrap gap-2">
            {found.length > 0 && <Link href={withParams("/admin/productos/varios", { ...filters, pagina: page > 1 ? page : "" })} className={buttonClass({ variant: "outline" })}>Editar varios</Link>}
            <Link href="/admin/productos/nuevo" className={buttonClass()}>Añadir producto</Link>
          </div>
        }
      />
      <Filters action="/admin/productos" query={filters.q} placeholder="Nombre, marca, ASIN o palabra clave" selects={selects} />
      {items.length === 0 ? <Empty>Ningún producto coincide con la búsqueda.</Empty> : (
        <Rows label="Productos">
          {items.map((p) => (
            <RowItem
              key={p.id}
              href={`/admin/productos/${p.id}`}
              title={p.name}
              detail={[p.brand, p.asin ?? "Sin ASIN", names[p.category_id], p.favorites?.status === "published" && "En Favoritos", p.deals.some((d) => d.status === "published") && "Con chollo"].filter(Boolean).join(" · ")}
              badges={<><Badge {...linkStatus[p.link_status]} /><Badge {...productStatus[p.status]} /></>}
            />
          ))}
        </Rows>
      )}
      <Pager page={page} pages={pages} href={(n) => withParams("/admin/productos", { ...filters, pagina: n })} />
    </>
  );
}
