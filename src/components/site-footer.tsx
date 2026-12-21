import Link from "next/link";
import { associateTag } from "@/lib/amazon";
import { infoNav } from "./nav-config";

export function SiteFooter() {
  return (
    <footer className="mx-auto w-full max-w-[84rem] px-4 pb-28 md:px-6 md:pb-8 lg:px-8">
      <div className="border-t border-line pt-5 text-caption text-muted">
        <nav aria-label="Información" className="flex flex-wrap gap-x-5 text-label font-medium text-ink-soft">
          {infoNav.map((n) => (
            <Link key={n.href} href={n.href} className="py-1.5 hover:text-accent-strong hover:underline">
              {n.label}
            </Link>
          ))}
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
