import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CodeForm, Enrollment } from "@/components/admin/enrollment";
import { buttonClass } from "@/components/button";
import { getAccess } from "@/lib/admin/access";
import { LOGOUT } from "@/lib/admin/config";

export const metadata: Metadata = { title: "Verificación en dos pasos" };
export const instant = false;

export default async function VerificationPage() {
  const access = await getAccess();
  if (access.state !== "second-factor") redirect("/admin");
  const { data, error } = await access.db.auth.mfa.listFactors();
  if (error) throw new Error("No se ha podido leer la verificación en dos pasos", { cause: error });
  const factor = data.totp[0];
  return (
    <>
      <h1 className="mb-3 text-heading font-semibold">Verificación en dos pasos</h1>
      {factor ? <CodeForm factorId={factor.id} /> : <Enrollment />}
      <form method="post" action={LOGOUT} className="mt-3">
        <button type="submit" className={buttonClass({ variant: "ghost", className: "w-full" })}>Usar otra cuenta</button>
      </form>
    </>
  );
}
