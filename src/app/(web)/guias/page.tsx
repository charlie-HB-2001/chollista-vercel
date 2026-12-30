import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import { AdSlot } from "@/components/ad-slot";
import { BreadcrumbData } from "@/components/breadcrumbs";
import { chipClass, chipCountClass } from "@/components/button";
import { GroupIcon, groupTone } from "@/components/category-icon";
import { GuideList } from "@/components/guide-list";
import { PageHeader } from "@/components/page-header";
import { guideSections } from "@/data/guides";
import { REYES_PATH, REYES_TITLE } from "@/data/reyes";
import { openGraph } from "@/lib/site";

const description = "Guías breves para comprar mejor: qué mirar antes de elegir, qué dicen las normas y cómo hacer las cuentas. Con las fuentes a la vista.";

export const metadata: Metadata = {
  title: "Guías de compra, con sus fuentes",
  description,
  alternates: { canonical: "/guias" },
  openGraph: openGraph({ title: "Guías de compra", description, path: "/guias" }),
};

export default function GuiasPage() {
  return (
    <>
      <BreadcrumbData trail={[{ name: "Inicio", href: "/" }, { name: "Guías", href: "/guias" }]} />
      <PageHeader
        icon={<BookOpen size={24} strokeWidth={1.75} aria-hidden />}
        title="Guías de compra"
        description="Qué mirar antes de elegir, qué dicen las normas y cómo hacer las cuentas. Cada guía enseña de dónde salen sus datos."
      />
      <nav aria-label="Categorías de las guías" className="flex flex-wrap gap-2">
        {guideSections.map((s) => (
          <a key={s.id} href={`#${s.id}`} className={chipClass()}>
            {s.group ? <GroupIcon id={s.group} size={16} className={groupTone[s.group].text} /> : <BookOpen size={16} strokeWidth={1.75} className="text-accent-strong" aria-hidden />}
            {s.name} <span className={`${chipCountClass} text-muted`}>{s.guides.length}</span>
          </a>
        ))}
      </nav>
      {guideSections.map((s) => (
        <section key={s.id} id={s.id} aria-labelledby={`${s.id}-titulo`} className="mt-6 scroll-mt-24">
          <h2 id={`${s.id}-titulo`} className="mb-4 text-heading font-semibold">{s.name}</h2>
          <GuideList guides={s.guides} />
        </section>
      ))}
      <AdSlot path="/guias" className="mt-6" />
      <p className="mt-6 text-caption text-muted">
        <Link href="/sobre-nosotros#guias" className="font-medium text-accent-strong underline">
          Cómo hacemos las guías
        </Link>
        {" · "}
        <Link href={REYES_PATH} className="font-medium text-accent-strong underline">
          {REYES_TITLE}
        </Link>
      </p>
    </>
  );
}
