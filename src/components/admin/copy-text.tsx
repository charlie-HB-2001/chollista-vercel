"use client";

import { useId, useState } from "react";
import { buttonClass } from "../button";

/** Texto que se puede retocar antes de copiarlo. Los retoques no se guardan. */
export function CopyText({ label, text, rows = 9 }: { label: string; text: string; rows?: number }) {
  const id = useId();
  const [value, setValue] = useState(text);
  const [message, setMessage] = useState("");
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
        <span role="status" className="text-label text-muted">
          {message}
        </span>
      </div>
    </div>
  );
}
