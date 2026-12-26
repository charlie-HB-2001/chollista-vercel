import { categoryGroups } from "@/data/category-groups";

export const mainNav = [
  { href: "/", label: "Inicio", icon: "inicio" },
  { href: "/chollos", label: "Chollos", icon: "chollos" },
  { href: "/favoritos", label: "Favoritos", icon: "favoritos" },
  { href: "/guardados", label: "Guardados", icon: "guardados" },
] as const;

/** En el menú lateral y en el pie. La barra inferior del móvil no tiene sitio para más. */
export const guidesNav = { href: "/guias", label: "Guías de compra" } as const;
export const calculatorsNav = { href: "/calculadoras", label: "Calculadoras" } as const;

export const infoNav = [
  { href: "/sobre-nosotros", label: "Sobre nosotros" },
  { href: "/transparencia", label: "Transparencia" },
  { href: "/aviso-legal", label: "Aviso legal" },
  { href: "/privacidad", label: "Privacidad y cookies" },
] as const;

export const categoryNav = categoryGroups.map((g) => ({ href: `/categoria/${g.id}`, label: g.name, id: g.id }));

export function isActive(pathname: string, href: string) {
  // Cuando Vercel renueva la portada en segundo plano, usePathname devuelve «/index».
  return href === "/" ? pathname === "/" || pathname === "/index" : pathname === href || pathname.startsWith(href + "/");
}
