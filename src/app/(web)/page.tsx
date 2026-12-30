import { BadgePercent, BookOpen, Gift, Star, Wrench } from "lucide-react";
import { AdSlot } from "@/components/ad-slot";
import { GroupIcon } from "@/components/category-icon";
import { FeedLink } from "@/components/feed-link";
import { GuideList } from "@/components/guide-list";
import { InfoList, InfoRow } from "@/components/info-list";
import { JsonLd } from "@/components/json-ld";
import { BigFigure, ProgressBar } from "@/components/main-figure";
import { SectionTitle } from "@/components/page-header";
import { ProductIcon } from "@/components/product-icon";
import { categoryGroups } from "@/data/category-groups";
import { guides } from "@/data/guides";
import { isReyesSeason, REYES_PATH, REYES_TITLE } from "@/data/reyes";
import { tools, TOOLS_PATH } from "@/data/tools";
import { countByGroup } from "@/lib/category-counts";
import { agoText, daysSince } from "@/lib/deal-age";
import { formatInt } from "@/lib/format";
import { getHomeSelection } from "@/lib/repository";
import { productPath, site } from "@/lib/site";

const iconProps = { size: 20, strokeWidth: 1.5, "aria-hidden": true } as const;

export const metadata = { alternates: { canonical: "/" } };

/** Una por categoría, para no enseñar tres seguidas de lo mismo. */
const homeGuides = guides.filter((g, i) => guides.findIndex((o) => o.group === g.group) === i).slice(0, 3);

export default async function HomePage() {
  const { favorites, deals, homeDeals, dealsVerified, verifiedCount, homeFavorites, now } = await getHomeSelection();
  const hasDeals = deals.length > 0;
  const counts = countByGroup([...favorites, ...deals]);

  return (
    <>
      <FeedLink />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Organization", name: site.name, url: site.url, logo: `${site.url}/logo-mark.png` }} />

      <header className="mb-8">
        <h1 className="text-title font-semibold">
          <BigFigure>{formatInt(hasDeals ? deals.length : favorites.length)}</BigFigure>{" "}
          {hasDeals ? (deals.length === 1 ? "chollo de Amazon España" : "chollos de Amazon España") : "favoritos de Amazon España"}
        </h1>
        <p className="mt-1.5 max-w-xl text-body font-medium">
          {!hasDeals
            ? "Ahora mismo no hay chollos publicados."
            : `El último se publicó ${agoText(daysSince(deals[0].publishedAt, now))}. ${verifiedCount === deals.length ? "Todos tienen el precio comprobado en Amazon." : "Comprueba el precio en Amazon antes de comprar."}`}
        </p>
        {hasDeals && <ProgressBar value={verifiedCount / deals.length} start="Precio comprobado en las últimas 24 horas" end={`${verifiedCount} de ${deals.length}`} />}
      </header>

      <nav aria-label="Secciones principales" className="mb-10">
        <InfoList>
          <InfoRow href="/chollos" icon={<BadgePercent {...iconProps} />} label="Chollos" value={formatInt(deals.length)} />
          <InfoRow href="/favoritos" icon={<Star {...iconProps} />} label="Favoritos" value={formatInt(favorites.length)} />
          {isReyesSeason(now) && <InfoRow href={REYES_PATH} icon={<Gift {...iconProps} />} label={REYES_TITLE} value="6 de enero" />}
          <InfoRow href="/guias" icon={<BookOpen {...iconProps} />} label="Guías de compra" value={guides.length} />
          <InfoRow href={TOOLS_PATH} icon={<Wrench {...iconProps} />} label="Herramientas" value={tools.length} />
        </InfoList>
      </nav>

      {homeDeals.length > 0 && (
        <section className="mb-10">
          <SectionTitle title={dealsVerified ? "Últimos chollos verificados" : "Últimos chollos"} href="/chollos" linkLabel="Ver todos" />
          <InfoList>
            {homeDeals.map((d) => (
              <InfoRow key={d.id} href={productPath(d.product)} icon={<ProductIcon productId={d.productId} categoryId={d.categoryId} size={20} />} label={d.headline} value={agoText(daysSince(d.publishedAt, now))} titleAs="h3" />
            ))}
          </InfoList>
        </section>
      )}

      {/* En pantallas grandes, el menú lateral ya las enseña con el mismo recuento. */}
      <section className="mb-10 lg:hidden">
        <SectionTitle title="Categorías" />
        <InfoList>
          {categoryGroups.map((g) => (
            <InfoRow key={g.id} href={`/categoria/${g.id}`} icon={<GroupIcon id={g.id} size={20} strokeWidth={1.5} />} label={g.name} value={formatInt(counts[g.id] ?? 0)} titleAs="h3" />
          ))}
        </InfoList>
      </section>

      {homeFavorites.length > 0 && (
        <section className="mb-10">
          <SectionTitle title="De Favoritos" href="/favoritos" linkLabel="Ver todos" />
          <InfoList>
            {homeFavorites.map((f) => (
              <InfoRow key={f.id} href={productPath(f.product)} icon={<ProductIcon productId={f.productId} categoryId={f.categoryId} size={20} />} label={f.product.name} value={f.category.name} titleAs="h3" />
            ))}
          </InfoList>
        </section>
      )}

      <section>
        <SectionTitle title="Antes de comprar" href="/guias" linkLabel="Ver las guías" />
        <GuideList guides={homeGuides} compact showGroup />
        <AdSlot path="/" className="mt-5" />
      </section>
    </>
  );
}
