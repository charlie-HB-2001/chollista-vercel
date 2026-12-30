import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalendarDays, Clock, MessageCircle, Store, Tag } from "lucide-react";
import { AffiliateNote } from "@/components/affiliate-note";
import { AmazonButton } from "@/components/amazon-button";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { CategoryIcon } from "@/components/category-icon";
import { GuideList } from "@/components/guide-list";
import { InfoList, InfoRow } from "@/components/info-list";
import { SectionTitle } from "@/components/page-header";
import { PriceRows, ProductAnswer } from "@/components/product-answer";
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
import { cachedNow } from "@/lib/repository";
import { openGraph, productPath } from "@/lib/site";
import { priceStatus } from "@/lib/verification";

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

const iconProps = { size: 19, strokeWidth: 1.5, "aria-hidden": true } as const;

export default async function ProductPage({ params }: PageProps<"/producto/[slug]">) {
  const detail = await getProductDetail((await params).slug);
  if (!detail) notFound();
  const { product, category, pricing, favorite, deal, related } = detail;
  const profile = profileOf(product);
  const now = await cachedNow();
  const dealDates = deal && { publishedAt: deal.publishedAt, validUntil: deal.validUntil };
  // Con un dato principal arriba, el nombre pasa a segundo plano. Sin precio ni chollo, el nombre es lo más grande.
  const answered = !!deal || (!!pricing && priceStatus(pricing, now) === "verified");
  // Un chollo sin precio ya lo advierte junto al dato principal.
  const warning = !(deal && deal.pricing.price === null) && product.linkStatus !== "verified" && `No hemos comprobado esta ficha en ${storeOfProduct(product)}. Confirma el modelo antes de comprar.`;
  const productGuides = guidesOfProduct(product.slug);
  const groupId = groupOf(product.categoryId);
  const group = groupId && groupById[groupId];
  const trail = [{ name: "Inicio", href: "/" }, group ? { name: group.name, href: `/categoria/${group.id}` } : { name: "Favoritos", href: "/favoritos" }];

  return (
    <>
      <Breadcrumbs trail={[...trail, { name: product.name, href: productPath(product) }]} />

      <article className="grid gap-x-8 gap-y-6 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] xl:gap-x-12">
        <div className="min-w-0">
          <h1 className={`mb-3 font-semibold [overflow-wrap:anywhere] ${answered ? "text-body md:text-[1rem]" : product.name.length > 70 ? "text-heading" : "text-title"}`}>{product.name}</h1>
          <ProductAnswer pricing={pricing} deal={dealDates} renderedAt={now} />

          <section aria-label="Precio y compra" className="mt-5">
            {warning && <p className="mb-4 max-w-xl text-label text-ink-soft">{warning}</p>}
            <div className="flex flex-wrap gap-2">
              <AmazonButton product={product} variant="primary" className="w-full sm:w-auto sm:min-w-56" />
              <SaveButton productId={product.id} name={product.name} withText className="max-sm:flex-1" />
              <ShareButton title={product.name} path={productPath(product)} className="max-sm:flex-1" />
            </div>
            <AffiliateNote className="mt-3" />
            {pricing && pricing.price !== null && <p className="mt-1 text-caption text-muted">El precio y la disponibilidad pueden cambiar. Vale lo que indique Amazon al comprar.</p>}
          </section>

          <InfoList className="mt-6">
            <PriceRows pricing={pricing} deal={dealDates} />
            {deal && <InfoRow href={`/chollos?q=${encodeURIComponent(deal.headline)}`} icon={<CalendarDays {...iconProps} />} label="Publicado en Chollos" value={formatDate(deal.publishedAt)} />}
            {deal && <InfoRow icon={<Clock {...iconProps} />} label="Termina" value={deal.validUntil ? formatDate(deal.validUntil) : "No se sabe"} />}
            {!deal && !favorite && <InfoRow icon={<Clock {...iconProps} />} label="Oferta" value="Ya ha terminado" />}
            <InfoRow href={group ? `/categoria/${group.id}` : undefined} icon={<CategoryIcon id={product.categoryId} size={19} strokeWidth={1.5} />} label="Categoría" value={category.name} />
            {product.brand && <InfoRow icon={<Tag {...iconProps} />} label="Marca" value={product.brand} />}
            <InfoRow icon={<Store {...iconProps} />} label="Tienda" value={storeOfProduct(product)} />
            {favorite?.origin && <InfoRow icon={<MessageCircle {...iconProps} />} label={originLabel[favorite.origin]} text="Se añadió automáticamente: no es una selección nuestra ni una oferta comprobada." value={formatDate(favorite.publishedAt)} />}
          </InfoList>

          <p className="mt-6 max-w-2xl text-body text-ink-soft">{product.description}</p>

          {!profile && deal && deal.highlights.length > 0 && (
            <section className="mt-6">
              <h2 className="text-body font-semibold">Características</h2>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-body text-ink-soft marker:text-muted">
                {deal.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
              <p className="mt-2 text-caption text-muted">Según la publicación del {formatDate(deal.publishedAt)}. Confírmalas en Amazon.</p>
            </section>
          )}
        </div>
        {/* En móvil, un icono suelto debajo de la lista no aporta nada: solo se enseña si hay foto. */}
        <ProductMedia product={product} variant="detail" eager className={`self-start ${product.image ? "" : "max-md:hidden"}`} />
      </article>

      {profile && <ProductProfile profile={profile} />}

      {productGuides.length > 0 && (
        <section className="mt-10">
          <SectionTitle title="Antes de comprar" href="/guias" linkLabel="Ver guías" />
          <GuideList guides={productGuides} compact />
        </section>
      )}

      {related.length > 0 && (
        <section className="mt-10">
          {group ? <SectionTitle title={`Otros productos de ${group.name}`} href={`/categoria/${group.id}`} linkLabel="Ver categoría" /> : <SectionTitle title="Más en Favoritos" href="/favoritos" linkLabel="Ver todos" />}
          <ProductGrid items={related.map(favoriteListing)} view="list" />
        </section>
      )}
    </>
  );
}
