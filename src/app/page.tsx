import Link from "next/link";
import { BadgePercent, CircleDollarSign, HandCoins, ListChecks, Star } from "lucide-react";
import { AffiliateNote } from "@/components/affiliate-note";
import { buttonClass } from "@/components/button";
import { CategoryCard } from "@/components/category-card";
import { JsonLd } from "@/components/json-ld";
import { SectionTitle } from "@/components/page-header";
import { ProductGrid } from "@/components/product-grid";
import { SectionCard } from "@/components/section-card";
import { categoryGroups } from "@/data/category-groups";
import { associateTag } from "@/lib/amazon";
import { countByGroup } from "@/lib/category-counts";
import { dealListing, favoriteListing } from "@/lib/listing";
import { getHomeSelection } from "@/lib/repository";
import { site } from "@/lib/site";

export const metadata = { alternates: { canonical: "/" } };

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export default async function HomePage() {
  const { favorites, deals, homeDeals, dealsVerified, homeFavorites } = await getHomeSelection();
  const counts = countByGroup([...favorites, ...deals]);

  const transparency = [
    { Icon: ListChecks, title: "De dónde sale la selección", text: "De listas y canales dedicados a Amazon. No hemos probado todos los productos." },
    { Icon: CircleDollarSign, title: "Precios", text: "Solo mostramos los que obtenemos de Amazon. El precio válido es siempre el de su ficha." },
    associateTag()
      ? { Icon: HandCoins, title: "Enlaces de afiliado", text: "Como Afiliado de Amazon, obtenemos ingresos por las compras adscritas que cumplen los requisitos aplicables. Tú pagas lo mismo." }
      : { Icon: HandCoins, title: "Enlaces a Amazon", text: "Los botones abren la ficha del producto en Amazon España, sin código de afiliado." },
  ];

  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Organization", name: site.name, url: site.url, logo: `${site.url}/logo-mark.png` }} />

      {/* Propuesta de valor y accesos a las dos secciones */}
      <section className="mb-9 grid items-center gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] xl:gap-10 lg:pt-3">
        <div>
          <p className="text-label font-medium text-accent-strong">Productos y ofertas de Amazon España</p>
          <h1 className="mt-1.5 max-w-xl text-[1.875rem] font-semibold leading-[1.15] tracking-[-0.03em] md:text-display">Encuentra tu próxima compra sin dar vueltas.</h1>
          <p className="mt-2.5 max-w-lg text-body text-muted md:text-[1rem]">
            Ofertas puntuales y una selección estable de productos en un solo sitio, ordenados por categorías.
          </p>
        </div>
        <nav aria-label="Secciones principales" className="grid grid-cols-2 gap-3">
          <SectionCard
            href="/chollos"
            title="Chollos"
            text="Ofertas temporales, con su fecha de publicación."
            count={plural(deals.length, "oferta", "ofertas")}
            icon={<BadgePercent size={20} strokeWidth={1.75} aria-hidden />}
            products={homeDeals.slice(0, 3).map((d) => d.product)}
          />
          <SectionCard
            href="/favoritos"
            title="Favoritos"
            text="Productos para consultar en cualquier momento."
            count={plural(favorites.length, "producto", "productos")}
            icon={<Star size={20} strokeWidth={1.75} aria-hidden />}
            products={homeFavorites.slice(0, 3).map((f) => f.product)}
          />
        </nav>
      </section>

      <section className="mb-9">
        <SectionTitle title="Categorías" />
        <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-6">
          {categoryGroups.map((g) => (
            <li key={g.id}>
              <CategoryCard group={g} count={counts[g.id] ?? 0} />
            </li>
          ))}
        </ul>
      </section>

      <AffiliateNote />

      {homeDeals.length > 0 && (
        <section className="mb-9">
          <SectionTitle title={dealsVerified ? "Últimos chollos verificados" : "Últimos chollos"} href="/chollos" linkLabel="Ver todos" />
          <ProductGrid items={homeDeals.map(dealListing)} stretch />
        </section>
      )}

      {homeFavorites.length > 0 && (
        <section className="mb-9">
          <SectionTitle title="Selección de Favoritos" href="/favoritos" linkLabel="Ver catálogo" />
          <ProductGrid items={homeFavorites.map(favoriteListing)} />
        </section>
      )}

      <section className="rounded-panel border border-line bg-panel p-5 md:p-6">
        <h2 className="text-heading font-semibold">Transparencia</h2>
        <div className="mt-4 grid gap-x-8 gap-y-5 md:grid-cols-3">
          {transparency.map(({ Icon, title, text }) => (
            <div key={title} className="flex gap-3">
              <Icon size={18} strokeWidth={1.75} className="mt-0.5 shrink-0 text-accent" aria-hidden />
              <div>
                <h3 className="text-label font-semibold">{title}</h3>
                <p className="mt-0.5 text-label text-muted">{text}</p>
              </div>
            </div>
          ))}
        </div>
        <Link href="/transparencia" className={buttonClass({ variant: "outline", className: "mt-5" })}>
          Cómo funciona Chollista
        </Link>
      </section>
    </>
  );
}
