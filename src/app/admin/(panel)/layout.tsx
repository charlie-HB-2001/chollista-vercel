import Link from "next/link";
import { ExternalLink, LogOut } from "lucide-react";
import { AdminMenu, AdminSidebar } from "@/components/admin/nav";
import { PanelSearch } from "@/components/admin/search";
import { iconButtonClass } from "@/components/button";
import { requirePanel } from "@/lib/admin/access";
import { LOGOUT } from "@/lib/admin/config";
import { roleLabel } from "@/lib/admin/labels";

export const instant = false;

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { email, role } = await requirePanel();
  const owner = role === "owner";
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-panel">
        <div className="mx-auto flex h-15 max-w-[90rem] items-center gap-3 px-4 md:px-6">
          <AdminMenu owner={owner} />
          <Link href="/admin" className="font-semibold">
            Panel de Chollista
          </Link>
          <Link href="/" prefetch={false} className="hidden h-11 items-center gap-1.5 rounded-control px-3 text-label text-ink-soft hover:bg-hover sm:inline-flex">
            Ver la web
            <ExternalLink size={15} strokeWidth={1.75} aria-hidden />
          </Link>
          <PanelSearch />
          <p className="hidden min-w-0 truncate text-right text-caption text-muted md:block">
            <span className="font-medium text-ink">{roleLabel[role]}</span>
            <span className="max-lg:hidden"> · {email}</span>
          </p>
          <form method="post" action={LOGOUT}>
            <button type="submit" className={iconButtonClass} aria-label="Cerrar sesión" title="Cerrar sesión">
              <LogOut size={18} strokeWidth={1.75} aria-hidden />
            </button>
          </form>
        </div>
      </header>
      <div className="mx-auto max-w-[90rem] lg:flex">
        <aside className="sticky top-15 hidden h-[calc(100dvh-3.75rem)] w-60 shrink-0 overflow-y-auto px-3 py-4 lg:block">
          <AdminSidebar owner={owner} />
        </aside>
        <main id="contenido" tabIndex={-1} className="min-w-0 flex-1 px-4 pb-16 pt-6 focus:outline-none md:px-6">
          {children}
        </main>
      </div>
    </>
  );
}
