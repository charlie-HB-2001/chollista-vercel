import type { Metadata } from "next";
import Link from "next/link";
import { AdminHeader, Badge, Empty, Filters, Pager, RowItem, Rows } from "@/components/admin/ui";
import { buttonClass } from "@/components/button";
import { formatDate, formatDateTime } from "@/lib/format";
import { allRows } from "@/lib/all-rows";
import { requirePanel } from "@/lib/admin/access";
import { endingFilter, endingOptions } from "@/lib/admin/ending";
import { dealStatus } from "@/lib/admin/labels";
import { categoryOptions, matches, paginate, readParams, rows, withParams } from "@/lib/admin/queries";

export const metadata: Metadata = { title: "Chollos" };
export const instant = false;

export default async function DealsPage({ searchParams }: PageProps<"/admin/chollos">) {
  const { db } = await requirePanel();
  const { q, estado, categoria, fin, pagina } = await readParams(searchParams, "q", "estado", "categoria", "fin", "pagina");
  const [categories, deals] = await Promise.all([
    categoryOptions(db),
    allRows((from, to) => db.from("deals").select("id, headline, status, category_id, published_at, valid_until, source_post_id, products(name, brand, asin)").order("created_at", { ascending: false }).order("id").range(from, to)),
  ]);
  const now = new Date().getTime();
  const found = rows(deals).filter((d) => (!estado || d.status === estado) && (!categoria || d.category_id === categoria) && (!fin || (d.status === "published" && endingFilter(d.valid_until, now) === fin)) && matches(q, d.headline, d.products.name, d.products.brand, d.products.asin));
  const { items, page, pages } = paginate(found, pagina);
  return (
    <>
      <AdminHeader title="Chollos" description={`${found.length} en la lista`} action={<Link href="/admin/chollos/nuevo" className={buttonClass()}>Crear chollo</Link>} />
      <Filters
        action="/admin/chollos"
        query={q}
        placeholder="Titular, producto o ASIN"
        selects={[
          { name: "estado", label: "Estado", value: estado, options: Object.entries(dealStatus).map(([value, { label }]) => ({ value, label })) },
          { name: "categoria", label: "Categoría", value: categoria, options: categories },
          { name: "fin", label: "Fecha de fin", value: fin, options: endingOptions },
        ]}
      />
      {items.length === 0 ? <Empty>Ningún chollo coincide con la búsqueda.</Empty> : (
        <Rows label="Chollos">
          {items.map((d) => {
            const ended = d.valid_until !== null && Date.parse(d.valid_until) <= now;
            return (
              <RowItem
                key={d.id}
                href={`/admin/chollos/${d.id}`}
                title={d.headline}
                detail={[
                  d.products.name,
                  d.published_at && `Publicado el ${formatDate(d.published_at)}`,
                  d.valid_until ? `${ended ? "Terminó" : "Termina"} el ${formatDateTime(d.valid_until)}` : "Sin fecha de fin",
                  d.source_post_id && "De un canal",
                ].filter(Boolean).join(" · ")}
                badges={<>{ended && d.status === "published" && <Badge label="Fecha pasada" tone="warning" />}<Badge {...dealStatus[d.status]} /></>}
              />
            );
          })}
        </Rows>
      )}
      <Pager page={page} pages={pages} href={(n) => withParams("/admin/chollos", { q, estado, categoria, fin, pagina: n })} />
    </>
  );
}
