import type { Metadata } from "next";
import Link from "next/link";
import { AdminHeader, Badge, Empty, Filters, Pager, RowItem, Rows } from "@/components/admin/ui";
import { buttonClass } from "@/components/button";
import { allRows } from "@/lib/all-rows";
import { requirePanel } from "@/lib/admin/access";
import { linkStatus, productStatus } from "@/lib/admin/labels";
import { categoryOptions, matches, paginate, readParams, rows, withParams } from "@/lib/admin/queries";

export const metadata: Metadata = { title: "Productos" };
export const instant = false;

const options = (labels: Record<string, { label: string }>) => Object.entries(labels).map(([value, { label }]) => ({ value, label }));

export default async function ProductsPage({ searchParams }: PageProps<"/admin/productos">) {
  const { db } = await requirePanel();
  const { q, estado, enlace, categoria, pagina } = await readParams(searchParams, "q", "estado", "enlace", "categoria", "pagina");
  const [categories, products] = await Promise.all([
    categoryOptions(db),
    allRows((from, to) => db.from("products").select("id, name, brand, asin, status, link_status, category_id, keywords, favorites(status), deals(status)").order("name").order("id").range(from, to)),
  ]);
  const found = rows(products).filter(
    (p) => (!estado || p.status === estado) && (!enlace || p.link_status === enlace) && (!categoria || p.category_id === categoria) && matches(q, p.name, p.brand, p.asin, ...p.keywords),
  );
  const { items, page, pages } = paginate(found, pagina);
  const names = Object.fromEntries(categories.map((c) => [c.value, c.label]));

  return (
    <>
      <AdminHeader title="Productos" description={`${found.length} ${found.length === 1 ? "producto" : "productos"}`} action={<Link href="/admin/productos/nuevo" className={buttonClass()}>Añadir producto</Link>} />
      <Filters
        action="/admin/productos"
        query={q}
        placeholder="Nombre, marca, ASIN o palabra clave"
        selects={[
          { name: "estado", label: "Estado", value: estado, options: options(productStatus) },
          { name: "enlace", label: "Enlace", value: enlace, options: options(linkStatus) },
          { name: "categoria", label: "Categoría", value: categoria, options: categories },
        ]}
      />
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
      <Pager page={page} pages={pages} href={(n) => withParams("/admin/productos", { q, estado, enlace, categoria, pagina: n })} />
    </>
  );
}
