import Link from "next/link";
import { Search } from "lucide-react";
import { iconButtonClass } from "../button";

/** Buscador de la barra del panel. En el móvil es un botón que lleva a la pantalla de búsqueda. */
export function PanelSearch() {
  return (
    <>
      {/* Un formulario normal: así el navegador pregunta antes de salir si hay cambios sin guardar. */}
      <form action="/admin/buscar" role="search" aria-label="Todo el panel" className="relative ml-auto hidden w-full max-w-sm md:block">
        <Search size={16} strokeWidth={1.75} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input type="search" name="q" aria-label="Buscar en el panel" placeholder="Producto, chollo, ASIN o enlace" className="h-10 w-full rounded-control border border-line-field bg-panel pl-9 pr-3 text-label text-ink placeholder:text-muted" />
      </form>
      <Link href="/admin/buscar" className={`${iconButtonClass} ml-auto md:hidden`} aria-label="Buscar en el panel">
        <Search size={20} strokeWidth={1.75} aria-hidden />
      </Link>
    </>
  );
}
