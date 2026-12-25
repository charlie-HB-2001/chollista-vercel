import type { Metadata } from "next";
import { AdminHeader, Empty, Notice, RowItem, Rows } from "@/components/admin/ui";
import { requirePanel } from "@/lib/admin/access";
import { CLICK_DAYS, recentClicks } from "@/lib/admin/recent-clicks";
import { pageLabel, totals } from "@/lib/clicks";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Pulsaciones" };
export const instant = false;

const SHOWN = 50;
const times = (n: number) => <span className="tabular-nums">{n === 1 ? "1 pulsación" : `${n.toLocaleString("es-ES")} pulsaciones`}</span>;

export default async function ClicksPage() {
  const { db } = await requirePanel();
  const { first, clicks: counted } = await recentClicks(db);
  const clicks = counted ?? [];
  const names = new Map(clicks.map((c) => [c.product_id, c.products?.name ?? "Producto"]));
  const products = totals(clicks, (c) => c.product_id);
  const pages = totals(clicks, (c) => c.page);
  const total = clicks.reduce((sum, c) => sum + c.clicks, 0);

  return (
    <>
      <AdminHeader title="Pulsaciones" description={`Veces que se ha pulsado «Ver en Amazon» en los últimos ${CLICK_DAYS} días, desde el ${formatDate(first)}.`} />
      <Notice>No son ventas: esas solo se ven en tu cuenta de Afiliados. El recuento es anónimo y orientativo, e incluye tus propias pulsaciones.</Notice>
      {counted === null ? (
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
