import { BadgePercent, PackageOpen, Recycle, TrendingUp } from "lucide-react";
import { amazonPages, amazonPageUrl } from "@/data/amazon-pages";
import { amazonLinkRel } from "@/lib/amazon";
import { accessCardClass, accessGridClass, accessIconClass } from "./access-card";
import { SectionTitle } from "./page-header";

const icons: Record<(typeof amazonPages)[number]["id"], typeof BadgePercent> = {
  ofertas: BadgePercent,
  outlet: PackageOpen,
  "segunda-mano": Recycle,
  "mas-vendidos": TrendingUp,
};

/** Accesos a las ofertas de la propia Amazon. La página que lo use tiene que llevar AffiliateNote. */
export function AmazonPages({ className = "" }: { className?: string }) {
  return (
    <section className={className}>
      <SectionTitle title="Ofertas que elige Amazon" />
      <p className="mb-4 max-w-3xl text-caption text-muted">Estas páginas las hace y las cambia Amazon. No las hemos revisado: comprueba allí el precio, el vendedor y las condiciones.</p>
      <ul className={accessGridClass}>
        {amazonPages.map(({ id, title, text, path }) => {
          const Icon = icons[id];
          return (
            <li key={id}>
              <a
                href={amazonPageUrl(path)}
                target="_blank"
                rel={amazonLinkRel()}
                className={accessCardClass}
              >
                <span className={`${accessIconClass} bg-accent-soft text-accent-strong`}>
                  <Icon size={20} strokeWidth={1.75} aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block text-body font-semibold">{title}</span>
                  <span className="mt-2 block text-body text-muted">
                    {text}
                    <span className="sr-only"> Se abre Amazon en una pestaña nueva.</span>
                  </span>
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
