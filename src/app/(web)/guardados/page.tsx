import type { Metadata } from "next";
import { Bookmark } from "lucide-react";
import { AffiliateNote } from "@/components/affiliate-note";
import { PageHeader } from "@/components/page-header";
import { SavedList } from "@/components/saved-list";
import { getAllListings } from "@/lib/product-detail";

export const metadata: Metadata = {
  title: "Guardados",
  description: "Los productos que has guardado en este navegador.",
  alternates: { canonical: "/guardados" },
  // Cada persona ve la suya: no hay nada que indexar.
  robots: { index: false, follow: true },
};

export default async function GuardadosPage() {
  return (
    <>
      <PageHeader icon={<Bookmark size={24} strokeWidth={1.75} aria-hidden />} title="Guardados" description="Tu lista personal. Se guarda solo en este navegador, sin registro. Para verla en otro dispositivo, compártela contigo." />
      <AffiliateNote className="mb-4" />
      <SavedList items={await getAllListings()} />
    </>
  );
}
