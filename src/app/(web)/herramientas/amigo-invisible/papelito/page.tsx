import type { Metadata } from "next";
import Link from "next/link";
import { AffiliateNote } from "@/components/affiliate-note";
import { GuideProducts } from "@/components/guide-products";
import { PageHeader, SectionTitle } from "@/components/page-header";
import { ToolIcon, toolTone } from "@/components/tool-list";
import { SecretSantaSlip } from "@/components/tools/slip";
import { REYES_PATH } from "@/data/reyes";
import { toolBySlug, toolImagePath, toolPath } from "@/data/tools";
import { getAllListings } from "@/lib/product-detail";
import { SLIP_PATH } from "@/lib/secret-santa";
import { openGraph } from "@/lib/site";

const tool = toolBySlug("amigo-invisible")!;
const title = "Tu amigo invisible";
const description = "Abre tu papelito para ver a quién le haces el regalo.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: SLIP_PATH },
  openGraph: openGraph({ title, description, path: SLIP_PATH, image: { url: toolImagePath(tool), alt: tool.title } }),
  // Sin el nombre, que va en el enlace, no hay nada que indexar.
  robots: { index: false, follow: true },
};

export default async function PapelitoPage() {
  const listings = await getAllListings();
  const products = tool.products.flatMap(({ slug, why }) => {
    const listing = listings.find((l) => l.product.slug === slug);
    return listing ? [{ listing, why }] : [];
  });
  return (
    <>
      <PageHeader icon={<ToolIcon slug={tool.slug} />} iconClassName={toolTone(tool)} title={title} />
      <SecretSantaSlip />
      {products.length > 0 && (
        <section className="mt-6">
          <SectionTitle title="Ideas para regalar" href={REYES_PATH} linkLabel="Más ideas" />
          <p className="mb-2 max-w-3xl text-caption text-muted">No los hemos probado: comprueba sus datos en Amazon.</p>
          <AffiliateNote className="mb-1" />
          <GuideProducts items={products} />
        </section>
      )}
      <p className="mt-6 text-body text-ink-soft">
        ¿Organizas otro?{" "}
        <Link href={toolPath(tool)} className="font-medium text-accent-strong underline">
          Haz tu sorteo de amigo invisible
        </Link>
        .
      </p>
    </>
  );
}
