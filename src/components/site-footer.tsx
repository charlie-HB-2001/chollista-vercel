import Link from "next/link";
import { associateTag } from "@/lib/amazon";
import { FEED_PATH } from "@/lib/feed";
import { TELEGRAM_GROUP } from "@/lib/site";
import { calculatorsNav, guidesNav, infoNav } from "./nav-config";

export function SiteFooter() {
  return (
    <footer className="bg-panel px-4 pb-28 md:bg-transparent md:px-7 md:pb-8 xl:px-8">
      <div className="border-t border-line pt-5 md:border-0 text-caption text-muted">
        <nav aria-label="Información" className="flex flex-wrap gap-x-5 text-label font-medium text-ink-soft">
          {[guidesNav, calculatorsNav, ...infoNav].map((n) => (
            <Link key={n.href} href={n.href} className="inline-flex min-h-11 items-center hover:text-accent-strong hover:underline md:min-h-9">
              {n.label}
            </Link>
          ))}
          <a href={FEED_PATH} className="inline-flex min-h-11 items-center hover:text-accent-strong hover:underline md:min-h-9">
            RSS de chollos
          </a>
          <a href={TELEGRAM_GROUP} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center hover:text-accent-strong hover:underline md:min-h-9">
            Grupo de Telegram<span className="sr-only"> (se abre en una pestaña nueva)</span>
          </a>
        </nav>
        <p className="mt-2">
          {/* Texto literal que exige el contrato de Amazon Afiliados (cláusula 5). */}
          {associateTag() && "En calidad de Afiliado de Amazon, obtengo ingresos por las compras adscritas que cumplen los requisitos aplicables. "}
          Chollista es un proyecto independiente: Amazon no lo patrocina ni lo respalda.
        </p>
        <p className="mt-1">Los precios y la disponibilidad pueden cambiar. Consulta siempre el precio final en Amazon.</p>
      </div>
    </footer>
  );
}
