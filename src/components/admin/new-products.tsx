import Link from "next/link";
import { setFavoriteStatus } from "@/app/admin/_acciones/catalogo";
import { allRows } from "@/lib/all-rows";
import type { Db } from "@/lib/admin/access";
import { gaps, missing } from "@/lib/admin/completeness";
import { favoriteOrigin, favoriteStatus, productStatus } from "@/lib/admin/labels";
import { periodRange, periods, type Period } from "@/lib/admin/period";
import { rows, withParams } from "@/lib/admin/queries";
import { formatDateTime } from "@/lib/format";
import { buttonClass } from "../button";
import { ActionButton } from "./form";
import { Badge, Empty, RowItem, Rows } from "./ui";

const MAX = 5;
const sources: { origin: string; one: string; many: string }[] = [
  { origin: "users", one: "del grupo", many: "del grupo" },
  { origin: "channel", one: "de un canal", many: "de canales" },
  { origin: "panel", one: "del panel", many: "del panel" },
];
const gapName = Object.fromEntries(gaps.map((g) => [g.value, g.short]));

/** Productos nuevos de hoy, de ayer o de la semana, con lo que les falta y la forma de retirarlos. */
export async function NewProducts({ db, period, now }: { db: Db; period: Period; now: number }) {
  const { from, to } = periodRange(period, now);
  const products = rows(
    await allRows((first, last) =>
      db
        .from("products")
        .select("id, name, brand, description, status, link_status, category_id, keywords, created_at, favorites(id, status, origin, updated_at)")
        .gte("created_at", from)
        .lt("created_at", to)
        .order("created_at", { ascending: false })
        .order("id")
        .range(first, last),
    ),
  );
  const originOf = (p: (typeof products)[number]) => (p.favorites && p.favorites.origin !== "editorial" ? p.favorites.origin : "panel");
  const counts = sources
    .map((s) => ({ ...s, count: products.filter((p) => originOf(p) === s.origin).length }))
    .filter((s) => s.count > 0)
    .map((s) => `${s.count} ${s.count === 1 ? s.one : s.many}`);
  const incomplete = products.filter((p) => missing(p).length > 0).length;

  return (
    <section className="mt-8" aria-labelledby="novedades">
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1">
        <h2 id="novedades" className="text-heading font-semibold">Productos nuevos</h2>
        <nav aria-label="Días" className="flex gap-1">
          {periods.map((p) => (
            <Link
              key={p.value}
              href={p.value === "hoy" ? "/admin" : `/admin?dias=${p.value}`}
              scroll={false}
              aria-current={p.value === period ? "page" : undefined}
              className={`inline-flex h-11 items-center rounded-control px-3 text-label md:h-9 ${p.value === period ? "bg-active font-semibold text-accent-strong" : "font-medium text-ink-soft hover:bg-hover"}`}
            >
              {p.label}
            </Link>
          ))}
        </nav>
      </div>
      {products.length === 0 ? <Empty>{period === "hoy" ? "Hoy no ha entrado ningún producto." : period === "ayer" ? "Ayer no entró ningún producto." : "No ha entrado ningún producto en los últimos 7 días."}</Empty> : (
        <>
          <p className="mb-3 text-label text-muted">
            {products.length === 1 ? "1 producto" : `${products.length} productos`}: {counts.join(", ")}.{incomplete > 0 && ` ${incomplete} con la ficha incompleta.`}
          </p>
          <Rows label="Productos nuevos">
            {products.slice(0, MAX).map((p) => {
              const lacks = missing(p).map((g) => gapName[g]);
              const origin = originOf(p);
              const favorite = p.favorites;
              return (
                <RowItem
                  key={p.id}
                  href={`/admin/productos/${p.id}`}
                  title={p.name}
                  detail={[origin === "panel" ? "Añadido en el panel" : favoriteOrigin[origin], formatDateTime(p.created_at), lacks.length > 0 && `Falta: ${lacks.join(", ")}`].filter(Boolean).join(" · ")}
                  badges={p.status !== "active" ? <Badge {...productStatus[p.status]} /> : favorite ? <Badge {...favoriteStatus[favorite.status]} /> : <Badge label="Fuera de Favoritos" tone="neutral" />}
                  actions={
                    favorite?.status === "published" && (
                      <ActionButton action={setFavoriteStatus} describe={p.name} fields={{ id: favorite.id, updated_at: favorite.updated_at, status: "archived" }}>
                        Desactivar
                      </ActionButton>
                    )
                  }
                />
              );
            })}
          </Rows>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href={withParams("/admin/productos/varios", { alta: period })} className={buttonClass({ variant: "soft" })}>Corregirlos a la vez</Link>
            <Link href={withParams("/admin/mensaje", { alta: period })} className={buttonClass({ variant: "outline" })}>Preparar un mensaje</Link>
            {products.length > MAX && <Link href={withParams("/admin/productos", { alta: period })} className={buttonClass({ variant: "outline" })}>Ver los {products.length}</Link>}
          </div>
        </>
      )}
    </section>
  );
}
