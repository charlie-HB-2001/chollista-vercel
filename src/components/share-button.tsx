"use client";

import { useState } from "react";
import { Check, Copy, MessageCircle, Send, Share2, X } from "lucide-react";
import { buttonClass, iconButtonClass } from "./button";
import { Modal } from "./modal";

const optionClass = buttonClass({ variant: "outline", className: "w-full !justify-start" });
const iconProps = { size: 18, strokeWidth: 1.75, "aria-hidden": true } as const;

/**
 * Abre el menú de compartir del móvil. Si no lo hay, como en un ordenador o en el navegador
 * que llevan dentro otras aplicaciones, ofrece WhatsApp, Telegram y copiar la dirección.
 */
export function ShareButton({ title, path, label = "Compartir", className = "" }: { title: string; path: string; label?: string; className?: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState<"yes" | "failed" | null>(null);
  const close = () => setUrl(null);

  const share = async () => {
    const address = new URL(path, window.location.origin).toString();
    // En ordenador el menú del sistema suele estorbar más que ayudar.
    if (typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title, url: address });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return; // se ha cerrado el menú
      }
    }
    setCopied(null);
    setUrl(address);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url!);
      setCopied("yes");
    } catch {
      setCopied("failed");
    }
  };

  return (
    <>
      <button type="button" onClick={share} className={buttonClass({ variant: "outline", className })}>
        <Share2 size={16} strokeWidth={1.75} aria-hidden />
        {label}
      </button>
      <Modal open={url !== null} onClose={close} label={label} className="mx-0 mb-0 mt-auto w-full rounded-t-panel bg-panel sm:m-auto sm:w-96 sm:rounded-panel">
        {url && (
          <div className="p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
            <div className="mb-1 flex items-center justify-between">
              <h2 className="text-heading font-semibold">{label}</h2>
              <button type="button" onClick={close} aria-label="Cerrar" className={iconButtonClass}>
                <X {...iconProps} />
              </button>
            </div>
            <p className="mb-4 text-label text-ink-soft [overflow-wrap:anywhere]">{title}</p>
            <div className="space-y-2">
              <a data-autofocus href={`https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`} target="_blank" rel="noopener noreferrer" onClick={close} className={optionClass}>
                <MessageCircle {...iconProps} />
                WhatsApp
              </a>
              <a href={`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`} target="_blank" rel="noopener noreferrer" onClick={close} className={optionClass}>
                <Send {...iconProps} />
                Telegram
              </a>
              <button type="button" onClick={copy} className={optionClass}>
                {copied === "yes" ? <Check {...iconProps} /> : <Copy {...iconProps} />}
                <span aria-live="polite">{copied === "yes" ? "Enlace copiado" : copied === "failed" ? "No se ha podido copiar" : "Copiar enlace"}</span>
              </button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
