import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { buttonClass } from "@/components/button";
import { getAccess } from "@/lib/admin/access";
import { LOGOUT } from "@/lib/admin/config";

export const metadata: Metadata = { title: "Sin acceso" };
export const instant = false;

export default async function NoAccessPage() {
  const access = await getAccess();
  if (access.state !== "no-access") redirect("/admin");
  return (
    <>
      <h1 className="text-heading font-semibold">Esta cuenta no tiene acceso</h1>
      <p className="mt-2 text-label text-muted">Has entrado como {access.email}, pero el propietario no le ha dado permiso para usar el panel.</p>
      <form method="post" action={LOGOUT} className="mt-5">
        <button type="submit" className={buttonClass({ className: "w-full" })}>Salir</button>
      </form>
    </>
  );
}
