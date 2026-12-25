"use client";

import { useId, useState, useSyncExternalStore } from "react";
import { buttonClass } from "../button";

const never = () => () => {};

/** Texto que se puede retocar antes de copiarlo. Los retoques no se guardan. */
export function CopyText({ label, text, rows = 9, share = false, limit }: { label: string; text: string; rows?: number; /** Botones para mandarlo desde aquí. */ share?: boolean; /** Avisa si pasa de estos caracteres. */ limit?: number }) {
  const id = useId();
  const [value, setValue] = useState(text);
  const [message, setMessage] = useState("");
  // Solo se sabe en el navegador: en el servidor se da por hecho que no.
  const canShare = useSyncExternalStore(never, () => typeof navigator.share === "function", () => false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setMessage("Copiado.");
    } catch {
      setMessage("El navegador no deja copiar. Selecciona el texto y cópialo a mano.");
    }
  };
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-label font-medium">
        {label}
      </label>
      <textarea
        id={id}
        rows={rows}
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setMessage("");
        }}
        className="block w-full rounded-control border border-line-field bg-panel px-3 py-2 text-base text-ink md:text-label"
      />
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={copy} className={buttonClass({ size: "sm", variant: "outline" })}>
          Copiar
        </button>
        {share && (
          <>
            {/* Se abre en otra pestaña con el texto escrito; quien lo manda elige a quién. */}
            <a href={`https://wa.me/?text=${encodeURIComponent(value)}`} target="_blank" rel="noreferrer" className={buttonClass({ size: "sm", variant: "outline" })}>
              Abrir en WhatsApp
            </a>
            {canShare && (
              // Cerrar el menú de compartir llega como error: no hay nada que avisar.
              <button type="button" onClick={() => void navigator.share({ text: value }).catch(() => {})} className={buttonClass({ size: "sm", variant: "outline" })}>
                Compartir…
              </button>
            )}
          </>
        )}
        <span role="status" className="text-label text-muted">
          {message}
        </span>
        {limit && value.length > limit && <span className="text-label text-warning">Tiene {value.length} caracteres y Telegram admite {limit}: quita alguno.</span>}
      </div>
    </div>
  );
}
