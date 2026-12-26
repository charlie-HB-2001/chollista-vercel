import Link from "next/link";
import { BadgePercent, CircleDollarSign, Gift, HandCoins, ListChecks, Star } from "lucide-react";
import { AdSlot } from "@/components/ad-slot";
import { AffiliateNote } from "@/components/affiliate-note";
import { buttonClass } from "@/components/button";
import { CategoryCard } from "@/components/category-card";
import { FeedLink } from "@/components/feed-link";
import { GuideList } from "@/components/guide-list";
import { JsonLd } from "@/components/json-ld";
import { SectionTitle } from "@/components/page-header";
import { ProductGrid } from "@/components/product-grid";
import { SectionCard } from "@/components/section-card";
import { ToolList } from "@/components/tool-list";
import { UnverifiedNote } from "@/components/unverified-note";
import { categoryGroups } from "@/data/category-groups";
import { guides } from "@/data/guides";
import { isReyesSeason, REYES_PATH, REYES_TITLE } from "@/data/reyes";
import { tools, TOOLS_PATH } from "@/data/tools";
import { associateTag } from "@/lib/amazon";
import { countByGroup } from "@/lib/category-counts";
import { dealListing, favoriteListing } from "@/lib/listing";
import { getHomeSelection } from "@/lib/repository";
import { site } from "@/lib/site";

export const metadata = { alternates: { canonical: "/" } };

/** Una por categoría, para no enseñar tres seguidas de lo mismo. */
const homeGuides = guides.filter((g, i) => guides.findIndex((o) => o.group === g.group) === i).slice(0, 6);

export default async function HomePage() {
  const { favorites, deals, homeDeals, dealsVerified, homeFavorites, now } = await getHomeSelection();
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
      <FeedLink />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Organization", name: site.name, url: site.url, logo: `${site.url}/logo-mark.png` }} />

      <section className="mb-9">
        <h1 className="text-[1.625rem] font-semibold leading-[1.2] tracking-[-0.03em] md:text-display">Encuentra tu próxima compra sin dar vueltas.</h1>
        <p className="mt-2 max-w-3xl text-body text-muted md:text-[1rem]">Ofertas puntuales y una selección estable de productos de Amazon España, ordenados por categorías.</p>
        <nav aria-label="Secciones principales" className="mt-5 grid gap-2.5 md:grid-cols-2 md:gap-3.5">
          <SectionCard href="/chollos" title="Chollos" text="Ofertas temporales, con su fecha de publicación." count={deals.length} icon={<BadgePercent size={21} strokeWidth={1.75} aria-hidden />} />
          <SectionCard href="/favoritos" title="Favoritos" text="Productos para consultar en cualquier momento." count={favorites.length} icon={<Star size={21} strokeWidth={1.75} aria-hidden />} />
          {isReyesSeason(now) && (
            <div className="md:col-span-2">
              <SectionCard href={REYES_PATH} title={REYES_TITLE} text="Regalos según la persona: niños, familia, cocina, móvil y cuidado personal." icon={<Gift size={21} strokeWidth={1.75} aria-hidden />} />
            </div>
          )}
        </nav>
      </section>

      {homeDeals.length > 0 && (
        <section className="mb-9">
          <SectionTitle title={dealsVerified ? "Últimos chollos verificados" : "Últimos chollos"} href="/chollos" linkLabel={deals.length === 1 ? "Ver Chollos" : `Ver los ${deals.length} chollos`} />
          <AffiliateNote className="mb-1" />
          <UnverifiedNote deals={homeDeals} />
          <ProductGrid items={homeDeals.map(dealListing)} view="list" />
        </section>
      )}

      <section className="mb-9">
        <SectionTitle title="Categorías" />
        <ul className="grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-6">
          {categoryGroups.map((g) => (
            <li key={g.id}>
              <CategoryCard group={g} count={counts[g.id] ?? 0} />
            </li>
          ))}
        </ul>
      </section>

      {homeFavorites.length > 0 && (
        <section className="mb-9">
          <SectionTitle title="De Favoritos" href="/favoritos" linkLabel={`Ver los ${favorites.length} productos`} />
          {homeDeals.length === 0 && <AffiliateNote className="mb-3" />}
          <ProductGrid items={homeFavorites.map(favoriteListing)} layout="home" />
        </section>
      )}

      <section className="mb-9">
        <SectionTitle title="Herramientas" href={TOOLS_PATH} linkLabel="Ver todas" />
        <ToolList tools={tools} titleAs="h3" />
      </section>

      <section className="mb-9">
        <SectionTitle title="Guías de compra" href="/guias" linkLabel={`Ver las ${guides.length} guías`} />
        <GuideList guides={homeGuides} compact />
        <AdSlot path="/" className="mt-5" />
      </section>

      <section className="rounded-card bg-canvas p-5 md:p-6">
        <h2 className="text-heading font-semibold">Cómo funciona Chollista</h2>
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
          Más sobre la selección y los enlaces
        </Link>
      </section>
    </>
  );
}
