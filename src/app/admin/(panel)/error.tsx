"use client";

import { useEffect } from "react";
import { buttonClass } from "@/components/button";
import { ErrorState } from "@/components/states";

export default function PanelError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <ErrorState
      titleAs="h1"
      title="No se han podido leer los datos"
      text="Puede ser un fallo puntual de Supabase. Si el proyecto gratuito lleva una semana sin uso, puede estar en pausa."
      action={
        <button type="button" onClick={() => retry()} className={buttonClass()}>
          Reintentar
        </button>
      }
    />
  );
}
