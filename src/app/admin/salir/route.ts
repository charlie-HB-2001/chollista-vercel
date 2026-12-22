import { NextResponse } from "next/server";
import { getDb } from "@/lib/admin/access";
import { LOGIN } from "@/lib/admin/config";

/**
 * Cierra la sesión con una carga completa de la página: una navegación interna dejaría en
 * memoria las pantallas ya visitadas. Las cookies son SameSite=Lax, así que otra web no puede llamarla.
 */
export async function POST(request: Request) {
  await (await getDb())?.auth.signOut({ scope: "local" });
  return NextResponse.redirect(new URL(LOGIN, request.url), 303);
}
