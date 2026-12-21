"use client";

import { useEffect, useRef } from "react";

/**
 * Panel modal sobre <dialog>: el navegador retiene el foco dentro, cierra con
 * Escape y devuelve el foco al botón que lo abrió. El contenido marcado con
 * data-autofocus recibe el foco al abrir.
 */
export function Modal({ open, onClose, label, className, children }: { open: boolean; onClose: () => void; label: string; className: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={`max-h-none max-w-none text-ink backdrop:bg-ink/30 ${className}`}
    >
      {open && children}
    </dialog>
  );
}
