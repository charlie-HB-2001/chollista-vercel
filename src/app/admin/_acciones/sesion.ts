"use server";

import { redirect } from "next/navigation";
import { failed } from "@/lib/admin/action";
import { getAccess, getDb } from "@/lib/admin/access";
import { SECOND_FACTOR } from "@/lib/admin/config";
import type { ActionState } from "@/lib/admin/forms";

const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
};

export async function signIn(_: ActionState | null, form: FormData): Promise<ActionState> {
  const db = await getDb();
  if (!db) return failed("El panel todavía no está conectado a Supabase.");
  const { error } = await db.auth.signInWithPassword({ email: text(form, "email").trim(), password: text(form, "password") });
  if (error?.status === 429) return failed("Demasiados intentos. Espera unos minutos.");
  // Siempre el mismo mensaje, para no confirmar qué correos tienen cuenta.
  if (error) return error.status === 400 ? failed("El correo o la contraseña no son correctos.") : failed("No se ha podido conectar con el inicio de sesión. Vuelve a intentarlo.");
  redirect(SECOND_FACTOR);
}

export type EnrollState = ActionState & { factorId?: string; qr?: string; secret?: string };

/** Alta de la aplicación de códigos. Solo si la cuenta todavía no tiene ninguna. */
export async function startEnrollment(): Promise<EnrollState> {
  const access = await getAccess();
  if (access.state !== "second-factor") return failed("Vuelve a iniciar sesión.");
  const { mfa } = access.db.auth;
  const { data: factors, error: listError } = await mfa.listFactors();
  if (listError) return failed("No se ha podido preparar el código. Vuelve a intentarlo.");
  if (factors.totp.length > 0) return failed("Tu cuenta ya tiene una aplicación de códigos. Recarga la página.");
  // Restos de un alta que se dejó a medias.
  for (const factor of factors.all) if (factor.status === "unverified") await mfa.unenroll({ factorId: factor.id });
  const { data, error } = await mfa.enroll({ factorType: "totp", friendlyName: "Panel de Chollista", issuer: "Chollista" });
  if (error) return failed("No se ha podido preparar el código. Vuelve a intentarlo.");
  return { ok: true, message: "", factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret };
}

export async function verifyCode(_: ActionState | null, form: FormData): Promise<ActionState> {
  const access = await getAccess();
  if (access.state !== "second-factor") redirect("/admin");
  const code = text(form, "code").replace(/\s/g, "");
  if (!/^\d{6}$/.test(code)) return failed("Escribe las 6 cifras del código.");
  const { error } = await access.db.auth.mfa.challengeAndVerify({ factorId: text(form, "factorId"), code });
  if (error) return failed(error.status === 429 ? "Demasiados intentos. Espera unos minutos." : "El código no es correcto o ha caducado. Prueba con el siguiente.");
  return { ok: true, message: "Código correcto. Entrando…" };
}
