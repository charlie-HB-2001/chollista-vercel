import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminHeader, Badge, Empty, Notice, RowItem, Rows } from "@/components/admin/ui";
import { buttonClass } from "@/components/button";
import { allRows } from "@/lib/all-rows";
import { requirePanel, type Db } from "@/lib/admin/access";
import { dealStatus, favoriteStatus, productStatus } from "@/lib/admin/labels";
import { matches, rows, withParams } from "@/lib/admin/queries";
import { isValidAsin } from "@/lib/amazon";
import { linksInText } from "@/lib/telegram/paste";
import { linkedProducts } from "@/lib/telegram/short-links";

export const metadata: Metadata = { title: "Buscar" };
export const instant = false;

const MAX = 20;

/** Producto de un enlace pegado, largo o corto, o de un ASIN suelto. */
async function pastedAsin(text: string): Promise<{ isLink: boolean; asin: string | null }> {
  // Una palabra de diez letras también tiene la forma de un ASIN: solo valen los que empiezan como los de Amazon.
  const code = text.toUpperCase();
  if (isValidAsin(code) && /^(?:B0|\d{9})/.test(code)) return { isLink: false, asin: code };
  const links = linksInText(text);
  return { isLink: links.length > 0, asin: links.length > 0 ? ((await linkedProducts(links.slice(0, 1)))[0]?.asin ?? null) : null };
}

async function Results({ db, q }: { db: Db; q: string }) {
  const [products, deals] = await Promise.all([
    allRows((from, to) => db.from("products").select("id, name, brand, asin, status, keywords, favorites(id, status)").order("name").order("id").range(from, to)),
    allRows((from, to) => db.from("deals").select("id, headline, status, products(name, brand, asin)").order("created_at", { ascending: false }).order("id").range(from, to)),
  ]);
  const foundProducts = rows(products).filter((p) => matches(q, p.name, p.brand, p.asin, ...p.keywords));
  const foundDeals = rows(deals).filter((d) => matches(q, d.headline, d.products.name, d.products.brand, d.products.asin));
  if (foundProducts.length + foundDeals.length === 0) return <Empty>Nada coincide con «{q}».</Empty>;
  const more = (path: string, total: number) => total > MAX && <Link href={withParams(path, { q })} className={buttonClass({ variant: "outline", size: "sm", className: "mt-3" })}>Ver los {total}</Link>;
  return (
    <div className="space-y-8">
      {foundProducts.length > 0 && (
        <section>
          <h2 className="mb-3 text-heading font-semibold">Productos</h2>
          <Rows label="Productos encontrados">
            {foundProducts.slice(0, MAX).map((p) => (
              <RowItem
                key={p.id}
                href={`/admin/productos/${p.id}`}
                title={p.name}
                detail={[p.brand, p.asin ?? "Sin ASIN"].filter(Boolean).join(" · ")}
                badges={<>{p.favorites && <Badge label={`Favorito: ${favoriteStatus[p.favorites.status].label.toLowerCase()}`} tone="neutral" />}<Badge {...productStatus[p.status]} /></>}
              />
            ))}
          </Rows>
          {more("/admin/productos", foundProducts.length)}
        </section>
      )}
      {foundDeals.length > 0 && (
        <section>
          <h2 className="mb-3 text-heading font-semibold">Chollos</h2>
          <Rows label="Chollos encontrados">
            {foundDeals.slice(0, MAX).map((d) => <RowItem key={d.id} href={`/admin/chollos/${d.id}`} title={d.headline} detail={d.products.name} badges={<Badge {...dealStatus[d.status]} />} />)}
          </Rows>
          {more("/admin/chollos", foundDeals.length)}
        </section>
      )}
    </div>
  );
}

export default async function SearchPage({ searchParams }: PageProps<"/admin/buscar">) {
  const { db } = await requirePanel();
  const raw = (await searchParams).q;
  // Un enlace de Amazon puede ser mucho más largo que una búsqueda.
  const q = typeof raw === "string" ? raw.trim().slice(0, 2000) : "";
  const { isLink, asin } = q ? await pastedAsin(q) : { isLink: false, asin: null };
  if (asin) {
    const known = await db.from("products").select("id").eq("asin", asin).maybeSingle();
    if (known.data) redirect(`/admin/productos/${known.data.id}`);
  }
  return (
    <div className="max-w-3xl">
      <AdminHeader title="Buscar" description="Busca en productos y chollos. Si pegas un enlace de Amazon, largo o corto, se abre su producto." />
      <form action="/admin/buscar" className="mb-6 flex gap-2">
        <input type="search" name="q" aria-label="Qué buscas" defaultValue={q} autoFocus={!q} placeholder="Nombre, marca, ASIN o enlace" className="h-11 w-full min-w-0 rounded-control border border-line-field bg-panel px-3 text-base text-ink placeholder:text-muted md:text-label" />
        <button type="submit" className={buttonClass()}>Buscar</button>
      </form>
      {asin ? (
        <Notice>
          El producto {asin} no está en el catálogo.{" "}
          <Link href={withParams("/admin/preparar", { enlace: isLink ? q : `https://www.amazon.es/dp/${asin}` })} className="font-medium underline">Prepararlo para publicar</Link>
        </Notice>
      ) : isLink ? (
        <Notice tone="warning">Ese enlace no lleva a la ficha de un producto de Amazon España, o no se ha podido averiguar.</Notice>
      ) : (
        q && <Results db={db} q={q} />
      )}
    </div>
  );
}
