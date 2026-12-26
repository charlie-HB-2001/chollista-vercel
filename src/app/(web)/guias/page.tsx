import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import { AdSlot } from "@/components/ad-slot";
import { BreadcrumbData } from "@/components/breadcrumbs";
import { GuideList } from "@/components/guide-list";
import { PageHeader } from "@/components/page-header";
import { guides } from "@/data/guides";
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
        icon={<BookOpen size={22} strokeWidth={1.75} aria-hidden />}
        title="Guías de compra"
        description="Qué mirar antes de elegir, qué dicen las normas y cómo hacer las cuentas. Cada guía enseña de dónde salen sus datos."
      />
      <GuideList guides={guides} level={2} />
      <AdSlot path="/guias" className="mt-8" />
      <p className="mt-8 text-label text-muted">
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
