"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpToLine } from "lucide-react";
import { arrangeFavorites } from "@/app/admin/_acciones/catalogo";
import { move } from "@/lib/admin/reorder";
import { buttonClass, iconButtonClass } from "../button";
import { ActionForm, SubmitButton } from "./form";
import { useUnsavedWarning } from "./unsaved";

interface Item {
  id: string;
  name: string;
  featured: boolean;
  version: string;
}

/** Lista de una categoría con botones para subir y bajar, que también sirven con el teclado y en el móvil. */
export function FavoriteArranger({ category, items }: { category: string; items: Item[] }) {
  const [list, setList] = useState(items);
  const [said, setSaid] = useState("");
  const dirty = list.some((x, i) => x.id !== items[i].id || x.featured !== items.find((o) => o.id === x.id)!.featured);
  useUnsavedWarning(dirty);

  const go = (from: number, to: number) => {
    setList(move(list, from, to));
    setSaid(`${list[from].name}: posición ${to + 1} de ${list.length}`);
  };

  return (
    <ActionForm
      action={arrangeFavorites}
      label="Ordenar Favoritos"
      hidden={{
        category_id: category,
        order: list.map((x) => x.id).join(","),
        featured: list.filter((x) => x.featured).map((x) => x.id).join(","),
        seen: items.map((x) => `${x.id}|${x.version}`).join(","),
      }}
    >
      <ol aria-label="Favoritos de la categoría" className="divide-y divide-line overflow-hidden rounded-card border border-line bg-panel">
        {list.map((x, i) => (
          <li key={x.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 md:px-4">
            <span className="tabular w-6 shrink-0 text-right text-label text-muted">{i + 1}</span>
            <span className="min-w-0 flex-1 basis-40 break-words text-label font-medium">{x.name}</span>
            <span className="ml-auto flex items-center">
              <label className="mr-1 flex min-h-11 items-center gap-2 px-1 text-caption text-ink-soft">
                <input type="checkbox" checked={x.featured} onChange={() => setList(list.map((o) => (o.id === x.id ? { ...o, featured: !o.featured } : o)))} className="size-5 accent-accent md:size-4" />
                Portada<span className="sr-only">: {x.name}</span>
              </label>
              {/* aria-disabled y no disabled: al llegar arriba el botón no pierde el foco. */}
              <button type="button" aria-disabled={i === 0} onClick={() => i > 0 && go(i, 0)} className={`${iconButtonClass} aria-disabled:opacity-30`} aria-label={`Poner al principio: ${x.name}`} title="Al principio">
                <ArrowUpToLine size={18} strokeWidth={1.75} aria-hidden />
              </button>
              <button type="button" aria-disabled={i === 0} onClick={() => i > 0 && go(i, i - 1)} className={`${iconButtonClass} aria-disabled:opacity-30`} aria-label={`Subir: ${x.name}`} title="Subir">
                <ArrowUp size={18} strokeWidth={1.75} aria-hidden />
              </button>
              <button type="button" aria-disabled={i === list.length - 1} onClick={() => i < list.length - 1 && go(i, i + 1)} className={`${iconButtonClass} aria-disabled:opacity-30`} aria-label={`Bajar: ${x.name}`} title="Bajar">
                <ArrowDown size={18} strokeWidth={1.75} aria-hidden />
              </button>
            </span>
          </li>
        ))}
      </ol>
      <p role="status" className="sr-only">{said}</p>
      {dirty && (
        <div className="sticky bottom-0 z-20 -mx-4 flex flex-wrap items-center gap-3 border-t border-line bg-panel px-4 py-3 md:mx-0 md:rounded-card md:border">
          <SubmitButton>Guardar el orden</SubmitButton>
          <button type="button" onClick={() => setList(items)} className={buttonClass({ variant: "ghost" })}>Descartar</button>
        </div>
      )}
    </ActionForm>
  );
}
