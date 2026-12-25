"use client";

import { useEffect } from "react";

/**
 * Avisa de cada pulsación en un enlace a Amazon para sumarla al total del día (docs/PANEL.md).
 * Solo envía el producto y la página, sin cookies, y no retrasa ni cambia el enlace.
 */
export function AmazonClicks() {
  useEffect(() => {
    const count = (e: MouseEvent) => {
      const slug = e.button < 2 && e.target instanceof Element && e.target.closest<HTMLElement>("a[data-producto]")?.dataset.producto;
      if (!slug) return;
      fetch("/api/pulsaciones", { method: "POST", body: JSON.stringify({ slug, page: location.pathname }), keepalive: true, credentials: "omit" }).catch(() => {});
    };
    // El botón central abre otra pestaña y solo lanza «auxclick».
    document.addEventListener("click", count);
    document.addEventListener("auxclick", count);
    return () => {
      document.removeEventListener("click", count);
      document.removeEventListener("auxclick", count);
    };
  }, []);
  return null;
}
