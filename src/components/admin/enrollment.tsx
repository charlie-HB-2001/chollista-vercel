"use client";

import Image from "next/image";
import { useActionState } from "react";
import { startEnrollment, verifyCode, type EnrollState } from "@/app/admin/_acciones/sesion";
import type { ActionState } from "@/lib/admin/forms";
import { buttonClass } from "../button";
import { ActionForm, FormMessage, SubmitButton, TextField } from "./form";

/** Entra con una carga completa, para que el código QR y su clave no se queden en la memoria de la página. */
async function verifyAndEnter(state: ActionState | null, form: FormData) {
  const result = await verifyCode(state, form);
  if (result.ok) window.location.replace("/admin");
  return result;
}

export function CodeForm({ factorId }: { factorId: string }) {
  return (
    <ActionForm action={verifyAndEnter} hidden={{ factorId }}>
      <TextField name="code" label="Código de 6 cifras" inputMode="numeric" autoComplete="one-time-code" maxLength={7} autoFocus />
      <SubmitButton className="w-full">Continuar</SubmitButton>
    </ActionForm>
  );
}

/** Alta de la aplicación de códigos, la primera vez que alguien entra. */
export function Enrollment() {
  const [state, start, pending] = useActionState<EnrollState | null>(startEnrollment, null);
  if (state?.factorId && state.qr)
    return (
      <div className="space-y-4">
        <ol className="list-decimal space-y-1 pl-5 text-label text-ink-soft">
          <li>Abre tu aplicación de códigos y elige añadir una cuenta.</li>
          <li>Escanea este código QR.</li>
          <li>Escribe abajo las 6 cifras que aparecen.</li>
        </ol>
        <Image src={state.qr} alt="Código QR para la aplicación de códigos" width={200} height={200} unoptimized className="mx-auto rounded-control bg-white p-2" />
        <details className="text-label">
          <summary className="min-h-11 cursor-pointer py-2.5 font-medium text-accent-strong">No puedo escanearlo</summary>
          <p className="text-muted">Escribe esta clave en la aplicación. No la compartas con nadie.</p>
          <p className="mt-1 break-all font-mono">{state.secret}</p>
        </details>
        <CodeForm factorId={state.factorId} />
      </div>
    );
  return (
    <form action={start} className="space-y-4">
      <p className="text-label text-ink-soft">
        Para entrar hace falta, además de la contraseña, un código que cambia cada 30 segundos. Necesitas una aplicación en el móvil, como Google Authenticator, Microsoft Authenticator o la de contraseñas del iPhone.
      </p>
      <button type="submit" disabled={pending} className={buttonClass({ className: "w-full" })}>
        {pending ? "Preparando…" : "Configurar el código"}
      </button>
      <FormMessage state={state} />
    </form>
  );
}
