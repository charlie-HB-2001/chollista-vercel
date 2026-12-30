"use client";

import { useEffect } from "react";

/** Recorrido máximo de una capa, en píxeles. */
const MAX_SCROLL = 32;

/**
 * Mueve cada elemento con `data-depth` dentro de la portada: con el ratón en ordenador y con el desplazamiento en móvil y tableta.
 * `data-depth` son los píxeles que recorre como mucho. Escribe el `transform` directamente, sin pasar por React, y solo trabaja
 * mientras algo se mueve y la portada está a la vista. Con «reducir movimiento» no hace nada.
 */
export function useParallax(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const mouse = matchMedia("(hover: hover) and (pointer: fine) and (min-width: 64rem)");
    const layers = [...root.querySelectorAll<HTMLElement>("[data-depth]")].map((el) => ({ el, depth: Number(el.dataset.depth) }));
    const target = { x: 0, y: 0 };
    const at = { x: 0, y: 0 };
    let frame = 0;
    let last = 0;
    let visible = true;

    const draw = (time: number) => {
      // La interpolación depende del tiempo y no de los fotogramas: va igual a 60 que a 120 Hz.
      const step = 1 - Math.exp(-Math.min(time - last, 50) / 140);
      last = time;
      at.x += (target.x - at.x) * step;
      at.y += (target.y - at.y) * step;
      const settled = Math.abs(target.x - at.x) + Math.abs(target.y - at.y) < 0.002;
      if (settled) Object.assign(at, target);
      for (const { el, depth } of layers) el.style.transform = `translate3d(${(at.x * depth).toFixed(2)}px, ${(at.y * depth).toFixed(2)}px, 0)`;
      frame = settled ? 0 : requestAnimationFrame(draw);
    };
    const wake = () => {
      if (frame || !visible || reduced.matches) return;
      last = performance.now();
      frame = requestAnimationFrame(draw);
    };

    const onMove = (e: PointerEvent) => {
      if (!mouse.matches || e.pointerType !== "mouse") return;
      const box = root.getBoundingClientRect();
      target.x = -((e.clientX - box.left) / box.width - 0.5) * 2;
      target.y = -((e.clientY - box.top) / box.height - 0.5);
      wake();
    };
    const onLeave = () => {
      if (!mouse.matches) return;
      target.x = target.y = 0;
      wake();
    };
    const onScroll = () => {
      if (mouse.matches) return;
      target.x = 0;
      target.y = -Math.min(scrollY / root.offsetHeight, 1) * (MAX_SCROLL / 26);
      wake();
    };
    const onPreference = () => {
      cancelAnimationFrame(frame);
      frame = target.x = target.y = at.x = at.y = 0;
      for (const { el } of layers) el.style.transform = "";
      onScroll();
    };
    // Fuera de la pantalla se paran también las manchas del fondo.
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      root.toggleAttribute("data-parado", !visible);
      if (visible) wake();
    });

    seen.observe(root);
    root.addEventListener("pointermove", onMove, { passive: true });
    root.addEventListener("pointerleave", onLeave);
    addEventListener("scroll", onScroll, { passive: true });
    reduced.addEventListener("change", onPreference);
    mouse.addEventListener("change", onPreference);
    onScroll();
    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      removeEventListener("scroll", onScroll);
      reduced.removeEventListener("change", onPreference);
      mouse.removeEventListener("change", onPreference);
    };
  }, [ref]);
}
