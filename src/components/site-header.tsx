"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { CircleHelp, Menu, Search, X } from "lucide-react";
import { categoryGroups } from "@/data/category-groups";
import { iconButtonClass } from "./button";
import { sectionIcons } from "./category-icon";
import { Logo } from "./logo";
import { Modal } from "./modal";
import { guidesNav, isActive, mainNav, toolsNav } from "./nav-config";
import { SearchBar } from "./search-bar";
import { SectionSearch, SectionSearchFallback } from "./section-search";
import { SidebarFooter, SidebarNav } from "./sidebar";

type Panel = "menu" | "search" | null;

const tabClass = "flex h-16 flex-1 flex-col items-center justify-center gap-1 text-caption font-medium transition-colors active:bg-subtle";

/** Páginas cuyo listado se filtra desde la cabecera. */
const searchSections: Record<string, string | undefined> = {
  "/chollos": "Chollos",
  "/favoritos": "Favoritos",
  ...Object.fromEntries(categoryGroups.map((g) => [`/categoria/${g.id}`, g.name])),
};

/**
 * Cabecera de toda la web, con el único buscador de cada página. Las secciones
 * están en el menú lateral (escritorio), aquí (tablet) o en la barra inferior (móvil).
 */
export function SiteHeader({ counts }: { counts: Record<string, number> }) {
  const pathname = usePathname();
  // El panel abierto se asocia a la ruta: al navegar se cierra solo.
  const [state, setState] = useState<{ panel: Panel; at: string }>({ panel: null, at: pathname });
  const panel = state.at === pathname ? state.panel : null;
  const show = (p: Panel) => setState({ panel: p, at: pathname });
  const close = () => show(null);
  // En móvil, a estas páginas se llega desde el botón «Menú».
  const inMenu = pathname.startsWith("/categoria") || isActive(pathname, guidesNav.href) || isActive(pathname, toolsNav.href);

  // En la portada, el buscador está en el propio tablero (salvo en móvil) y su sitio lo ocupan las secciones.
  const home = isActive(pathname, "/") || pathname === "/ejemplo-portada";
  const section = searchSections[pathname];
  // Quitar «En Chollos» pasa al buscador de toda la web hasta cambiar de página.
  const [wideAt, setWideAt] = useState<string | null>(null);
  const scoped = section !== undefined && wideAt !== pathname;

  return (
    <>
      <header className="sticky top-0 z-30 bg-canvas/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[100rem] items-center gap-4 px-6 md:h-18">
          <button type="button" onClick={() => show("menu")} className={`${iconButtonClass} -ml-2 max-md:hidden lg:hidden`} aria-label="Abrir menú" aria-haspopup="dialog">
            <Menu size={24} strokeWidth={1.75} aria-hidden />
          </button>
          <Logo className="lg:w-50" compact={section !== undefined} />

          <nav aria-label="Principal" className={`hidden md:flex ${home ? "lg:mx-auto" : "lg:hidden"}`}>
            {mainNav.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={isActive(pathname, n.href) ? "page" : undefined}
                className={`inline-flex h-12 items-center rounded-control px-4 text-label font-medium transition-colors ${
                  isActive(pathname, n.href) ? "bg-active text-accent-strong" : "text-ink-soft hover:bg-hover hover:text-ink"
                }`}
              >
                {n.label}
              </Link>
            ))}
          </nav>

          {/* En móvil, el buscador de toda la web se abre a pantalla completa; el de una sección filtra su listado. */}
          <div className={`min-w-0 flex-1 lg:max-w-3xl ${home ? "hidden" : section ? "" : "max-md:hidden"}`}>
            {home ? null : scoped ? (
              <Suspense fallback={<SectionSearchFallback section={section} />}>
                <SectionSearch key={pathname} section={section} onLeave={() => setWideAt(pathname)} />
              </Suspense>
            ) : (
              <SearchBar />
            )}
          </div>
          {!section && (
            <button
              type="button"
              onClick={() => show("search")}
              aria-haspopup="dialog"
              className="flex h-12 min-w-0 flex-1 items-center gap-2 rounded-field border border-line-field bg-panel px-4 text-base text-muted active:bg-subtle md:hidden"
            >
              <Search size={20} strokeWidth={1.75} className="shrink-0" aria-hidden />
              <span className="truncate">Buscar productos</span>
            </button>
          )}
          <Link href="/transparencia" className={`${home ? "" : "ml-auto"} hidden h-12 shrink-0 items-center gap-2 rounded-control px-4 text-label font-medium text-ink-soft transition-colors hover:bg-hover hover:text-ink lg:inline-flex`}>
            <CircleHelp size={16} strokeWidth={1.75} aria-hidden />
            Cómo funciona
          </Link>
        </div>
      </header>

      <Modal open={panel === "search"} onClose={close} label="Buscar" className="h-dvh w-full bg-canvas md:hidden">
        <div className="flex items-center gap-2 px-6 py-2">
          <SearchBar onDone={close} />
          <button type="button" onClick={close} className={iconButtonClass} aria-label="Cerrar búsqueda">
            <X size={20} strokeWidth={1.75} aria-hidden />
          </button>
        </div>
      </Modal>

      <Modal
        open={panel === "menu"}
        onClose={close}
        label="Menú"
        className="h-dvh w-72 max-w-[85vw] bg-panel shadow-pop transition-transform duration-200 ease-out-soft starting:open:-translate-x-full lg:hidden"
      >
        <div className="flex min-h-full flex-col px-2 py-4">
          <div className="mb-4 flex items-center justify-between pl-4 pr-2">
            <Logo />
            <button type="button" onClick={close} className={iconButtonClass} aria-label="Cerrar menú">
              <X size={20} strokeWidth={1.75} aria-hidden />
            </button>
          </div>
          <SidebarNav counts={counts} onNavigate={close} />
          <div className="mt-auto pt-6">
            <SidebarFooter />
          </div>
        </div>
      </Modal>

      <nav aria-label="Navegación rápida" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-panel pb-[env(safe-area-inset-bottom)] md:hidden">
        {mainNav.map((n) => {
          const Icon = sectionIcons[n.icon];
          const active = isActive(pathname, n.href);
          return (
            <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined} className={`${tabClass} ${active ? "text-accent-strong" : "text-ink-soft"}`}>
              <span className={`rounded-full px-4 py-1 ${active ? "bg-active" : ""}`}>
                <Icon size={20} strokeWidth={1.75} aria-hidden />
              </span>
              {n.label}
            </Link>
          );
        })}
        <button type="button" onClick={() => show("menu")} aria-haspopup="dialog" className={`${tabClass} ${inMenu ? "text-accent-strong" : "text-ink-soft"}`}>
          <span className={`rounded-full px-4 py-1 ${inMenu ? "bg-active" : ""}`}>
            <Menu size={20} strokeWidth={1.75} aria-hidden />
          </span>
          Menú
        </button>
      </nav>
    </>
  );
}
