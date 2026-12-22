import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { LOGIN, LOGOUT, SECOND_FACTOR, sessionCookie, supabaseConfig } from "@/lib/admin/config";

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
  if (onlyPage && ![onlyPage, LOGOUT].includes(request.nextUrl.pathname)) {
    const redirect = NextResponse.redirect(new URL(onlyPage, request.url));
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    response = redirect;
  }
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = { matcher: ["/admin/:path*"] };
