import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { site } from "@/lib/site";
import { JsonLd } from "./json-ld";

export interface Crumb {
  name: string;
  href: string;
}

/** Los mismos pasos, para los buscadores. */
export function BreadcrumbData({ trail }: { trail: Crumb[] }) {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: trail.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.name, item: `${site.url}${t.href}` })),
      }}
    />
  );
}

/** Ruta de navegación. El último paso es la página actual y en móvil solo lo leen los lectores de pantalla. */
export function Breadcrumbs({ trail }: { trail: Crumb[] }) {
  const current = trail.at(-1)!;
  return (
    <>
      <BreadcrumbData trail={trail} />
      <nav aria-label="Ruta de navegación" className="-mt-2 mb-3 md:mb-5">
        <ol className="flex flex-wrap items-center gap-x-1.5 text-label text-muted">
          {trail.slice(0, -1).map((t, i) => (
            <li key={t.href} className="inline-flex items-center gap-1.5">
              <Link href={t.href} className="inline-flex h-11 items-center font-medium text-accent-strong hover:underline md:h-8">
                {t.name}
              </Link>
              {/* En móvil no se ve el último paso: su flecha no llevaría a nada. */}
              <ChevronRight size={14} strokeWidth={1.75} className={i === trail.length - 2 ? "max-md:hidden" : undefined} aria-hidden />
            </li>
          ))}
          <li aria-current="page" className="line-clamp-1 min-w-0 max-md:sr-only">
            {current.name}
          </li>
        </ol>
      </nav>
    </>
  );
}
