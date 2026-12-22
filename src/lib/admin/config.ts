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
