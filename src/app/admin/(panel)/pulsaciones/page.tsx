import type { Metadata } from "next";
import { AdminHeader, Empty, Notice, RowItem, Rows } from "@/components/admin/ui";
import { requirePanel } from "@/lib/admin/access";
import { rows } from "@/lib/admin/queries";
import { allRows } from "@/lib/all-rows";
import { pageLabel, totals } from "@/lib/clicks";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Pulsaciones" };
export const instant = false;

const DAYS = 30;
const SHOWN = 50;
const times = (n: number) => <span className="tabular-nums">{n === 1 ? "1 pulsación" : `${n.toLocaleString("es-ES")} pulsaciones`}</span>;

export default async function ClicksPage() {
  const { db } = await requirePanel();
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Madrid" });
  const first = new Date(Date.parse(today) - (DAYS - 1) * 86_400_000).toISOString().slice(0, 10);
  const result = await allRows((from, to) =>
    db.from("amazon_clicks").select("page, clicks, product_id, products(name)").gte("day", first).order("day").order("product_id").order("page").range(from, to),
  );
  // La tabla llega con la migración 0010: sin ella, el resto del panel funciona igual.
  const missing = result.error?.code === "PGRST205" || result.error?.code === "42P01";
  const clicks = missing ? [] : rows(result);
  const names = new Map(clicks.map((c) => [c.product_id, c.products?.name ?? "Producto"]));
  const products = totals(clicks, (c) => c.product_id);
  const pages = totals(clicks, (c) => c.page);
  const total = clicks.reduce((sum, c) => sum + c.clicks, 0);

  return (
    <>
      <AdminHeader title="Pulsaciones" description={`Veces que se ha pulsado «Ver en Amazon» en los últimos ${DAYS} días, desde el ${formatDate(first)}.`} />
      <Notice>No son ventas: esas solo se ven en tu cuenta de Afiliados. El recuento es anónimo y orientativo, e incluye tus propias pulsaciones.</Notice>
      {missing ? (
        <Empty>El recuento no está en marcha: falta aplicar la migración 0010 en Supabase.</Empty>
      ) : total === 0 ? (
        <Empty>Nadie ha pulsado todavía un enlace a Amazon en este periodo.</Empty>
      ) : (
        <>
          <p className="mb-6 text-body">
            En total, <strong>{times(total)}</strong>.
          </p>
          <div className="grid items-start gap-8 xl:grid-cols-2">
            <section>
              <h2 className="mb-3 text-heading font-semibold">Por producto</h2>
              <Rows label="Pulsaciones por producto">
                {products.slice(0, SHOWN).map((p) => (
                  <RowItem key={p.key} href={`/admin/productos/${p.key}`} title={names.get(p.key)} actions={times(p.clicks)} />
                ))}
              </Rows>
              {products.length > SHOWN && <p className="mt-2 text-caption text-muted">Se enseñan los {SHOWN} con más pulsaciones, de {products.length}.</p>}
            </section>
            <section>
              <h2 className="mb-3 text-heading font-semibold">Por página</h2>
              <Rows label="Pulsaciones por página">
                {pages.slice(0, SHOWN).map((p) => (
                  <RowItem key={p.key} title={pageLabel(p.key) ?? p.key} detail={p.key.startsWith("/guias/") ? "Guía de compra" : p.key.startsWith("/categoria/") ? "Categoría" : undefined} actions={times(p.clicks)} />
                ))}
              </Rows>
            </section>
          </div>
        </>
      )}
    </>
  );
}
