import type { Metadata } from "next";
import Link from "next/link";
import { archiveDuplicate, keepBoth } from "@/app/admin/_acciones/catalogo";
import { ActionButton } from "@/components/admin/form";
import { AdminHeader, Badge, Empty, RowItem, Rows } from "@/components/admin/ui";
import { allRows } from "@/lib/all-rows";
import { requirePanel } from "@/lib/admin/access";
import { gaps, missing, possibleDuplicates } from "@/lib/admin/completeness";
import { productStatus } from "@/lib/admin/labels";
import { rows } from "@/lib/admin/queries";
import { CLICK_DAYS, recentClicks } from "@/lib/admin/recent-clicks";
import { buttonClass } from "@/components/button";
import { totals } from "@/lib/clicks";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "Completar fichas" };
export const instant = false;

const MAX_PAIRS = 20;
const MAX_CLICKED = 10;
const gapName = Object.fromEntries(gaps.map((g) => [g.value, g.short]));

export default async function CompletePage() {
  const { db } = await requirePanel();
  const [found, { clicks }] = await Promise.all([
    allRows((from, to) =>
      db
        .from("products")
        .select("id, name, brand, asin, description, status, link_status, category_id, keywords, review_notes, created_at, updated_at, favorites(status), deals(status)")
        .order("name")
        .order("id")
        .range(from, to),
    ),
    recentClicks(db),
  ]);
  const products = rows(found);
  const byId = new Map(products.map((p) => [p.id, p]));
  // Las incompletas que más se pulsan: por ahí conviene empezar.
  const clicked = totals(clicks ?? [], (c) => c.product_id)
    .flatMap(({ key, clicks }) => {
      const product = byId.get(key);
      const lacks = product ? missing(product) : [];
      return product && lacks.length > 0 ? [{ id: key, name: product.name, lacks, clicks }] : [];
    })
    .slice(0, MAX_CLICKED);
  const incomplete = products.map(missing).filter((m) => m.length > 0);
  const counted = gaps.map((g) => ({ ...g, count: incomplete.filter((m) => m.includes(g.value)).length })).filter((g) => g.count > 0);
  const pairs = possibleDuplicates(products);

  return (
    <div className="max-w-4xl">
      <AdminHeader title="Completar fichas" description="Lo que falta en los productos sin archivar. Cada fila abre esos productos para corregirlos todos a la vez." />
      {counted.length === 0 ? <Empty>Todas las fichas están completas.</Empty> : (
        <Rows label="Qué falta">
          {counted.map((g) => (
            // El enlace se comprueba producto a producto, en su ficha.
            <RowItem key={g.value} href={`/admin/productos${g.value === "enlace" ? "" : "/varios"}?falta=${g.value}`} title={g.title} detail={g.why} badges={<Badge label={g.count === 1 ? "1 producto" : `${g.count} productos`} tone={g.value === "enlace" ? "warning" : "neutral"} />} />
          ))}
        </Rows>
      )}

      {clicked.length > 0 && (
        <section className="mt-8" aria-labelledby="mas-pulsadas">
          <h2 id="mas-pulsadas" className="mb-1 text-heading font-semibold">Empieza por estas</h2>
          <p className="mb-3 text-label text-muted">Las fichas incompletas que más se han pulsado en «Ver en Amazon» en los últimos {CLICK_DAYS} días.</p>
          <Rows label="Incompletas más pulsadas">
            {clicked.map((p) => (
              <RowItem
                key={p.id}
                href={`/admin/productos/${p.id}`}
                title={p.name}
                detail={`Falta: ${p.lacks.map((g) => gapName[g]).join(", ")}`}
                badges={<Badge label={p.clicks === 1 ? "1 pulsación" : `${p.clicks.toLocaleString("es-ES")} pulsaciones`} tone="neutral" />}
              />
            ))}
          </Rows>
          <Link href={`/admin/productos/varios?productos=${clicked.map((p) => p.id).join(",")}`} className={`mt-3 ${buttonClass({ variant: "soft" })}`}>{clicked.length === 1 ? "Corregirla" : "Corregirlas a la vez"}</Link>
        </section>
      )}

      <h2 className="mb-1 mt-8 text-heading font-semibold">Posibles duplicados</h2>
      <p className="mb-3 text-label text-muted">
        Productos con nombres casi iguales y distinto ASIN. Pueden ser el mismo o variantes, como otro color. Al archivar uno deja de verse en la web.
        {pairs.length > MAX_PAIRS && ` Se enseñan ${MAX_PAIRS} de ${pairs.length} parejas.`}
      </p>
      {pairs.length === 0 ? <Empty>No hay productos que parezcan repetidos.</Empty> : (
        <ul aria-label="Posibles duplicados" className="space-y-3">
          {pairs.slice(0, MAX_PAIRS).map((pair) => (
            <li key={pair.map((p) => p.id).join()} className="rounded-card border border-line bg-panel p-4">
              <div className="grid gap-4 sm:grid-cols-2">
                {pair.map((p) => (
                  <div key={p.id} className="flex min-w-0 flex-col items-start gap-2">
                    <div className="min-w-0 max-w-full">
                      <Link href={`/admin/productos/${p.id}`} className="inline-flex min-h-11 max-w-full items-center break-words font-medium hover:text-accent-strong hover:underline md:min-h-0">
                        {p.name}
                      </Link>
                      <p className="text-caption text-muted">{[p.brand, p.asin ?? "Sin ASIN", `Alta: ${formatDateTime(p.created_at)}`].filter(Boolean).join(" · ")}</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge {...productStatus[p.status]} />
                      {p.favorites?.status === "published" && <Badge label="En Favoritos" tone="neutral" />}
                      {p.deals.some((d) => d.status === "published") && <Badge label="Con chollo publicado" tone="warning" />}
                    </div>
                    <ActionButton
                      action={archiveDuplicate}
                      describe={`${p.name}, ${p.asin ?? "sin ASIN"}`}
                      fields={{ id: p.id, updated_at: p.updated_at }}
                      confirm={p.deals.some((d) => d.status === "published") ? "Su chollo publicado también dejará de verse." : undefined}
                    >
                      Archivar este
                    </ActionButton>
                  </div>
                ))}
              </div>
              <div className="mt-4 border-t border-line pt-3">
                <ActionButton action={keepBoth} describe={`${pair[0].name}: no son el mismo`} fields={{ id: pair[0].id, other: pair[1].id }} variant="ghost">
                  Son distintos, conservar los dos
                </ActionButton>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
