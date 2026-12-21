"use client";

import { useEffect } from "react";
import { buttonClass } from "@/components/button";
import { ErrorState } from "@/components/states";

export default function PageError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <ErrorState
      titleAs="h1"
      title="No hemos podido cargar esta página"
      text="Puede ser un fallo puntual. Vuelve a intentarlo en unos segundos."
      action={
        <button type="button" onClick={() => retry()} className={buttonClass()}>
          Reintentar
        </button>
      }
    />
  );
}
