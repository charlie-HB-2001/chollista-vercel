import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { AffiliateNote } from "@/components/affiliate-note";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { GuideBlocks } from "@/components/guide-blocks";
import { GuideList } from "@/components/guide-list";
import { GuideProducts } from "@/components/guide-products";
import { JsonLd } from "@/components/json-ld";
import { SectionTitle } from "@/components/page-header";
import { groupById } from "@/data/category-groups";
import { guideBySlug, guidePath, guides, relatedGuides } from "@/data/guides";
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
    openGraph: { ...openGraph({ title: metaTitle, description, path: guidePath(guide) }), type: "article", publishedTime: guide.publishedAt, modifiedTime: guide.reviewedAt },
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

  return (
    <>
      <Breadcrumbs trail={[{ name: "Inicio", href: "/" }, { name: "Guías", href: "/guias" }, { name: guide.title, href: guidePath(guide) }]} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: guide.title,
          description: guide.description,
          image: `${site.url}/opengraph-image.png`,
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
        <h1 className="text-title font-semibold">{guide.title}</h1>
        <p className="mt-2 text-label text-muted">
          Por Chollista, a partir de las fuentes del final. Revisada el <time dateTime={guide.reviewedAt}>{formatDate(guide.reviewedAt)}</time>.
        </p>
        <section aria-label="Respuesta rápida" className="mt-5 rounded-card bg-accent-soft p-4 text-body text-ink md:p-5">
          <p className="text-label font-semibold text-accent-strong">En pocas palabras</p>
          <p className="mt-1">{guide.answer}</p>
        </section>
        {guide.sections.map((s) => (
          <section key={s.title} className="mt-8">
            <h2 className="text-heading font-semibold">{s.title}</h2>
            <GuideBlocks blocks={s.blocks} />
          </section>
        ))}
      </article>

      {products.length > 0 && (
        <section className="mt-10">
          <SectionTitle title="Productos relacionados" href={group ? `/categoria/${group.id}` : "/favoritos"} linkLabel={group ? `Ver ${group.name}` : "Ver Favoritos"} />
          <p className="mb-2 max-w-3xl text-label text-muted">Son de nuestro catálogo. No los hemos probado: comprueba sus datos en Amazon.</p>
          <AffiliateNote className="mb-1" />
          <GuideProducts items={products} />
        </section>
      )}

      <section className="mt-10 max-w-3xl">
        <h2 className="text-heading font-semibold">Fuentes</h2>
        <ul className="mt-3 space-y-2 text-label">
          {guide.sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noopener" className="inline-flex items-start gap-1.5 py-1 font-medium text-accent-strong hover:underline">
                <span>
                  {s.publisher}: {s.title}
                  <span className="sr-only"> (se abre en una pestaña nueva)</span>
                </span>
                <ExternalLink size={14} strokeWidth={1.75} className="mt-1 shrink-0" aria-hidden />
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10">
        <SectionTitle title="Más guías" href="/guias" linkLabel="Ver todas" />
        <GuideList guides={relatedGuides(guide)} compact />
      </section>
    </>
  );
}
