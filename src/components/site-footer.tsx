import Link from "next/link";
import { associateTag } from "@/lib/amazon";
import { TELEGRAM_GROUP } from "@/lib/site";
import { guidesNav, infoNav, toolsNav } from "./nav-config";

export function SiteFooter() {
  return (
    <footer className="bg-panel px-6 pb-24 md:border-x md:border-transparent md:bg-transparent md:pb-6">
      <div className="border-t border-line pt-6 md:border-0 text-caption text-muted">
        <nav aria-label="Información" className="flex flex-wrap gap-x-6 text-caption font-medium text-ink-soft">
          {[guidesNav, toolsNav, ...infoNav].map((n) => (
            <Link key={n.href} href={n.href} className="inline-flex min-h-12 items-center hover:text-accent-strong hover:underline md:min-h-10">
              {n.label}
            </Link>
          ))}
          <a href={TELEGRAM_GROUP} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center hover:text-accent-strong hover:underline md:min-h-10">
            Grupo de Telegram<span className="sr-only"> (se abre en una pestaña nueva)</span>
          </a>
        </nav>
        <p className="mt-2">
          {/* Texto literal que exige el contrato de Amazon Afiliados (cláusula 5). */}
          {associateTag() && "En calidad de Afiliado de Amazon, obtengo ingresos por las compras adscritas que cumplen los requisitos aplicables. "}
          Chollista es un proyecto independiente: Amazon no lo patrocina ni lo respalda.
        </p>
        <p className="mt-1">Los precios y la disponibilidad pueden cambiar. Consulta siempre el precio final en la tienda.</p>
      </div>
    </footer>
  );
}
