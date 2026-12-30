import type { Metadata } from "next";
import Link from "next/link";
import { CookingPot, Dices, Droplets, Gift, Puzzle, Smartphone, type LucideIcon } from "lucide-react";
import { AffiliateNote } from "@/components/affiliate-note";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { buttonClass, chipClass } from "@/components/button";
import { GuideProducts } from "@/components/guide-products";
import { PageHeader } from "@/components/page-header";
import { ShareButton } from "@/components/share-button";
import { EmptyState } from "@/components/states";
import { REYES_PATH, REYES_TITLE, reyesSections } from "@/data/reyes";
import { getAllListings } from "@/lib/product-detail";
import { openGraph } from "@/lib/site";

const description = "Regalos para niños, para jugar en familia, para quien cocina, para quien va siempre con el móvil y para cuidarse. Con lo que conviene mirar antes de elegir.";

export const metadata: Metadata = {
  title: "Ideas para Reyes: regalos según la persona",
  description,
  alternates: { canonical: REYES_PATH },
  openGraph: openGraph({ title: REYES_TITLE, description, path: REYES_PATH, ownImage: true }),
};

const icons: Record<string, { Icon: LucideIcon; tone: string }> = {
  ninos: { Icon: Puzzle, tone: "text-familia" },
  familia: { Icon: Dices, tone: "text-moda" },
  cocina: { Icon: CookingPot, tone: "text-cocina" },
  tecnologia: { Icon: Smartphone, tone: "text-tecnologia" },
  cuidado: { Icon: Droplets, tone: "text-cuidado" },
};

export default async function ReyesPage() {
  const listings = await getAllListings();
  const sections = reyesSections
    .map((s) => ({
      ...s,
      items: s.products.flatMap(({ slug, why }) => {
        const listing = listings.find((l) => l.product.slug === slug);
        return listing ? [{ listing, why }] : [];
      }),
    }))
    .filter((s) => s.items.length > 0);

  return (
    <>
      <Breadcrumbs trail={[{ name: "Inicio", href: "/" }, { name: REYES_TITLE, href: REYES_PATH }]} />
      <PageHeader icon={<Gift size={24} strokeWidth={1.75} aria-hidden />} title={REYES_TITLE} description="Regalos de nuestro catálogo, según para quién son." />
      {sections.length === 0 ? (
        <EmptyState title="Ahora no hay ideas en esta página" text="Los productos que la formaban ya no están en Chollista." action={<Link href="/favoritos" className={buttonClass()}>Ver Favoritos</Link>} />
      ) : (
        <>
          <AffiliateNote className="mb-1" />
          <p className="max-w-3xl text-caption text-ink-soft">No hemos probado los productos. Antes de pagar, mira en Amazon la fecha de entrega y el plazo para devolverlo.</p>
          <nav aria-label="Para quién es el regalo" className="mt-4 flex flex-wrap gap-2">
            {sections.map((s) => {
              const { Icon, tone } = icons[s.id] ?? { Icon: Gift, tone: "text-accent-strong" };
              return (
                <a key={s.id} href={`#${s.id}`} className={chipClass()}>
                  <Icon size={16} strokeWidth={1.75} className={tone} aria-hidden />
                  {s.short}
                </a>
              );
            })}
          </nav>
          {sections.map((s) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-titulo`} className="mt-6 scroll-mt-24">
              <h2 id={`${s.id}-titulo`} className="text-heading font-semibold">{s.title}</h2>
              <p className="mt-1 max-w-3xl text-body text-muted">{s.tip}</p>
              <GuideProducts items={s.items} />
            </section>
          ))}
          <ShareButton title={REYES_TITLE} path={REYES_PATH} label="Compartir estas ideas" className="mt-6" />
          <p className="mt-6 max-w-3xl text-caption text-ink-soft">
            ¿Dudas con una rebaja o con una devolución? Lee{" "}
            <Link href="/guias/descuento-real" className="font-medium text-accent-strong underline">cómo saber si un descuento es real y qué derechos tienes</Link>.
          </p>
        </>
      )}
    </>
  );
}
