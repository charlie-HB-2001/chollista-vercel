import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgePercent, CalendarDays, CircleHelp, MessageCircle } from "lucide-react";
import { AffiliateNote } from "@/components/affiliate-note";
import { AmazonButton } from "@/components/amazon-button";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { categoryTone } from "@/components/category-icon";
import { DealDays } from "@/components/deal-days";
import { DealEnding } from "@/components/deal-ending";
import { FavoritePrice } from "@/components/favorite-extras";
import { GuideList } from "@/components/guide-list";
import { SectionTitle } from "@/components/page-header";
import { PriceDisplay } from "@/components/price-display";
import { originLabel } from "@/components/product-card";
import { ProductGrid } from "@/components/product-grid";
import { ProductMedia } from "@/components/product-media";
import { ProductProfile } from "@/components/product-profile";
import { SaveButton } from "@/components/save-button";
import { ShareButton } from "@/components/share-button";
import { storeOfProduct } from "@/lib/amazon";
import { groupById, groupOf } from "@/data/category-groups";
import { guidesOfProduct } from "@/data/guides";
import { profileOf } from "@/data/product-profiles";
import { formatDate } from "@/lib/format";
import { favoriteListing } from "@/lib/listing";
import { getProductDetail, productSlugs } from "@/lib/product-detail";
import { openGraph, productPath } from "@/lib/site";

// Al guardar en el panel la página se rehace entera: sin esto, el menú (usePathname) la haría fallar.
export const instant = false;

