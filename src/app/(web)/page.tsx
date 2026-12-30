import { BadgePercent, Gift, Star } from "lucide-react";
import { AdSlot } from "@/components/ad-slot";
import { AffiliateNote } from "@/components/affiliate-note";
import { CategoryCard } from "@/components/category-card";
import { FeedLink } from "@/components/feed-link";
import { GuideList } from "@/components/guide-list";
import { Hero } from "@/components/hero/hero";
import { JsonLd } from "@/components/json-ld";
import { SectionTitle } from "@/components/page-header";
import { ProductGrid } from "@/components/product-grid";
import { SectionCard } from "@/components/section-card";
import { ToolList } from "@/components/tool-list";
import { UnverifiedNote } from "@/components/unverified-note";
import { categoryGroups } from "@/data/category-groups";
import { guides } from "@/data/guides";
import { heroPicks } from "@/data/hero";
import { isReyesSeason, REYES_PATH, REYES_TITLE } from "@/data/reyes";
import { tools, TOOLS_PATH } from "@/data/tools";
import { countByGroup } from "@/lib/category-counts";
import { heroWidgets } from "@/lib/hero";
import { dealListing, favoriteListing } from "@/lib/listing";
import { getHomeSelection } from "@/lib/repository";
import { site } from "@/lib/site";

export const metadata = { alternates: { canonical: "/" } };

/** Una por categoría, para no enseñar tres seguidas de lo mismo. */
const homeGuides = guides.filter((g, i) => guides.findIndex((o) => o.group === g.group) === i).slice(0, 3);

export default async function HomePage() {
  const { favorites, deals, homeDeals, dealsVerified, homeFavorites, now } = await getHomeSelection();
  const widgets = heroWidgets({ deals, favorites: favorites.filter((f) => !homeFavorites.includes(f)), picks: heroPicks, now });
  const counts = countByGroup([...favorites, ...deals]);

  return (
    <>
      <FeedLink />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Organization", name: site.name, url: site.url, logo: `${site.url}/logo-mark.png` }} />

      <Hero widgets={widgets} activeDeals={deals.length} />

      <section className="mb-6">
        <nav aria-label="Secciones principales" className="grid gap-4 md:grid-cols-2">
          <SectionCard href="/chollos" title="Chollos" text="Ofertas temporales, con su fecha de publicación." count={deals.length} icon={BadgePercent} />
          <SectionCard href="/favoritos" title="Favoritos" text="Productos para consultar en cualquier momento." count={favorites.length} icon={Star} />
          {isReyesSeason(now) && (
            <div className="md:col-span-2">
              <SectionCard href={REYES_PATH} title={REYES_TITLE} text="Regalos según la persona: niños, familia, cocina, móvil y cuidado personal." icon={Gift} />
            </div>
          )}
        </nav>
      </section>

      {homeDeals.length > 0 && (
        <section className="mb-6">
          <SectionTitle title={dealsVerified ? "Últimos chollos verificados" : "Últimos chollos"} href="/chollos" linkLabel={deals.length === 1 ? "Ver Chollos" : `Ver los ${deals.length} chollos`} shortLabel="Ver todos" />
          <AffiliateNote className="mb-1" />
          <UnverifiedNote deals={homeDeals} />
          <ProductGrid items={homeDeals.map(dealListing)} view="list" />
        </section>
      )}

      {/* En pantallas grandes, el menú lateral ya las enseña con el mismo recuento. */}
      <section className="mb-6 lg:hidden">
        <SectionTitle title="Categorías" />
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {categoryGroups.map((g) => (
            <li key={g.id}>
              <CategoryCard group={g} count={counts[g.id] ?? 0} />
            </li>
          ))}
        </ul>
      </section>

      {homeFavorites.length > 0 && (
        <section className="mb-6">
          <SectionTitle title="De Favoritos" href="/favoritos" linkLabel={`Ver los ${favorites.length} productos`} shortLabel="Ver todos" />
          {homeDeals.length === 0 && <AffiliateNote className="mb-4" />}
          <ProductGrid items={homeFavorites.map(favoriteListing)} layout="home" />
        </section>
      )}

      <section className="mb-6">
        <SectionTitle title="Herramientas" href={TOOLS_PATH} linkLabel="Ver todas" />
        <ToolList tools={tools} titleAs="h3" />
      </section>

      <section>
        <SectionTitle title="Guías de compra" href="/guias" linkLabel={`Ver las ${guides.length} guías`} shortLabel="Ver todas" />
        <GuideList guides={homeGuides} compact />
        <AdSlot path="/" className="mt-6" />
      </section>
    </>
  );
}
