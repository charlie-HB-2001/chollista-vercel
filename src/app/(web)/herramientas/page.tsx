import type { Metadata } from "next";
import { Wrench } from "lucide-react";
import { BreadcrumbData } from "@/components/breadcrumbs";
import { GuideList } from "@/components/guide-list";
import { JsonLd } from "@/components/json-ld";
import { PageHeader, SectionTitle } from "@/components/page-header";
import { ToolList } from "@/components/tool-list";
import { guideBySlug } from "@/data/guides";
import { toolPath, tools, TOOLS_PATH } from "@/data/tools";
import { openGraph, site } from "@/lib/site";

const title = "Herramientas y calculadoras gratis para tu casa";
const description = "Detecta señales de dropshipping en Amazon, calcula lo que gasta cada aparato o qué envase sale mejor, y sortea el amigo invisible. Gratis y sin registro.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: TOOLS_PATH },
  openGraph: openGraph({ title, description, path: TOOLS_PATH }),
};

const related = [...new Set(tools.flatMap((t) => t.guides))].slice(0, 3).flatMap((slug) => guideBySlug(slug) ?? []);

export default function HerramientasPage() {
  return (
    <>
      <BreadcrumbData trail={[{ name: "Inicio", href: "/" }, { name: "Herramientas", href: TOOLS_PATH }]} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          itemListElement: tools.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.title, url: `${site.url}${toolPath(t)}` })),
        }}
      />
      <PageHeader icon={<Wrench size={24} strokeWidth={1.75} aria-hidden />} title="Herramientas" description="Comprueba un producto y haz las cuentas antes de comprar, o el sorteo del amigo invisible. Gratis, sin registro y sin que nos llegue lo que escribes." />
      <ToolList tools={tools} />
      <section className="mt-6">
        <SectionTitle title="Para entender las cuentas" href="/guias" linkLabel="Ver las guías" shortLabel="Ver más" />
        <GuideList guides={related} compact />
      </section>
    </>
  );
}
