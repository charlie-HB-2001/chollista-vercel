import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { signIn } from "@/app/admin/_acciones/sesion";
import { ActionForm, SubmitButton, TextField } from "@/components/admin/form";
import { getAccess } from "@/lib/admin/access";

export const metadata: Metadata = { title: "Entrar" };
export const instant = false;

export default async function LoginPage() {
  const { state } = await getAccess();
  if (state === "unconfigured")
    return (
      <>
        <h1 className="text-heading font-semibold">Panel sin conectar</h1>
        <p className="mt-2 text-label text-muted">
          Faltan las variables <code>NEXT_PUBLIC_SUPABASE_URL</code> y <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code>. La web pública funciona igual sin ellas.
        </p>
      </>
    );
  if (state !== "anonymous") redirect("/admin");
  return (
    <>
      <h1 className="mb-5 text-heading font-semibold">Entrar en el panel</h1>
      <ActionForm action={signIn}>
        <TextField name="email" type="email" label="Correo" autoComplete="username" autoFocus />
        <TextField name="password" type="password" label="Contraseña" autoComplete="current-password" />
        <SubmitButton className="w-full">Entrar</SubmitButton>
      </ActionForm>
    </>
  );
}
