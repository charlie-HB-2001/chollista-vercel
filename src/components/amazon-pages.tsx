import { ArrowUpRight, BadgePercent, PackageOpen, Recycle, TrendingUp } from "lucide-react";
import { amazonPages, amazonPageUrl } from "@/data/amazon-pages";
import { amazonLinkRel } from "@/lib/amazon";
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
      <p className="mb-4 max-w-3xl text-label text-muted">Estas páginas las hace y las cambia Amazon. No las hemos revisado: comprueba allí el precio, el vendedor y las condiciones.</p>
      <ul className="grid gap-2.5 md:grid-cols-2 md:gap-3.5">
        {amazonPages.map(({ id, title, text, path }) => {
          const Icon = icons[id];
          return (
            <li key={id}>
              <a
                href={amazonPageUrl(path)}
                target="_blank"
                rel={amazonLinkRel()}
                className="group flex h-full items-center gap-3.5 rounded-card border border-line bg-panel p-4 transition-[border-color,box-shadow] duration-150 hover:border-line-strong hover:shadow-hover active:bg-subtle"
              >
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-field bg-accent-soft text-accent-strong">
                  <Icon size={21} strokeWidth={1.75} aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[1rem] font-semibold leading-snug">{title}</span>
                  <span className="block text-label text-muted">
                    {text}
                    <span className="sr-only"> Se abre Amazon en una pestaña nueva.</span>
                  </span>
                </span>
                <ArrowUpRight size={18} strokeWidth={1.75} className="shrink-0 text-accent-strong" aria-hidden />
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
