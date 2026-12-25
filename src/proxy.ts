import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { LOGIN, LOGOUT, RETURN_COOKIE, returnPath, SECOND_FACTOR, sessionCookie, supabaseConfig } from "@/lib/admin/config";

/**
 * Primera puerta del panel: renueva la sesión y manda a iniciarla, o a completarla, a quien le falta.
 * No sustituye a la comprobación de cada página y cada acción (src/lib/admin/access.ts),
 * que es la que decide, ni a los permisos de la base de datos.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  // Hasta poner el segundo factor solo se puede ir a la página que lo pide.
  let onlyPage: string | null = LOGIN;
  if (supabaseConfig) {
    const supabase = createServerClient(supabaseConfig.url, supabaseConfig.key, {
      cookieOptions: sessionCookie,
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookies) => {
          for (const { name, value } of cookies) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookies) response.cookies.set(name, value, options);
        },
      },
    });
    const claims = (await supabase.auth.getClaims()).data?.claims;
    if (claims) onlyPage = claims.aal === "aal2" ? null : SECOND_FACTOR;
  }
  const redirectTo = (path: string) => {
    const redirect = NextResponse.redirect(new URL(path, request.url));
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    response = redirect;
  };
  const { pathname, search } = request.nextUrl;
  if (onlyPage && ![onlyPage, LOGOUT].includes(pathname)) {
    redirectTo(onlyPage);
    // Solo las páginas que abre la persona, no lo que Next.js pide por su cuenta.
    const wanted = request.headers.get("sec-fetch-mode") === "navigate" ? returnPath(pathname + search) : null;
    if (wanted) response.cookies.set(RETURN_COOKIE, wanted, { ...sessionCookie, maxAge: 15 * 60 });
  } else if (!onlyPage && pathname === "/admin" && request.cookies.has(RETURN_COOKIE)) {
    const wanted = returnPath(request.cookies.get(RETURN_COOKIE)!.value);
    if (wanted) redirectTo(wanted);
    response.cookies.set(RETURN_COOKIE, "", { ...sessionCookie, maxAge: 0 });
  }
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = { matcher: ["/admin/:path*"] };
