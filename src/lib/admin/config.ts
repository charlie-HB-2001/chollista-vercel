/**
 * Conexión del panel con Supabase. La clave «publishable» no es secreta: lo que
 * cada persona puede hacer lo decide la base de datos con sus permisos (RLS).
 * El panel nunca usa la clave secreta ni `service_role`.
 */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ?? "";

export const supabaseConfig = url && key.startsWith("sb_publishable_") ? { url, key } : null;

/** Las cookies de la sesión solo viajan a /admin y el navegador no deja leerlas desde JavaScript. */
export const sessionCookie = { path: "/admin", httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" } as const;

export const LOGIN = "/admin/entrar";
export const SECOND_FACTOR = "/admin/verificacion";
export const LOGOUT = "/admin/salir";

/** Página que se pidió sin sesión, para volver a ella después de entrar. */
export const RETURN_COOKIE = "chollista-volver";

/** Dónde volver, o null si no compensa o no es una página del panel. El inicio y las pantallas de acceso no se guardan. */
export function returnPath(raw: string | undefined): string | null {
  if (!raw || raw.length > 2000 || !raw.startsWith("/admin/") || raw.includes("\\")) return null;
  const { pathname, search } = new URL(raw, "https://panel.invalid");
  if (!pathname.startsWith("/admin/") || [LOGIN, SECOND_FACTOR, LOGOUT, "/admin/sin-acceso"].includes(pathname)) return null;
  return pathname + search;
}
