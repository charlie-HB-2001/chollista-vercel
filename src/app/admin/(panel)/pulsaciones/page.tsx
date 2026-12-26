import type { Metadata } from "next";
import Link from "next/link";
import { AdminHeader, Empty, Notice, RowItem, Rows } from "@/components/admin/ui";
import { requirePanel } from "@/lib/admin/access";
import { readParams } from "@/lib/admin/queries";
import { CLICK_DAYS, recentClicks } from "@/lib/admin/recent-clicks";
import { clicksByDay, pageLabel, totals } from "@/lib/clicks";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Pulsaciones" };
export const instant = false;

const SHOWN = 50;
const periods = [
  { days: 1, label: "Hoy" },
  { days: 7, label: "7 días" },
  { days: CLICK_DAYS, label: `${CLICK_DAYS} días` },
];
/** p. ej. «vie, 25 dic». */
const dayName = new Intl.DateTimeFormat("es-ES", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const times = (n: number) => <span className="tabular-nums">{n === 1 ? "1 pulsación" : `${n.toLocaleString("es-ES")} pulsaciones`}</span>;

export default async function ClicksPage({ searchParams }: PageProps<"/admin/pulsaciones">) {
  const { db } = await requirePanel();
  const { dias } = await readParams(searchParams, "dias");
  const period = periods.find((p) => String(p.days) === dias)?.days ?? CLICK_DAYS;
  const { today, first, clicks: counted } = await recentClicks(db, period);
  const clicks = counted ?? [];
  const names = new Map(clicks.map((c) => [c.product_id, c.products?.name ?? "Producto"]));
  const products = totals(clicks, (c) => c.product_id);
  const pages = totals(clicks, (c) => c.page);
  const days = clicksByDay(clicks, today);
  const most = Math.max(...days.map((d) => d.clicks));
  const total = clicks.reduce((sum, c) => sum + c.clicks, 0);

  return (
    <>
      <AdminHeader title="Pulsaciones" description={`Veces que se ha pulsado «Ver en Amazon» ${period === 1 ? "hoy" : `en los últimos ${period} días, desde el ${formatDate(first)}`}.`} />
      <Notice>No son ventas: esas solo se ven en tu cuenta de Afiliados. El recuento es anónimo y orientativo, e incluye tus propias pulsaciones.</Notice>
      <nav aria-label="Periodo" className="mb-5 flex gap-1">
        {periods.map((p) => (
          <Link
            key={p.days}
            href={`/admin/pulsaciones?dias=${p.days}`}
            scroll={false}
            aria-current={p.days === period ? "page" : undefined}
            className={`inline-flex h-11 items-center rounded-control px-3 text-label md:h-9 ${p.days === period ? "bg-active font-semibold text-accent-strong" : "font-medium text-ink-soft hover:bg-hover"}`}
          >
            {p.label}
          </Link>
        ))}
      </nav>
      {counted === null ? (
        <Empty>El recuento no está en marcha: falta aplicar la migración 0010 en Supabase.</Empty>
      ) : total === 0 ? (
        <Empty>Nadie ha pulsado todavía un enlace a Amazon en este periodo.</Empty>
      ) : (
        <>
          <p className="mb-6 text-body">
            En total, <strong>{times(total)}</strong>.
          </p>
          {period > 1 && (
            <section className="mb-8 max-w-4xl">
              <h2 className="mb-1 text-heading font-semibold">Día a día</h2>
              <p className="mb-3 text-label text-muted">Compáralo con lo que mandaste ese día a tus grupos. Debajo, el producto más pulsado.</p>
              {/* La última columna tiene ancho fijo: si no, cada barra se mediría con otra escala. */}
              <ul aria-label="Pulsaciones por día" className="divide-y divide-line rounded-card border border-line bg-panel">
                {days.map((d) => (
                  <li key={d.day} className="grid grid-cols-[5rem_minmax(0,1fr)_7.5rem] items-center gap-x-3 px-4 py-2.5 text-label">
                    <span>{d.day === today ? "Hoy" : dayName.format(new Date(d.day))}</span>
                    <span aria-hidden>
                      {d.clicks > 0 && <span className="block h-3 min-w-1 rounded-r-[4px] bg-accent" style={{ width: `${(d.clicks / most) * 100}%` }} />}
                    </span>
                    <span className="text-right">{times(d.clicks)}</span>
                    {d.top && <span className="col-start-2 col-end-4 truncate text-caption text-muted">{names.get(d.top)}</span>}
                  </li>
                ))}
              </ul>
            </section>
          )}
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
