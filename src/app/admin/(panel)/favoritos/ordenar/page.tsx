import type { Metadata } from "next";
import Link from "next/link";
import { FavoriteArranger } from "@/components/admin/favorite-arranger";
import { AdminHeader, Empty } from "@/components/admin/ui";
import { allRows } from "@/lib/all-rows";
import { requirePanel } from "@/lib/admin/access";
import { categoryOptions, readParams, rows, withParams } from "@/lib/admin/queries";
import { byWebOrder } from "@/lib/admin/reorder";

export const metadata: Metadata = { title: "Ordenar Favoritos" };
export const instant = false;

export default async function ArrangePage({ searchParams }: PageProps<"/admin/favoritos/ordenar">) {
  const { db } = await requirePanel();
  const { categoria } = await readParams(searchParams, "categoria");
  const [categories, favorites] = await Promise.all([
    categoryOptions(db),
    allRows((from, to) => db.from("favorites").select("id, category_id, sort_order, featured, published_at, updated_at, products(name, status)").eq("status", "published").order("id").range(from, to)),
  ]);
  // Los de un producto sin activar no se ven en la web: ordenarlos confundiría.
  const shown = rows(favorites).filter((x) => x.products.status === "active");
  const current = categories.some((c) => c.value === categoria) ? categoria : (categories[0]?.value ?? "");
  const items = shown
    .filter((x) => x.category_id === current)
    .map((x) => ({ id: x.id, name: x.products.name, order: x.sort_order, publishedAt: x.published_at, featured: x.featured, version: x.updated_at }))
    .sort(byWebOrder);
  const featured = shown.filter((x) => x.featured).length;

  return (
    <div className="max-w-3xl">
      <AdminHeader
        title="Ordenar Favoritos"
        back={{ href: "/admin/favoritos", label: "Favoritos" }}
        description={`Los primeros de cada categoría se ven antes en la web. La portada enseña 6 de los ${featured} marcados: empieza por el primero de cada sección del menú y no repite los que ya salen como chollo.`}
      />
      <nav aria-label="Categorías" className="mb-4 flex flex-wrap gap-1">
        {categories.map((c) => (
          <Link
            key={c.value}
            href={withParams("/admin/favoritos/ordenar", { categoria: c.value })}
            aria-current={c.value === current ? "page" : undefined}
            className={`inline-flex h-11 items-center rounded-control px-3 text-label md:h-9 ${c.value === current ? "bg-active font-semibold text-accent-strong" : "font-medium text-ink-soft hover:bg-hover"}`}
          >
            {c.label}
          </Link>
        ))}
      </nav>
      {items.length === 0 ? <Empty>No hay Favoritos activos en esta categoría.</Empty> : (
        // Si entra o sale un producto, la lista vuelve a empezar desde lo guardado.
        <FavoriteArranger key={`${current} ${items.map((i) => i.id).sort().join()}`} category={current} items={items} />
      )}
    </div>
  );
}
