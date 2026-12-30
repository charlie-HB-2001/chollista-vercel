import type { Metadata } from "next";
import { Fragment } from "react";
import { notFound } from "next/navigation";
import { ArrowDown, BookOpen } from "lucide-react";
import { AdSlot } from "@/components/ad-slot";
import { AffiliateNote } from "@/components/affiliate-note";
import { buttonClass } from "@/components/button";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { GroupIcon, groupTone } from "@/components/category-icon";
import { GuideBlocks } from "@/components/guide-blocks";
import { GuideList } from "@/components/guide-list";
import { GuideProducts } from "@/components/guide-products";
import { JsonLd } from "@/components/json-ld";
import { HeaderIcon, SectionTitle } from "@/components/page-header";
import { ShareButton } from "@/components/share-button";
import { SourceList } from "@/components/source-list";
import { groupById } from "@/data/category-groups";
import { guideBySlug, guideImagePath, guidePath, guides, relatedGuides } from "@/data/guides";
import { formatDate } from "@/lib/format";
import { getAllListings } from "@/lib/product-detail";
import { openGraph, site } from "@/lib/site";

// Al guardar en el panel la página se rehace entera: sin esto, el menú (usePathname) la haría fallar.
export const instant = false;

export function generateStaticParams() {
  return guides.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: PageProps<"/guias/[slug]">): Promise<Metadata> {
  const guide = guideBySlug((await params).slug);
  if (!guide) return {};
  const { metaTitle, description } = guide;
  return {
    title: metaTitle,
    description,
    alternates: { canonical: guidePath(guide) },
    openGraph: { ...openGraph({ title: metaTitle, description, path: guidePath(guide), image: { url: guideImagePath(guide), alt: guide.title } }), type: "article", publishedTime: guide.publishedAt, modifiedTime: guide.reviewedAt },
  };
}

export default async function GuiaPage({ params }: PageProps<"/guias/[slug]">) {
  const guide = guideBySlug((await params).slug);
  if (!guide) notFound();
  const listings = await getAllListings();
  const products = guide.products.flatMap(({ slug, why }) => {
    const listing = listings.find((l) => l.product.slug === slug);
    return listing ? [{ listing, why }] : [];
  });
  const group = guide.group && groupById[guide.group];
  // A mitad del texto y nunca tras el último apartado, para no acercarlo a los productos.
  const adAfter = Math.ceil(guide.sections.length / 2) - 1;

  return (
    <>
      <Breadcrumbs trail={[{ name: "Inicio", href: "/" }, { name: "Guías", href: "/guias" }, { name: guide.title, href: guidePath(guide) }]} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: guide.title,
          description: guide.description,
          image: `${site.url}${guideImagePath(guide)}`,
          datePublished: guide.publishedAt,
          dateModified: guide.reviewedAt,
          inLanguage: "es-ES",
          mainEntityOfPage: `${site.url}${guidePath(guide)}`,
          author: { "@type": "Organization", name: site.name, url: `${site.url}/sobre-nosotros` },
          publisher: { "@type": "Organization", name: site.name, logo: { "@type": "ImageObject", url: `${site.url}/logo-mark.png` } },
          citation: guide.sources.map((s) => s.url),
        }}
      />
      <article className="max-w-3xl">
        <div className="flex items-start gap-4">
          <HeaderIcon className={guide.group ? `${groupTone[guide.group].soft} ${groupTone[guide.group].text}` : undefined}>
            {guide.group ? <GroupIcon id={guide.group} size={24} /> : <BookOpen size={24} strokeWidth={1.75} aria-hidden />}
          </HeaderIcon>
          <h1 className="text-balance py-2 text-heading font-semibold">{guide.title}</h1>
        </div>
        <p className="mt-2 text-caption text-muted">
          Por Chollista, a partir de las fuentes del final. Revisada el <time dateTime={guide.reviewedAt}>{formatDate(guide.reviewedAt)}</time>.
        </p>
        <section aria-label="Respuesta rápida" className="mt-6 rounded-card bg-accent-soft p-4 text-body text-ink md:p-6">
          <p className="text-body font-semibold text-accent-strong">En pocas palabras</p>
          <p className="mt-1">{guide.answer}</p>
          {products.length > 0 && (
            <a href="#productos" className={buttonClass({ variant: "outline", className: "mt-4" })}>
              {products.length === 1 ? "Ver el producto" : `Ver los ${products.length} productos`}
              <ArrowDown size={16} strokeWidth={1.75} aria-hidden />
            </a>
          )}
        </section>
        {guide.sections.map((s, i) => (
          <Fragment key={s.title}>
            <section className="mt-6">
              <h2 className="text-heading font-semibold">{s.title}</h2>
              <GuideBlocks blocks={s.blocks} />
            </section>
            {i === adAfter && i < guide.sections.length - 1 && <AdSlot path={guidePath(guide)} className="mt-6" />}
          </Fragment>
        ))}
        <ShareButton title={guide.title} path={guidePath(guide)} className="mt-6" />
      </article>

      {products.length > 0 && (
        <section id="productos" className="mt-6">
          <SectionTitle title="Productos relacionados" href={group ? `/categoria/${group.id}` : "/favoritos"} linkLabel={group ? `Ver ${group.name}` : "Ver Favoritos"} shortLabel="Ver más" />
          <p className="mb-2 max-w-3xl text-caption text-muted">Son de nuestro catálogo. No los hemos probado: comprueba sus datos en Amazon.</p>
          <AffiliateNote className="mb-1" />
          <GuideProducts items={products} />
        </section>
      )}

      <section className="mt-6 max-w-3xl">
        <h2 className="text-heading font-semibold">Fuentes</h2>
        <SourceList sources={guide.sources} />
      </section>

      <section className="mt-6">
        <SectionTitle title="Más guías" href="/guias" linkLabel="Ver todas" />
        <GuideList guides={relatedGuides(guide)} compact />
      </section>
    </>
  );
}
