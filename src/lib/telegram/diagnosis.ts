/**
 * Traduce los fallos de AUTOMATION_DATABASE_URL a algo que se pueda arreglar.
 * Nunca devuelve la dirección, el usuario, la contraseña ni el error original.
 */
const EXAMPLE = /YOUR-PASSWORD|LA_CONTRASE/i;

/** Proyecto de Supabase al que apunta NEXT_PUBLIC_SUPABASE_URL; null en local. */
export const projectRef = (supabaseUrl: string | undefined) => /^https:\/\/([a-z0-9]{20})\.supabase\.co\b/.exec(supabaseUrl ?? "")?.[1] ?? null;

/** Errores que se ven en la propia dirección, sin conectar; null si no hay ninguno. */
export function databaseUrlProblem(databaseUrl: string, project: string | null): string | null {
  if (!/^postgres(ql)?:\/\//.test(databaseUrl)) return "La dirección tiene que empezar por postgresql://";
  let url: URL;
  let password: string;
  try {
    url = new URL(databaseUrl);
    password = decodeURIComponent(url.password);
  } catch {
    return "La dirección no se puede leer. Suele ser por un símbolo en la contraseña: usa solo letras y números";
  }
  if (!url.hostname || !url.username) return "A la dirección le falta el servidor o el usuario";
  if (!password) return "A la dirección le falta la contraseña";
  if (EXAMPLE.test(password)) return "La dirección lleva todavía el texto de ejemplo en lugar de la contraseña";
  if (/^db\.[a-z0-9]+\.supabase\.co$/.test(url.hostname)) return "Es la conexión directa, que no funciona desde Vercel. Usa la dirección «Transaction pooler» de Supabase";

  const [role, ref] = decodeURIComponent(url.username).split(".");
  if (url.hostname.endsWith(".pooler.supabase.com")) {
    if (!ref) return "Al usuario le falta el identificador del proyecto: tiene que ser chollista_web, un punto y el identificador";
    if (project && ref !== project) return "El identificador que lleva el usuario es de otro proyecto de Supabase";
  }
  if (role === "postgres" || role === "service_role") return "Usa el usuario chollista_web: el que has puesto tiene permiso para todo";
  return null;
}

/** Explica un fallo de conexión o de permisos. */
export function explainDatabaseError(error: unknown): string {
  const { code = "", message = "" } = (typeof error === "object" && error !== null ? error : {}) as { code?: string; message?: string };
  // El intermediario de Supabase no usa códigos propios: hay que mirar su texto.
  if (/circuit ?breaker|too many (failed )?auth/i.test(message)) return "Supabase ha bloqueado la conexión por demasiados intentos con una contraseña incorrecta. Corrígela y espera unos minutos";
  if (/tenant|no such project/i.test(message)) return "Supabase no reconoce el usuario. Revisa que sea chollista_web, un punto y el identificador del proyecto, y la región del servidor";
  if (code === "28P01") return "Supabase rechaza la contraseña de chollista_web, o ese usuario no está creado. La contraseña tiene que ser la que se le puso al crearlo";
  if (code === "28000" || code === "3D000") return "El usuario chollista_web no existe o no puede entrar";
  if (code === "42883" || code === "3F000") return "Falta aplicar la migración 0006 o la 0007 en Supabase";
  if (code === "42501") return "El usuario no tiene el rol chollista_automation";
  if (code === "53300" || /max.*clients|remaining connection/i.test(message)) return "La base de datos no admite más conexiones ahora mismo";
  if (["CONNECT_TIMEOUT", "ENOTFOUND", "ECONNREFUSED", "ECONNRESET", "EAI_AGAIN", "CONNECTION_CLOSED"].includes(code)) return "El servidor de la base de datos no responde. Revisa la dirección y que el proyecto de Supabase no esté en pausa";
  return "La base de datos ha fallado por un motivo desconocido. El detalle está en los registros de Supabase";
}
