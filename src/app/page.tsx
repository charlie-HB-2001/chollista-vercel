import Link from "next/link";
import { ArrowRight, BadgePercent, ShieldCheck, Star, Link2, Ban } from "lucide-react";
import { AffiliateNote } from "@/components/affiliate-note";
import { CategoryCard } from "@/components/category-card";
import { JsonLd } from "@/components/json-ld";
import { SectionTitle } from "@/components/page-header";
import { ProductGrid } from "@/components/product-grid";
import { categoryGroups } from "@/data/category-groups";
import { dealListing, favoriteListing } from "@/lib/listing";
import { getDeals, getFavorites, getFeaturedFavorites, getLatestDeals } from "@/lib/repository";
import { site } from "@/lib/site";

export const metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  const favs = await getFavorites();
  const deals = await getDeals();
  const featured = await getFeaturedFavorites(8);
  const latest = await getLatestDeals(4);

  const quick = [
    { href: "/chollos", title: "Chollos", text: "Ofertas recientes con su fecha, buscador y categorías.", count: `${deals.length} ofertas`, Icon: BadgePercent },
    { href: "/favoritos", title: "Favoritos", text: "Catálogo de productos, por categorías.", count: `${favs.length} productos`, Icon: Star },
  ];

  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Organization", name: site.name, url: site.url, logo: `${site.url}/logo-mark.png` }} />

      {/* Bienvenida y accesos rápidos */}
      <section className="mb-8 grid items-center gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-10 lg:pt-3">
        <div>
          <p className="text-label font-medium text-accent-strong">Productos y ofertas de Amazon España</p>
          <h1 className="mt-1.5 max-w-xl text-[1.875rem] font-semibold leading-[1.15] tracking-[-0.03em] md:text-display">Encuentra tu próxima compra sin dar vueltas.</h1>
          <p className="mt-2.5 max-w-lg text-body text-muted md:text-[1rem]">
            Productos y ofertas puntuales de Amazon en un solo sitio, ordenados por categorías.
          </p>
        </div>
        <nav aria-label="Accesos rápidos" className="divide-y divide-line overflow-hidden rounded-panel border border-line bg-panel">
          {quick.map(({ href, title, text, count, Icon }) => (
            <Link key={href} href={href} className="flex items-center gap-3.5 p-4 transition-colors duration-150 -outline-offset-2 hover:bg-accent-softer active:bg-accent-soft">
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-control bg-accent-soft text-accent-strong">
                <Icon size={21} strokeWidth={1.75} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline gap-2">
                  <span className="font-semibold">{title}</span>
                  <span className="tabular text-caption text-muted">{count}</span>
                </span>
                <span className="block text-label text-muted">{text}</span>
              </span>
              <ArrowRight size={18} strokeWidth={1.75} className="shrink-0 text-muted" aria-hidden />
            </Link>
          ))}
        </nav>
      </section>

      <section className="mb-9">
        <SectionTitle title="Categorías" />
        <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-6">
          {categoryGroups.map((g) => (
            <li key={g.id}>
              <CategoryCard group={g} count={[...favs, ...deals].filter((x) => g.categories.includes(x.categoryId)).length} />
            </li>
          ))}
        </ul>
      </section>

      <AffiliateNote />

      <section className="mb-9">
        <SectionTitle title="Últimos chollos" count={deals.length} href="/chollos" linkLabel="Ver todos" />
        <ProductGrid items={latest.map(dealListing)} stretch />
      </section>

      <section className="mb-9">
        <SectionTitle title="Favoritos destacados" href="/favoritos" linkLabel="Ver catálogo" />
        <ProductGrid items={featured.map(favoriteListing)} />
      </section>

      {/* Principios */}
      <section aria-label="Cómo elegimos" className="grid gap-x-8 gap-y-5 border-t border-line pt-7 md:grid-cols-3">
        {[
          { Icon: ShieldCheck, t: "Todo ordenado", d: "Reunimos productos y ofertas publicados en canales especializados y los organizamos por categorías." },
          { Icon: Ban, t: "Datos honestos", d: "No publicamos precios que no hayamos podido obtener de Amazon. El precio actual está en su ficha." },
          { Icon: Link2, t: "Enlace directo", d: "Los botones abren la ficha del producto en Amazon España." },
        ].map(({ Icon, t, d }) => (
          <div key={t} className="flex gap-3">
            <Icon size={18} strokeWidth={1.75} className="mt-0.5 shrink-0 text-accent" aria-hidden />
            <div>
              <p className="text-label font-semibold">{t}</p>
              <p className="mt-0.5 text-label text-muted">{d}</p>
            </div>
          </div>
        ))}
      </section>
    </>
  );
}
