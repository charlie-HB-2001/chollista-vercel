"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Share2 } from "lucide-react";
import { buttonClass } from "./button";

/** Abre el menú de compartir del móvil o, si no lo hay, copia la dirección de la página. */
export function ShareButton({ title, path, className = "" }: { title: string; path: string; className?: string }) {
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const say = (text: string) => {
    setMessage(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(""), 2500);
  };

  const share = async () => {
    const url = new URL(path, window.location.origin).toString();
    // En ordenador el menú del sistema suele estorbar más que ayudar: se copia.
    if (typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return; // se ha cerrado el menú
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      say("Enlace copiado");
    } catch {
      say("No se ha podido copiar");
    }
  };

  const Icon = message === "Enlace copiado" ? Check : Share2;
  return (
    <button type="button" onClick={share} className={buttonClass({ variant: "outline", className })}>
      <Icon size={16} strokeWidth={1.75} aria-hidden />
      <span aria-live="polite">{message || "Compartir"}</span>
    </button>
  );
}