export async function generateStaticParams() {
  return (await productSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/producto/[slug]">): Promise<Metadata> {
  const detail = await getProductDetail((await params).slug);
  if (!detail) return {};
  const { product } = detail;
  const profile = profileOf(product);
  const name = product.brand && !product.name.includes(product.brand) ? `${product.name} de ${product.brand}` : product.name;
  const title = profile?.metaTitle ?? name;
  const description = profile?.metaDescription ?? product.description;
  return {
    title,
    description,
    alternates: { canonical: productPath(product) },
    // La imagen la pone opengraph-image.tsx, en esta misma carpeta.
    openGraph: openGraph({ title: name, description: product.description, path: productPath(product), ownImage: true }),
    // Sin datos del fabricante son fichas demasiado breves para pedírselas a los buscadores.
    robots: profile ? undefined : { index: false, follow: true },
  };
}

function Fact({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2">
      <span className="flex h-[1lh] shrink-0 items-center text-muted">{icon}</span>
      <span>{children}</span>
    </li>
  );
}

const iconProps = { size: 16, strokeWidth: 1.75, "aria-hidden": true } as const;

export default async function ProductPage({ params }: PageProps<"/producto/[slug]">) {
  const detail = await getProductDetail((await params).slug);
  if (!detail) notFound();
  const { product, category, pricing, favorite, deal, related } = detail;
  const profile = profileOf(product);
  const hasDealPrice = !!deal && deal.pricing.price !== null;
  // En un chollo sin precio no se avisa de que la oferta está sin comprobar (decisión del propietario): quedan sus fechas.
  const warning = (!deal || hasDealPrice) && product.linkStatus !== "verified" && `No hemos comprobado esta ficha en ${storeOfProduct(product)}. Confirma el modelo antes de comprar.`;
  const productGuides = guidesOfProduct(product.slug);
  const groupId = groupOf(product.categoryId);
  const group = groupId && groupById[groupId];
  const trail = [{ name: "Inicio", href: "/" }, group ? { name: group.name, href: `/categoria/${group.id}` } : { name: "Favoritos", href: "/favoritos" }];

  return (
    <>
      <Breadcrumbs trail={[...trail, { name: product.name, href: productPath(product) }]} />

      <article className="grid gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <ProductMedia product={product} variant="detail" eager className={`self-start ${deal && !product.image ? "max-md:hidden" : ""}`} />

        <div className="min-w-0">
          <p className="text-body text-muted">
            <span className={`font-semibold ${categoryTone(product.categoryId).text}`}>{category.name}</span>
            {product.brand && ` · ${product.brand}`}
          </p>
          <h1 className={`mt-1 font-semibold [overflow-wrap:anywhere] text-heading`}>{product.name}</h1>
          <p className="mt-2 max-w-2xl text-body text-ink-soft">{product.description}</p>

          <section aria-label="Precio y compra" className="mt-6 rounded-card border border-line p-4 md:p-6">
            {deal ? (
              hasDealPrice ? <PriceDisplay pricing={deal.pricing} large /> : <DealDays publishedAt={deal.publishedAt} validUntil={deal.validUntil} />
            ) : (
              pricing && <FavoritePrice pricing={pricing} large />
            )}
            {/* El aviso va antes del botón. Las fechas, después: en un móvil pequeño lo empujaban fuera de la pantalla. */}
            {warning && (
              <ul className="mt-4 text-body text-ink-soft first:mt-0">
                <Fact icon={<CircleHelp {...iconProps} />}>{warning}</Fact>
              </ul>
            )}
            <div className="mt-4 flex flex-wrap gap-2 first:mt-0">
              <AmazonButton product={product} variant="primary" size="lg" className="w-full" />
              <SaveButton productId={product.id} name={product.name} withText className="max-sm:flex-1" />
              <ShareButton title={product.name} path={productPath(product)} className="max-sm:flex-1" />
            </div>
            {hasDealPrice && <p className="mt-4 text-caption text-ink-soft">El precio y la disponibilidad pueden cambiar. Vale lo que indique Amazon al comprar.</p>}
            <AffiliateNote className="mt-4" />
            <ul className="mt-4 space-y-2 text-caption text-ink-soft empty:hidden">
              {deal && (
                <Fact icon={<BadgePercent {...iconProps} />}>
                  Publicado en <Link href={`/chollos?q=${encodeURIComponent(deal.headline)}`} className="font-medium text-accent-strong underline">Chollos</Link> el {formatDate(deal.publishedAt)}
                  {deal.validUntil ? <>. <DealEnding validUntil={deal.validUntil} /></> : "."}
                </Fact>
              )}
              {favorite?.origin && (
                <Fact icon={<MessageCircle {...iconProps} />}>{originLabel[favorite.origin]}. Se añadió automáticamente el {formatDate(favorite.publishedAt)}: no es una selección nuestra ni una oferta comprobada.</Fact>
              )}
              {!deal && !favorite && <Fact icon={<CalendarDays {...iconProps} />}>Este producto estuvo en Chollos. La oferta ha terminado o ya no la damos por vigente.</Fact>}
            </ul>
          </section>

          {!profile && deal && deal.highlights.length > 0 && (
            <section className="mt-6">
              <h2 className="text-body font-semibold">Características</h2>
              <ul className="mt-2 list-disc space-y-1 pl-6 text-body text-ink-soft marker:text-muted">
                {deal.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
              <p className="mt-2 text-caption text-muted">Según la publicación del {formatDate(deal.publishedAt)}. Confírmalas en Amazon.</p>
            </section>
          )}
        </div>
      </article>

      {profile && <ProductProfile profile={profile} />}

      {productGuides.length > 0 && (
        <section className="mt-6">
          <SectionTitle title="Antes de comprar" href="/guias" linkLabel="Ver guías" shortLabel="Ver más" />
          <GuideList guides={productGuides} compact />
        </section>
      )}

      {related.length > 0 && (
        <section className="mt-6">
          {group ? <SectionTitle title={`Otros productos de ${group.name}`} href={`/categoria/${group.id}`} linkLabel="Ver categoría" shortLabel="Ver más" /> : <SectionTitle title="Más en Favoritos" href="/favoritos" linkLabel="Ver todos" />}
          <ProductGrid items={related.map(favoriteListing)} layout="home" />
        </section>
      )}
    </>
  );
}
