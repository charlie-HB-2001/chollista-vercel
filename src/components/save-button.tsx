"use client";

import { Bookmark } from "lucide-react";
import { toggleSaved, useSaved } from "@/lib/saved";
import { buttonClass, iconButtonClass } from "./button";

/** Guarda o quita un producto de la lista propia. Con `withText`, el botón ancho de la ficha. */
export function SaveButton({ productId, name, withText = false, className = "" }: { productId: string; name: string; withText?: boolean; className?: string }) {
  const saved = useSaved()?.includes(productId) ?? false;
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={withText ? undefined : `Guardar ${name}`}
      title={saved ? "Quitar de Guardados" : "Guardar"}
      onClick={() => toggleSaved(productId)}
      className={`${withText ? buttonClass({ variant: "outline" }) : iconButtonClass} ${className}`}
    >
      <Bookmark size={withText ? 16 : 19} strokeWidth={1.75} fill={saved ? "currentColor" : "none"} className={saved ? "text-accent-strong" : ""} aria-hidden />
      {withText && (
        <span>
          {saved ? "Guardado" : "Guardar"}
          <span className="sr-only"> {name}</span>
        </span>
      )}
    </button>
  );
}
