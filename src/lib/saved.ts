"use client";

import { useSyncExternalStore } from "react";

/**
 * Lista de productos guardados por quien visita la web. Vive solo en su navegador:
 * no se envía a ningún sitio y se borra con los datos de navegación.
 */
export const SAVED_KEY = "chollista:guardados";
const MAX = 200;
const EMPTY: readonly string[] = [];

/** Lo guardado puede estar estropeado o venir de una versión anterior. */
export function parseSaved(raw: string | null): readonly string[] {
  if (!raw) return EMPTY;
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return EMPTY;
    return [...new Set(value.filter((id): id is string => typeof id === "string"))].slice(0, MAX);
  } catch {
    return EMPTY;
  }
}

/** Añade al principio, para ver antes lo último que se ha guardado, o quita. */
export const toggled = (ids: readonly string[], id: string): readonly string[] => (ids.includes(id) ? ids.filter((i) => i !== id) : [id, ...ids].slice(0, MAX));

let current: readonly string[] | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

function read(): readonly string[] {
  if (current) return current;
  try {
    current = parseSaved(localStorage.getItem(SAVED_KEY));
  } catch {
    current = EMPTY; // navegador que no deja guardar datos
  }
  return current;
}

function write(ids: readonly string[]) {
  current = ids;
  try {
    if (ids.length) localStorage.setItem(SAVED_KEY, JSON.stringify(ids));
    else localStorage.removeItem(SAVED_KEY);
  } catch {
    // Sin sitio o sin permiso: la lista dura lo que la visita.
  }
  notify();
}

/** Otra pestaña ha cambiado la lista. */
function onStorage(e: StorageEvent) {
  if (e.key !== SAVED_KEY && e.key !== null) return;
  current = null;
  notify();
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

/** Añade varios de una vez, en su orden, delante de lo que ya había. */
export const merged = (ids: readonly string[], more: readonly string[]): readonly string[] => [...new Set([...more, ...ids])].slice(0, MAX);

export const toggleSaved = (id: string) => write(toggled(read(), id));
export const saveAll = (ids: readonly string[]) => write(merged(read(), ids));
export const clearSaved = () => write(EMPTY);

/** Identificadores guardados, primero los últimos; null en el HTML del servidor, que no los conoce. */
export function useSaved(): readonly string[] | null {
  return useSyncExternalStore(subscribe, read, () => null);
}
