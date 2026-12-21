"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LayoutGrid, Menu, Search, X } from "lucide-react";
import type { SearchItem } from "@/lib/search-index";
import { iconButtonClass } from "./button";
import { sectionIcons } from "./category-icon";
import { Logo } from "./logo";
import { Modal } from "./modal";
import { isActive, mainNav } from "./nav-config";
import { SearchBar } from "./search-bar";
import { SidebarFooter, SidebarNav } from "./sidebar";

type Panel = "menu" | "search" | null;

const tabClass = "flex h-14 flex-1 flex-col items-center justify-center gap-1 text-[0.72rem] font-medium transition-colors active:bg-subtle";

/**
 * Cabecera de toda la web. En escritorio el logo y las secciones están en el
 * menú lateral; en tablet, aquí; en móvil las secciones pasan a la barra inferior.
 */
export function SiteHeader({ index, counts }: { index: SearchItem[]; counts: Record<string, number> }) {
  const pathname = usePathname();
  // El panel abierto se asocia a la ruta: al navegar se cierra solo.
  const [state, setState] = useState<{ panel: Panel; at: string }>({ panel: null, at: pathname });
  const panel = state.at === pathname ? state.panel : null;
  const show = (p: Panel) => setState({ panel: p, at: pathname });
  const close = () => show(null);
  const inCategory = pathname.startsWith("/categoria");

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-panel lg:bg-canvas/95 lg:backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[84rem] items-center gap-2 px-4 md:px-6 lg:px-8">
          <button type="button" onClick={() => show("menu")} className={`${iconButtonClass} -ml-2 max-md:hidden lg:hidden`} aria-label="Abrir menú" aria-haspopup="dialog">
            <Menu size={20} strokeWidth={1.75} aria-hidden />
          </button>
          <Logo className="lg:hidden" />

          <nav aria-label="Principal" className="ml-1 hidden md:flex lg:hidden">
            {mainNav.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={isActive(pathname, n.href) ? "page" : undefined}
                className={`inline-flex h-10 items-center rounded-control px-3 text-label font-medium transition-colors ${
                  isActive(pathname, n.href) ? "bg-accent-soft text-accent-strong" : "text-ink-soft hover:bg-subtle hover:text-ink"
                }`}
              >
                {n.label}
              </Link>
            ))}
          </nav>

          <div className="hidden min-w-0 flex-1 md:block lg:max-w-2xl">
            <SearchBar index={index} />
          </div>
          <button
            type="button"
            onClick={() => show("search")}
            aria-haspopup="dialog"
            className="ml-2 flex h-10 min-w-0 flex-1 items-center gap-2 rounded-control bg-field px-3 text-label text-muted active:bg-hover md:hidden"
          >
            <Search size={17} strokeWidth={1.75} className="shrink-0" aria-hidden />
            <span className="truncate">Buscar productos</span>
          </button>
        </div>
      </header>

      <Modal open={panel === "search"} onClose={close} label="Buscar" className="h-dvh w-full bg-canvas md:hidden">
        <div className="flex items-center gap-1 p-3">
          <SearchBar index={index} onDone={close} />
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
        <div className="flex min-h-full flex-col p-3">
          <div className="mb-3 flex items-center justify-between pl-3">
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
              <span className={`rounded-md px-3 py-0.5 ${active ? "bg-accent-soft" : ""}`}>
                <Icon size={20} strokeWidth={1.75} aria-hidden />
              </span>
              {n.label}
            </Link>
          );
        })}
        <button type="button" onClick={() => show("menu")} aria-haspopup="dialog" className={`${tabClass} ${inCategory ? "text-accent-strong" : "text-ink-soft"}`}>
          <span className={`rounded-md px-3 py-0.5 ${inCategory ? "bg-accent-soft" : ""}`}>
            <LayoutGrid size={20} strokeWidth={1.75} aria-hidden />
          </span>
          Categorías
        </button>
      </nav>
    </>
  );
}
