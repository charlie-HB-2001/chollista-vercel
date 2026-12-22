import "server-only";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { LOGIN, SECOND_FACTOR, sessionCookie, supabaseConfig } from "./config";
import type { Database } from "./database.types";

export type Db = SupabaseClient<Database>;
export type Role = "owner" | "editor";
export interface Panel {
  db: Db;
  userId: string;
  email: string;
  role: Role;
}
export type Access =
  | { state: "unconfigured" | "anonymous" }
  | { state: "second-factor" | "no-access"; db: Db; email: string }
  | ({ state: "ok" } & Panel);

/** Cliente con la sesión de la persona: la base de datos aplica sus permisos en cada consulta. */
export const getDb = cache(async (): Promise<Db | null> => {
  if (!supabaseConfig) return null;
  // El panel depende de la sesión y de la hora: nunca se prepara por adelantado.
  await connection();
  const jar = await cookies();
  return createServerClient<Database>(supabaseConfig.url, supabaseConfig.key, {
    cookieOptions: sessionCookie,
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) jar.set(name, value, options);
        } catch {
          // Una página no puede escribir cookies; de renovar la sesión se encarga src/proxy.ts.
        }
      },
    },
  });
});

/** Quién es y qué puede hacer. El papel lo dice la base de datos, no la sesión. */
export const getAccess = cache(async (): Promise<Access> => {
  const db = await getDb();
  if (!db) return { state: "unconfigured" };
  const claims = (await db.auth.getClaims()).data?.claims;
  if (!claims) return { state: "anonymous" };
  const email = claims.email ?? "";
  if (claims.aal !== "aal2") return { state: "second-factor", db, email };
  const [admin, owner] = await Promise.all([db.rpc("is_admin"), db.rpc("is_owner")]);
  if (admin.error ?? owner.error) throw new Error("No se han podido comprobar los permisos", { cause: admin.error ?? owner.error });
  if (!admin.data) return { state: "no-access", db, email };
  return { state: "ok", db, email, userId: claims.sub, role: owner.data ? "owner" : "editor" };
});

/** Lo llama cada página del panel antes de leer nada. Con "owner", solo deja pasar al propietario. */
export async function requirePanel(role: Role = "editor"): Promise<Panel> {
  const access = await getAccess();
  switch (access.state) {
    case "unconfigured":
    case "anonymous":
      redirect(LOGIN);
    case "second-factor":
      redirect(SECOND_FACTOR);
    case "no-access":
      redirect("/admin/sin-acceso");
  }
  if (role === "owner" && access.role !== "owner") redirect("/admin?aviso=propietario");
  return access;
}
