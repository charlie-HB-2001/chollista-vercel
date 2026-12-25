"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import type { BulkState } from "@/app/admin/_acciones/catalogo";
import { writeMarked, type Marked } from "@/lib/admin/marked";
import { buttonClass } from "../button";
import { FormMessage, keepOnFailure, type Option } from "./form";
import { RowItem, Rows } from "./ui";

export interface MarkedRow extends Marked {
  title: string;
  href: string;
  detail: React.ReactNode;
  badges: React.ReactNode;
  actions?: React.ReactNode;
}

/** Listado con casillas: al marcar alguna aparece abajo una barra para cambiar todas las marcadas a la vez. */
export function MarkedRows({ label, rows, action, choices, messageParam }: {
  label: string;
  rows: MarkedRow[];
  action: (state: BulkState | null, form: FormData) => Promise<BulkState>;
  choices: { name: string; label: string; options: Option[] }[];
  /** Nombre con el que /admin/mensaje recibe los marcados. */
  messageParam: "favoritos" | "chollos";
}) {
  const router = useRouter();
  const bar = useRef<HTMLFormElement>(null);
  const [marked, setMarked] = useState<ReadonlySet<string>>(new Set());
  const [values, setValues] = useState<Record<string, string>>({});
  const [state, dispatch, pending] = useActionState(
    keepOnFailure<BulkState>(async (previous, form) => {
      const result = await action(previous, form);
      // Quedan marcados solo los que han fallado, con el motivo al lado.
      if (result.saved?.length)
        startTransition(() => {
          setMarked((all) => new Set([...all].filter((id) => !result.saved!.includes(id))));
          if (result.saved!.length === form.get("items")?.toString().split(",").length) setValues({});
        });
      if (result.rowErrors && Object.keys(result.rowErrors).length > 0) startTransition(() => router.refresh());
      return result;
    }),
    null,
  );
  useEffect(() => {
    // El botón pulsado desaparece al quedar todo desmarcado: el foco pasa a la barra, donde está el resultado.
    if (state?.ok && Object.keys(state.rowErrors ?? {}).length === 0) bar.current?.focus();
  }, [state]);
  // Al filtrar o pasar de página cambian las filas: lo que ya no está a la vista ni cuenta ni se envía.
  const selected = rows.filter((r) => marked.has(r.id));
  const chosen = choices.filter((c) => values[c.name]);
  const toggle = (id: string) =>
    setMarked((all) => {
      const next = new Set(all);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  return (
    <>
      <label className="mb-2 inline-flex min-h-11 items-center gap-2.5 px-4 text-label md:min-h-9">
        <input type="checkbox" checked={selected.length === rows.length} onChange={() => setMarked(selected.length === rows.length ? new Set() : new Set(rows.map((r) => r.id)))} className="size-5 shrink-0 accent-accent md:size-4" />
        {selected.length === 0 ? "Marcar todos" : selected.length === 1 ? "1 marcado" : `${selected.length} marcados`}
      </label>
      <Rows label={label}>
        {rows.map((r) => {
          const error = !pending && marked.has(r.id) && state?.rowErrors?.[r.id]?.row;
          return (
            <RowItem
              key={r.id}
              mark={<input type="checkbox" aria-label={`Marcar ${r.title}`} checked={marked.has(r.id)} onChange={() => toggle(r.id)} className="size-5 shrink-0 accent-accent md:size-4" />}
              href={r.href}
              title={r.title}
              detail={error ? <>{r.detail}<p className="mt-1 text-label text-danger">{error}</p></> : r.detail}
              badges={r.badges}
              actions={r.actions}
            />
          );
        })}
      </Rows>
      {(selected.length > 0 || pending || state) && (
        <form
          ref={bar}
          tabIndex={-1}
          aria-label="Cambiar los marcados"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (pending) return;
            const form = new FormData(e.currentTarget);
            form.set("items", writeMarked(selected));
            startTransition(() => dispatch(form));
          }}
          className="sticky bottom-0 z-20 -mx-4 mt-4 flex flex-wrap items-center gap-2 border-t border-line bg-panel px-4 py-3 md:mx-0 md:rounded-card md:border"
        >
          {(selected.length > 0 || pending) && (
            <>
              {choices.map((c) => (
                <select key={c.name} name={c.name} aria-label={`${c.label} para los marcados`} value={values[c.name] ?? ""} onChange={(e) => setValues((all) => ({ ...all, [c.name]: e.target.value }))} className="h-11 min-w-0 flex-1 basis-36 rounded-control border border-line-field bg-panel px-3 text-base text-ink md:h-10 md:flex-none md:basis-auto md:text-label">
                  <option value="">{c.label}…</option>
                  {c.options.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              ))}
              <button type="submit" disabled={pending || chosen.length === 0} className={buttonClass()}>
                {pending ? "Guardando…" : `Aplicar a ${selected.length}`}
              </button>
              <Link href={`/admin/mensaje?${messageParam}=${selected.map((r) => r.id).join(",")}`} className={buttonClass({ variant: "outline" })}>
                Preparar mensaje
              </Link>
            </>
          )}
          <FormMessage state={pending ? null : state} />
        </form>
      )}
    </>
  );
}
