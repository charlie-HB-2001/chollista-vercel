import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { AffiliateNote } from "@/components/affiliate-note";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { GuideBlocks } from "@/components/guide-blocks";
import { GuideList } from "@/components/guide-list";
import { GuideProducts } from "@/components/guide-products";
import { JsonLd } from "@/components/json-ld";
import { PageHeader, SectionTitle } from "@/components/page-header";
import { ShareButton } from "@/components/share-button";
import { SourceList } from "@/components/source-list";
import { ToolIcon, ToolList, toolTone } from "@/components/tool-list";
import { ConsumptionTool } from "@/components/tools/consumption";
import { DropshippingTool } from "@/components/tools/dropshipping";
import { PacksTool } from "@/components/tools/packs";
import { PowerTool } from "@/components/tools/power";
import { SecretSantaTool } from "@/components/tools/secret-santa";
import { guideBySlug } from "@/data/guides";
import { REYES_PATH } from "@/data/reyes";
import { toolBySlug, toolImagePath, toolPath, tools, TOOLS_PATH, type Tool } from "@/data/tools";
import { getAllListings } from "@/lib/product-detail";
import { openGraph, site } from "@/lib/site";

// Como en las guías: al guardar en el panel la página se rehace entera.
export const instant = false;

export function generateStaticParams() {
  return tools.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/herramientas/[slug]">): Promise<Metadata> {
  const tool = toolBySlug((await params).slug);
  if (!tool) return {};
  const { metaTitle: title, description } = tool;
  return { title, description, alternates: { canonical: toolPath(tool) }, openGraph: openGraph({ title, description, path: toolPath(tool), image: { url: toolImagePath(tool), alt: tool.title } }) };
}

const widgets: Record<Tool["slug"], React.ComponentType> = {
  "detector-dropshipping": DropshippingTool,
  "consumo-electrico": ConsumptionTool,
  "potencia-por-metro-cuadrado": PowerTool,
  "amigo-invisible": SecretSantaTool,
  "precio-por-unidad": PacksTool,
};

export default async function HerramientaPage({ params }: PageProps<"/herramientas/[slug]">) {
  const tool = toolBySlug((await params).slug);
  if (!tool) notFound();
  const listings = await getAllListings();
  const products = tool.products.flatMap(({ slug, why }) => {
    const listing = listings.find((l) => l.product.slug === slug);
    return listing ? [{ listing, why }] : [];
  });
  const Widget = widgets[tool.slug];
  const gifts = tool.slug === "amigo-invisible";

  return (
    <>
      <Breadcrumbs trail={[{ name: "Inicio", href: "/" }, { name: "Herramientas", href: TOOLS_PATH }, { name: tool.name, href: toolPath(tool) }]} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: tool.title,
          description: tool.description,
          url: `${site.url}${toolPath(tool)}`,
          image: `${site.url}${toolImagePath(tool)}`,
          applicationCategory: tool.category,
          operatingSystem: "Cualquiera con navegador",
          browserRequirements: "Requiere JavaScript",
          inLanguage: "es-ES",
          isAccessibleForFree: true,
          offers: { "@type": "Offer", price: 0, priceCurrency: "EUR" },
          dateModified: tool.reviewedAt,
          publisher: { "@type": "Organization", name: site.name, url: site.url },
        }}
      />
      <PageHeader icon={<ToolIcon slug={tool.slug} />} iconClassName={toolTone(tool)} title={tool.title} description={tool.intro} />
      <section aria-label={tool.name} className="max-w-3xl rounded-card border border-line p-4 md:p-6">
        <Widget />
      </section>
      <p className="mt-2.5 max-w-3xl text-caption text-muted">Todo se hace en tu navegador: no recibimos lo que escribes.</p>

      {products.length > 0 && (
        <section id="productos" className="mt-10">
          <SectionTitle title={tool.productsTitle} href={gifts ? REYES_PATH : "/favoritos"} linkLabel={gifts ? "Más ideas" : "Ver Favoritos"} />
          <p className="mb-2 max-w-3xl text-label text-muted">No los hemos probado: comprueba sus datos en Amazon.</p>
          <AffiliateNote className="mb-1" />
          <GuideProducts items={products} />
        </section>
      )}

      <article className="max-w-3xl">
        {tool.collapsed ? (
          <div className="mt-9 space-y-2.5">
            {tool.sections.map((s) => (
              <details key={s.title} className="group rounded-card border border-line">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 rounded-card px-4 py-3 transition-colors duration-150 hover:bg-subtle [&::-webkit-details-marker]:hidden">
                  <h2 className="text-[1rem] font-semibold leading-snug">{s.title}</h2>
                  <ChevronDown size={20} strokeWidth={1.75} className="shrink-0 text-accent-strong transition-transform duration-150 group-open:rotate-180" aria-hidden />
                </summary>
                <div className="px-4 pb-4">
                  <GuideBlocks blocks={s.blocks} />
                </div>
              </details>
            ))}
          </div>
        ) : (
          tool.sections.map((s) => (
            <section key={s.title} className="mt-9">
              <h2 className="text-heading font-semibold">{s.title}</h2>
              <GuideBlocks blocks={s.blocks} />
            </section>
          ))
        )}
        <section className="mt-9">
          <h2 className="text-heading font-semibold">Preguntas frecuentes</h2>
          <div className="mt-3 divide-y divide-line border-y border-line">
            {tool.faqs.map((f) => (
              <div key={f.question} className="py-4">
                <h3 className="text-body font-semibold">{f.question}</h3>
                <p className="mt-1 text-body text-ink-soft">{f.answer}</p>
              </div>
            ))}
          </div>
        </section>
        <ShareButton title={tool.title} path={toolPath(tool)} label="Compartir esta herramienta" className="mt-6" />
        {tool.sources.length > 0 && (
          <section className="mt-9">
            <h2 className="text-heading font-semibold">Fuentes</h2>
            <SourceList sources={tool.sources} />
          </section>
        )}
      </article>

      <section className="mt-10">
        <SectionTitle title="Otras herramientas" href={TOOLS_PATH} linkLabel="Ver todas" />
        <ToolList tools={tools.filter((t) => t !== tool)} titleAs="h3" />
      </section>
      <section className="mt-10">
        <SectionTitle title="Guías relacionadas" href="/guias" linkLabel="Ver todas" />
        <GuideList guides={tool.guides.flatMap((slug) => guideBySlug(slug) ?? [])} compact />
      </section>
    </>
  );
}
