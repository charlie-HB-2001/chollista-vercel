import type { Metadata } from "next";
import { BookOpen } from "lucide-react";
import { BreadcrumbData } from "@/components/breadcrumbs";
import { GuideList } from "@/components/guide-list";
import { PageHeader } from "@/components/page-header";
import { guides } from "@/data/guides";
import { openGraph } from "@/lib/site";

const description = "Guías breves para comprar mejor: qué mirar antes de elegir, qué dicen las normas y cómo hacer las cuentas. Con las fuentes a la vista.";

export const metadata: Metadata = {
  title: "Guías de compra con fuentes oficiales",
  description,
  alternates: { canonical: "/guias" },
  openGraph: openGraph({ title: "Guías de compra", description, path: "/guias" }),
};

export default function GuiasPage() {
  return (
    <>
      <BreadcrumbData trail={[{ name: "Inicio", href: "/" }, { name: "Guías", href: "/guias" }]} />
      <PageHeader
        icon={<BookOpen size={22} strokeWidth={1.75} aria-hidden />}
        title="Guías de compra"
        description="Qué mirar antes de elegir, qué dicen las normas y cómo hacer las cuentas. Cada guía enseña de dónde salen sus datos."
      />
      <GuideList guides={guides} level={2} />
    </>
  );
}
