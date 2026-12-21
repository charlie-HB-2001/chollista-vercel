"use client";

import { useSyncExternalStore } from "react";

const MINUTE = 60_000;
const subscribe = (cb: () => void) => {
  const id = setInterval(cb, MINUTE);
  return () => clearInterval(id);
};

/** Hora actual redondeada al minuto; null en el HTML del servidor. */
export function useNow(): number | null {
  return useSyncExternalStore(subscribe, () => Math.floor(Date.now() / MINUTE) * MINUTE, () => null);
}
