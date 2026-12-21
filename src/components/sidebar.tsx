"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GroupIcon, sectionIcons } from "./category-icon";
import { categoryNav, isActive, mainNav } from "./nav-config";

function Item({ href, label, icon, active, count }: { href: string; label: string; icon: React.ReactNode; active: boolean; count?: number }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`group flex h-10 items-center gap-3 rounded-full pl-4 pr-3 text-[0.9rem] transition-colors duration-150 ${
        active ? "bg-accent-soft font-semibold text-accent-strong" : "text-ink-soft hover:bg-[#e8edf5] hover:text-ink"
      }`}
    >
      <span className={`transition-colors ${active ? "text-accent-strong" : "text-muted group-hover:text-ink-soft"}`}>{icon}</span>
      <span className="flex-1 truncate">{label}</span>
      {count !== undefined && <span className={`tabular text-[0.78rem] ${active ? "text-accent-strong/70" : "text-muted"}`}>{count}</span>}
    </Link>
  );
}

export function SidebarNav({ counts, onNavigate }: { counts: Record<string, number>; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Secciones" onClick={onNavigate}>
      <ul className="space-y-0.5">
        {mainNav.map((n) => {
          const Icon = sectionIcons[n.icon];
          return (
            <li key={n.href}>
              <Item href={n.href} label={n.label} icon={<Icon size={18} strokeWidth={1.75} aria-hidden />} active={isActive(pathname, n.href)} count={counts[n.href]} />
            </li>
          );
        })}
      </ul>
      <p className="mb-1.5 mt-6 px-4 text-[0.72rem] font-medium uppercase tracking-[0.08em] text-muted">Categorías</p>
      <ul className="space-y-0.5">
        {categoryNav.map((n) => (
          <li key={n.href}>
            <Item href={n.href} label={n.label} icon={<GroupIcon id={n.id} size={18} />} active={isActive(pathname, n.href)} count={counts[n.href]} />
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function SidebarFooter() {
  return (
    <div className="space-y-2 px-4 text-[0.78rem] leading-relaxed text-muted">
      <div className="flex flex-wrap gap-x-3 gap-y-1">
        <Link href="/sobre-nosotros" className="hover:text-ink">Sobre nosotros</Link>
        <Link href="/transparencia" className="hover:text-ink">Transparencia</Link>
        <Link href="/aviso-legal" className="hover:text-ink">Aviso legal</Link>
        <Link href="/privacidad" className="hover:text-ink">Privacidad</Link>
      </div>
      <p>Proyecto independiente. Contiene enlaces de afiliado de Amazon.</p>
    </div>
  );
}
