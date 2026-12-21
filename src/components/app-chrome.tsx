"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BadgePercent, House, LayoutGrid, Menu, Search, Star, X } from "lucide-react";
import type { SearchItem } from "@/lib/search-index";
import { GlobalSearch } from "./global-search";
import { Logo } from "./logo";
import { isActive } from "./nav-config";
import { SidebarFooter, SidebarNav } from "./sidebar";

type Panel = "drawer" | "search" | null;

/** Barra superior, cajón lateral y barra inferior en móvil. */
export function AppChrome({ index, counts }: { index: SearchItem[]; counts: Record<string, number> }) {
  const pathname = usePathname();
  // El panel abierto se asocia a la ruta: al navegar se cierra solo.
  const [state, setState] = useState<{ panel: Panel; at: string }>({ panel: null, at: pathname });
  const panel = state.at === pathname ? state.panel : null;
  const openPanel = (p: Panel) => setState({ panel: p, at: pathname });
  const close = () => setState({ panel: null, at: pathname });

  useEffect(() => {
    if (!panel) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setState((s) => ({ ...s, panel: null }));
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [panel]);

  const topLink = (href: string, label: string, Icon: typeof Star) => (
    <Link
      href={href}
      aria-current={isActive(pathname, href) ? "page" : undefined}
      className={`inline-flex h-10 items-center gap-2 rounded-full px-4 text-[0.88rem] font-medium transition-colors ${
        isActive(pathname, href) ? "bg-accent-soft text-accent-strong" : "text-ink-soft hover:bg-[#e8edf5] hover:text-ink"
      }`}
    >
      <Icon size={17} strokeWidth={1.75} aria-hidden />
      {label}
    </Link>
  );

  const tab = (href: string, label: string, Icon: typeof Star) => {
    const active = isActive(pathname, href);
    return (
      <Link href={href} aria-current={active ? "page" : undefined} className="flex flex-1 flex-col items-center gap-1 pt-2 text-[0.7rem] font-medium">
        <span className={`inline-flex h-8 w-14 items-center justify-center rounded-full transition-colors ${active ? "bg-accent-soft text-accent-strong" : "text-ink-soft"}`}>
          <Icon size={19} strokeWidth={1.75} aria-hidden />
        </span>
        <span className={active ? "text-accent-strong" : "text-ink-soft"}>{label}</span>
      </Link>
    );
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-canvas/90 backdrop-blur-md">
        <div className="flex h-16 items-center gap-2 px-3 md:px-4">
          <div className="flex shrink-0 items-center gap-1 lg:w-[15.5rem] lg:pl-2">
            <button
              type="button"
              onClick={() => openPanel("drawer")}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink-soft hover:bg-[#e8edf5] lg:hidden"
              aria-label="Abrir menú"
              aria-expanded={panel === "drawer"}
              aria-controls="cajon-navegacion"
            >
              <Menu size={20} strokeWidth={1.75} />
            </button>
            <Logo />
          </div>

          <div className="hidden min-w-0 flex-1 md:block md:max-w-3xl">
            <GlobalSearch index={index} />
          </div>

          <div className="ml-auto flex items-center gap-1">
            <div className="hidden items-center gap-1 lg:flex">
              {topLink("/favoritos", "Favoritos", Star)}
              {topLink("/chollos", "Chollos", BadgePercent)}
            </div>
            <button
              type="button"
              onClick={() => openPanel("search")}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink-soft hover:bg-[#e8edf5] md:hidden"
              aria-label="Buscar"
            >
              <Search size={20} strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </header>

      {/* Buscador a pantalla completa en móvil */}
      {panel === "search" && (
        <div className="fixed inset-0 z-50 animate-pop-in bg-canvas md:hidden" role="dialog" aria-modal="true" aria-label="Buscar">
          <div className="flex items-center gap-2 p-3">
            <button type="button" onClick={close} className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-soft hover:bg-[#e8edf5]" aria-label="Cerrar búsqueda">
              <X size={20} strokeWidth={1.75} />
            </button>
            <GlobalSearch index={index} autoFocus onDone={close} />
          </div>
        </div>
      )}

      {/* Cajón lateral en móvil y tablet */}
      <div className={`fixed inset-0 z-50 lg:hidden ${panel === "drawer" ? "" : "pointer-events-none"}`} aria-hidden={panel !== "drawer"}>
        <div onClick={close} className={`absolute inset-0 bg-ink/25 transition-opacity duration-300 ${panel === "drawer" ? "opacity-100" : "opacity-0"}`} />
        <aside
          id="cajon-navegacion"
          inert={panel !== "drawer"}
          className={`absolute inset-y-0 left-0 flex w-[17.5rem] max-w-[85vw] flex-col bg-canvas py-3 pr-2 shadow-pop transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            panel === "drawer" ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="mb-3 flex items-center justify-between pl-5 pr-1">
            <Logo />
            <button type="button" onClick={close} className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink-soft hover:bg-[#e8edf5]" aria-label="Cerrar menú">
              <X size={20} strokeWidth={1.75} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto pl-2">
            <SidebarNav counts={counts} onNavigate={close} />
          </div>
          <div className="pt-4">
            <SidebarFooter />
          </div>
        </aside>
      </div>

      {/* Navegación compacta inferior en móvil */}
      <nav aria-label="Navegación rápida" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-panel/95 pb-[max(env(safe-area-inset-bottom),0.5rem)] backdrop-blur-md md:hidden">
        <div className="flex">
          {tab("/", "Inicio", House)}
          {tab("/favoritos", "Favoritos", Star)}
          {tab("/chollos", "Chollos", BadgePercent)}
          <button type="button" onClick={() => openPanel("drawer")} className="flex flex-1 flex-col items-center gap-1 pt-2 text-[0.7rem] font-medium text-ink-soft">
            <span className={`inline-flex h-8 w-14 items-center justify-center rounded-full ${pathname.startsWith("/categoria") ? "bg-accent-soft text-accent-strong" : ""}`}>
              <LayoutGrid size={19} strokeWidth={1.75} aria-hidden />
            </span>
            <span className={pathname.startsWith("/categoria") ? "text-accent-strong" : ""}>Categorías</span>
          </button>
        </div>
      </nav>
    </>
  );
}
