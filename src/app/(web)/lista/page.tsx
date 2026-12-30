import type { Metadata } from "next";
import { ListChecks } from "lucide-react";
import { AffiliateNote } from "@/components/affiliate-note";
import { PageHeader } from "@/components/page-header";
import { SharedList } from "@/components/shared-list";
import { getAllListings } from "@/lib/product-detail";
import { openGraph } from "@/lib/site";

const title = "Lista de productos compartida";
const description = "Ábrela para ver los productos. Puedes guardarlos en tu lista, sin registro.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/lista" },
  openGraph: openGraph({ title, description, path: "/lista", ownImage: true }),
  // Sin los productos, que van en el enlace, no hay nada que indexar.
  robots: { index: false, follow: true },
};

export default async function ListaPage() {
  return (
    <>
      <PageHeader icon={<ListChecks size={24} strokeWidth={1.75} aria-hidden />} title="Lista compartida" description="La ha elegido quien te ha enviado el enlace, no Chollista." />
      <AffiliateNote className="mb-4" />
      <SharedList items={await getAllListings()} />
    </>
  );
}
