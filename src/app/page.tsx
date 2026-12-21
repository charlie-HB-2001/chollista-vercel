import Link from "next/link";
import { ArrowRight, BadgePercent, ShieldCheck, Star, Link2, Ban } from "lucide-react";
import { AffiliateNote } from "@/components/affiliate-note";
import { DealCard } from "@/components/deal-card";
import { FavoriteCard } from "@/components/favorite-card";
import { GroupIcon } from "@/components/category-icon";
import { JsonLd } from "@/components/json-ld";
import { SectionTitle } from "@/components/ui";
import { categoryGroups } from "@/data/category-groups";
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

      {/* Bienvenida */}
      <section className="relative mb-8 overflow-hidden rounded-3xl border border-line bg-panel px-6 py-8 shadow-xs md:px-10 md:py-11">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-accent-soft/70 blur-2xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-32 right-40 h-64 w-64 rounded-full bg-[#eef3fa] blur-2xl" />
        <div className="relative max-w-2xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-line bg-canvas px-3 py-1 text-[0.78rem] font-medium text-ink-soft">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden />
            Productos y ofertas de Amazon España
          </p>
          <h1 className="mt-4 text-[1.95rem] font-semibold leading-[1.12] tracking-[-0.03em] md:text-[2.6rem]">
            Encuentra tu próxima compra <span className="text-accent">sin dar vueltas.</span>
          </h1>
          <p className="mt-3 text-[0.98rem] leading-relaxed text-muted md:text-[1.05rem]">
            Productos y ofertas puntuales de Amazon en un solo sitio, ordenados por categorías.
          </p>
        </div>
      </section>

      {/* Accesos rápidos */}
      <section aria-label="Accesos rápidos" className="mb-10 grid gap-4 md:grid-cols-2">
        {quick.map(({ href, title, text, count, Icon }) => (
          <Link
            key={href}
            href={href}
            className="group flex items-center gap-4 rounded-2xl border border-line bg-panel p-4 shadow-xs transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-hover md:p-5"
          >
            <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-strong transition-transform duration-300 group-hover:scale-105">
              <Icon size={22} strokeWidth={1.75} aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline gap-2">
                <span className="text-[1.05rem] font-semibold tracking-[-0.01em]">{title}</span>
                <span className="tabular text-[0.8rem] text-muted">{count}</span>
              </span>
              <span className="mt-0.5 block text-[0.88rem] leading-relaxed text-muted">{text}</span>
            </span>
            <ArrowRight size={18} strokeWidth={1.75} className="shrink-0 text-muted transition-transform duration-200 group-hover:translate-x-1 group-hover:text-accent" aria-hidden />
          </Link>
        ))}
      </section>

      {/* Categorías */}
      <section className="mb-10">
        <SectionTitle title="Categorías" />
        <ul className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-3 md:px-0 xl:grid-cols-6">
          {categoryGroups.map((g) => {
            const n = favs.filter((f) => g.categories.includes(f.categoryId)).length + deals.filter((d) => g.categories.includes(d.categoryId)).length;
            return (
              <li key={g.id} className="w-40 shrink-0 md:w-auto">
                <Link
                  href={`/categoria/${g.id}`}
                  className="group flex h-full flex-col gap-3 rounded-2xl border border-line bg-panel p-4 shadow-xs transition-[transform,box-shadow,border-color,background-color] duration-300 hover:-translate-y-0.5 hover:border-line-strong hover:bg-accent-softer hover:shadow-hover"
                >
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-subtle text-accent transition-colors group-hover:bg-accent-soft">
                    <GroupIcon id={g.id} size={19} />
                  </span>
                  <span>
                    <span className="block text-[0.92rem] font-semibold">{g.name}</span>
                    <span className="tabular block text-[0.78rem] text-muted">{n} productos</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <AffiliateNote />

      {/* Últimos chollos */}
      <section className="mb-10">
        <SectionTitle title="Últimos chollos" count={deals.length} href="/chollos" linkLabel="Ver todos" />
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {latest.map((d) => (
            <li key={d.id}>
              <DealCard deal={d} />
            </li>
          ))}
        </ul>
      </section>

      {/* Favoritos destacados */}
      <section className="mb-10">
        <SectionTitle title="Favoritos destacados" href="/favoritos" linkLabel="Ver catálogo" />
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {featured.map((f) => (
            <li key={f.id}>
              <FavoriteCard item={f} />
            </li>
          ))}
        </ul>
      </section>

      {/* Principios */}
      <section aria-label="Cómo elegimos" className="grid gap-3 md:grid-cols-3">
        {[
          { Icon: ShieldCheck, t: "Todo ordenado", d: "Reunimos productos y ofertas publicados en canales especializados y los organizamos por categorías." },
          { Icon: Ban, t: "Datos honestos", d: "No publicamos precios que no hayamos podido obtener de Amazon. El precio actual está en su ficha." },
          { Icon: Link2, t: "Enlace directo", d: "Los botones abren la ficha del producto en Amazon España." },
        ].map(({ Icon, t, d }) => (
          <div key={t} className="flex gap-3 rounded-2xl border border-line bg-panel p-4 shadow-xs">
            <Icon size={18} strokeWidth={1.75} className="mt-0.5 shrink-0 text-accent" aria-hidden />
            <div>
              <p className="text-[0.92rem] font-semibold">{t}</p>
              <p className="mt-0.5 text-[0.85rem] leading-relaxed text-muted">{d}</p>
            </div>
          </div>
        ))}
      </section>
    </>
  );
}
