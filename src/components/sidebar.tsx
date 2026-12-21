"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GroupIcon, sectionIcons } from "./category-icon";
import { categoryNav, infoNav, isActive, mainNav } from "./nav-config";

function Item({ href, label, icon, active, count }: { href: string; label: string; icon: React.ReactNode; active: boolean; count?: number }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex h-10 items-center gap-3 rounded-control px-3 text-label transition-colors duration-150 lg:h-9 ${
        active ? "bg-accent-soft font-semibold text-accent-strong" : "font-medium text-ink-soft hover:bg-subtle hover:text-ink active:bg-hover"
      }`}
    >
      {icon}
      <span className="flex-1 truncate">{label}</span>
      {count !== undefined && <span className={`tabular text-caption font-normal ${active ? "" : "text-muted"}`}>{count}</span>}
    </Link>
  );
}

export function SidebarNav({ counts, onNavigate }: { counts: Record<string, number>; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Secciones y categorías" onClick={onNavigate}>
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
      <p className="mb-1.5 mt-6 px-3 text-caption font-medium text-muted">Categorías</p>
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
    <div className="space-y-2 px-3 text-caption text-muted">
      <div className="flex flex-wrap gap-x-3">
        {infoNav.map((n) => (
          <Link key={n.href} href={n.href} className="py-1 hover:text-ink hover:underline">
            {n.label}
          </Link>
        ))}
      </div>
      <p>Proyecto independiente. Contiene enlaces de afiliado de Amazon.</p>
    </div>
  );
}
