"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { CircleHelp, ClipboardPaste, Gauge, Inbox, Layers, Link2, ListChecks, Menu, MessageSquareText, MousePointerClick, Package, ScrollText, Settings, Star, Tag, Users, UserRoundCheck, Workflow, X } from "lucide-react";
import { iconButtonClass } from "../button";
import { Modal } from "../modal";

const items = [
  { href: "/admin", label: "Resumen", icon: Gauge },
  { href: "/admin/preparar", label: "Preparar enlaces", icon: ClipboardPaste },
  { href: "/admin/revision", label: "Cola de revisión", icon: Inbox },
  { href: "/admin/productos", label: "Productos", icon: Package },
  { href: "/admin/completar", label: "Completar fichas", icon: ListChecks },
  { href: "/admin/favoritos", label: "Favoritos", icon: Star },
  { href: "/admin/chollos", label: "Chollos", icon: Tag },
  { href: "/admin/pulsaciones", label: "Pulsaciones", icon: MousePointerClick },
  { href: "/admin/mensaje", label: "Mensaje para grupos", icon: MessageSquareText },
  { href: "/admin/categorias", label: "Categorías", icon: Layers },
  { href: "/admin/fuentes", label: "Creadores y canales", icon: UserRoundCheck },
  { href: "/admin/enlaces", label: "Enlaces de afiliado", icon: Link2 },
  { href: "/admin/automatizaciones", label: "Automatizaciones", icon: Workflow },
  { href: "/admin/ayuda", label: "Ayuda", icon: CircleHelp },
  { href: "/admin/auditoria", label: "Auditoría", icon: ScrollText, owner: true },
  { href: "/admin/accesos", label: "Accesos", icon: Users, owner: true },
  { href: "/admin/configuracion", label: "Configuración", icon: Settings, owner: true },
];

function NavList({ owner, onNavigate }: { owner: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Panel" onClick={onNavigate}>
      <ul className="space-y-0.5">
        {items
          .filter((i) => owner || !i.owner)
          .map(({ href, label, icon: Icon }) => {
            const active = href === "/admin" ? pathname === href : pathname.startsWith(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex h-11 items-center gap-3 rounded-control px-3 text-label transition-colors lg:h-10 ${active ? "bg-active font-semibold text-accent-strong" : "font-medium text-ink-soft hover:bg-hover hover:text-ink"}`}
                >
                  <Icon size={18} strokeWidth={1.75} aria-hidden />
                  {label}
                </Link>
              </li>
            );
          })}
      </ul>
    </nav>
  );
}

export function AdminSidebar({ owner }: { owner: boolean }) {
  return <NavList owner={owner} />;
}

export function AdminMenu({ owner }: { owner: boolean }) {
  const pathname = usePathname();
  const [openAt, setOpenAt] = useState<string | null>(null);
  const close = () => setOpenAt(null);
  return (
    <>
      <button type="button" onClick={() => setOpenAt(pathname)} className={`${iconButtonClass} -ml-2 lg:hidden`} aria-label="Abrir menú del panel" aria-haspopup="dialog">
        <Menu size={20} strokeWidth={1.75} aria-hidden />
      </button>
      <Modal open={openAt === pathname} onClose={close} label="Menú del panel" className="h-dvh w-72 max-w-[85vw] bg-panel shadow-pop lg:hidden">
        <div className="p-3">
          <div className="mb-2 flex items-center justify-between pl-3">
            <p className="font-semibold">Panel</p>
            <button type="button" onClick={close} className={iconButtonClass} aria-label="Cerrar menú">
              <X size={20} strokeWidth={1.75} aria-hidden />
            </button>
          </div>
          <NavList owner={owner} onNavigate={close} />
        </div>
      </Modal>
    </>
  );
}
