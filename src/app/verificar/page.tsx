import type { Metadata } from "next";
import { ListChecks } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { VerificationPanel, type VerifyDeal, type VerifyProduct } from "@/components/verification-panel";
import { amazonProductUrl } from "@/lib/amazon";
import { getAllDeals, getProducts } from "@/lib/repository";

export const metadata: Metadata = {
  title: "Verificar datos",
  description: "Herramienta interna para comprobar enlaces y precios.",
  alternates: { canonical: "/verificar" },
  robots: { index: false, follow: false },
};

export default function VerificarPage() {
  const products: VerifyProduct[] = getProducts().flatMap((p) =>
    p.asin ? [{ id: p.id, name: p.brand ? `${p.brand} · ${p.name}` : p.name, asin: p.asin, url: amazonProductUrl(p.asin, null)!, linkStatus: p.linkStatus }] : [],
  );
  const deals: VerifyDeal[] = getAllDeals().flatMap((d) =>
    d.product.asin && (d.status === "published" || d.status === "expired")
      ? [{ id: d.id, name: d.headline, asin: d.product.asin, url: amazonProductUrl(d.product.asin, null)!, pricing: d.pricing, expired: d.status === "expired" }]
      : [],
  );
  return (
    <>
      <PageHeader
        icon={<ListChecks size={22} strokeWidth={1.75} />}
        title="Verificar datos"
        description="Abre cada ficha en Amazon y anota lo que ves. Nada cambia en la web hasta que envíes el resultado y se publique."
      />
      <VerificationPanel deals={deals} products={products} />
    </>
  );
}
