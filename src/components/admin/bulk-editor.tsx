"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useId, useState } from "react";
import { updateProducts, type BulkState } from "@/app/admin/_acciones/catalogo";
import type { BulkChange, BulkField, BulkValues } from "@/lib/admin/bulk";
import { buttonClass } from "../button";
import { FormMessage, keepOnFailure, type Option } from "./form";
import { useUnsavedWarning } from "./unsaved";

export interface BulkProduct {
  id: string;
  updatedAt: string;
  /** Categoría que se deduce del nombre; «otros» si no se deduce ninguna. */
  suggestedCategory: string;
  /** Marca que se reconoce en el nombre. */
  suggestedBrand: string | null;
  values: BulkValues;
}

type Edits = Record<string, Omit<BulkChange, "id">>;

const SUGGESTED = "(sugerida)";
const columns = "xl:grid xl:grid-cols-[1.5rem_minmax(0,3fr)_minmax(0,1.2fr)_minmax(0,1.4fr)_minmax(0,1.1fr)] xl:gap-3";
const controlClass = "w-full rounded-control border bg-panel px-3 text-base text-ink md:text-label";

function Control({ label, value, onChange, error, changed, options, rows, compact = true, name }: {
  label: string;
  /** Nombre del producto, para lectores de pantalla. */
  name: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  changed: boolean;
  options?: Option[];
  rows?: number;
  /** En pantallas anchas el nombre de la columna ya lo dice la cabecera. */
  compact?: boolean;
}) {
  const id = useId();
  const attributes = {
    id,
    value,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${id}-error` : undefined,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => onChange(e.target.value),
    className: `${controlClass} ${rows ? "block py-2" : "h-11 md:h-10"} ${error ? "border-danger" : changed ? "border-accent" : "border-line-field"}`,
  };
  return (
    <div className="min-w-0">
      <label htmlFor={id} className={`mb-1 block text-caption text-muted ${compact ? "xl:sr-only" : ""}`}>
        {label}
        <span className="sr-only"> de {name}</span>
      </label>
      {options ? (
        <select {...attributes}>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ) : rows ? (
        <textarea rows={rows} {...attributes} />
      ) : (
        <input type="text" {...attributes} />
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-caption text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/** Tabla para corregir muchos productos y guardarlos de una vez. Solo se envía lo que ha cambiado. */
export function BulkEditor({ products, categories, statuses }: { products: BulkProduct[]; categories: Option[]; statuses: Option[] }) {
  const router = useRouter();
  const [edits, setEdits] = useState<Edits>({});
  const [marked, setMarked] = useState<ReadonlySet<string>>(new Set());
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [state, dispatch, pending] = useActionState(
    keepOnFailure<BulkState>(async (previous, form) => {
      const result = await updateProducts(previous, form);
      // En la misma transición que los datos nuevos: si no, se vería un momento lo anterior.
      if (result.saved?.length) startTransition(() => setEdits((all) => Object.fromEntries(Object.entries(all).filter(([id]) => !result.saved!.includes(id)))));
      // Trae la versión actual de lo que ha cambiado otra persona: es la que se ve al descartar.
      if (result.rowErrors && Object.values(result.rowErrors).some((e) => e.row)) startTransition(() => router.refresh());
      return result;
    }),
    null,
  );

  // Al filtrar cambian los productos: lo que ya no está a la vista ni cuenta ni se envía.
  const changes = products.flatMap(({ id }) => (edits[id] ? [{ id, ...edits[id] }] : []));
  const selected = products.filter((p) => marked.has(p.id));
  useUnsavedWarning(changes.length > 0);

  const edit = (items: { product: BulkProduct; values: Partial<BulkValues> }[]) =>
    setEdits((all) => {
      const next = { ...all };
      for (const { product, values } of items) {
        const merged = { ...next[product.id]?.values, ...values };
        // Dejar un campo como estaba deshace su cambio.
        const left = Object.entries(merged).filter(([field, value]) => value !== product.values[field as BulkField]);
        if (left.length) next[product.id] = { updatedAt: next[product.id]?.updatedAt ?? product.updatedAt, values: Object.fromEntries(left) };
        else delete next[product.id];
      }
      return next;
    });

  const applyToMarked = () => {
    edit(
      selected.map((product) => ({
        product,
        values: {
          ...(category === SUGGESTED ? product.suggestedCategory !== "otros" && { category_id: product.suggestedCategory } : category && { category_id: category }),
          ...(status && { status }),
        },
      })),
    );
    setCategory("");
    setStatus("");
  };

  // Solo rellena huecos: nunca cambia una marca ni una categoría ya puestas, ni lo que se esté escribiendo.
  const valueOf = (p: BulkProduct, field: BulkField) => edits[p.id]?.values[field] ?? p.values[field];
  const withoutBrand = products.filter((p) => p.suggestedBrand && !valueOf(p, "brand").trim());
  const withoutCategory = products.filter((p) => p.suggestedCategory !== "otros" && valueOf(p, "category_id") === "otros" && edits[p.id]?.values.category_id === undefined);
  const categoryName = Object.fromEntries(categories.map((c) => [c.value, c.label]));

  const save = () => {
    if (pending) return;
    const form = new FormData();
    form.set("changes", JSON.stringify(changes));
    startTransition(() => dispatch(form));
  };

  const allMarked = selected.length === products.length;
  return (
    <form
      aria-label="Editar varios productos"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <fieldset className="mb-4 flex flex-wrap items-center gap-2 rounded-card border border-line bg-panel px-4 py-3">
        <legend className="sr-only">Cambiar los marcados a la vez</legend>
        <label className="mr-2 flex min-h-11 items-center gap-2.5 text-label md:min-h-9">
          <input type="checkbox" checked={allMarked} onChange={() => setMarked(allMarked ? new Set() : new Set(products.map((p) => p.id)))} className="size-5 shrink-0 accent-accent md:size-4" />
          {selected.length === 0 ? "Marcar todos" : selected.length === 1 ? "1 marcado" : `${selected.length} marcados`}
        </label>
        <select aria-label="Categoría para los marcados" value={category} onChange={(e) => setCategory(e.target.value)} className={`${controlClass} h-11 border-line-field sm:w-auto md:h-10`}>
          <option value="">Categoría: no cambiar</option>
          <option value={SUGGESTED}>La que sugiere el nombre</option>
          {categories.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
        <select aria-label="Estado para los marcados" value={status} onChange={(e) => setStatus(e.target.value)} className={`${controlClass} h-11 border-line-field sm:w-auto md:h-10`}>
          <option value="">Estado: no cambiar</option>
          {statuses.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
        <button type="button" onClick={applyToMarked} disabled={selected.length === 0 || (!category && !status)} className={buttonClass({ variant: "soft" })}>
          Aplicar a los marcados
        </button>
      </fieldset>

      {(withoutBrand.length > 0 || withoutCategory.length > 0) && (
        <div className="mb-4 rounded-card bg-subtle px-4 py-3">
          <p className="mb-2 text-label text-ink-soft">Propuestas a partir del nombre. Se rellenan aquí y no se guardan hasta que pulses «Guardar».</p>
          <div className="flex flex-wrap gap-2">
            {withoutBrand.length > 0 && (
              <button type="button" onClick={() => edit(withoutBrand.map((product) => ({ product, values: { brand: product.suggestedBrand! } })))} className={buttonClass({ variant: "outline", size: "sm" })}>
                {withoutBrand.length === 1 ? `Poner la marca ${withoutBrand[0].suggestedBrand}` : `Poner ${withoutBrand.length} marcas`}
              </button>
            )}
            {withoutCategory.length > 0 && (
              <button type="button" onClick={() => edit(withoutCategory.map((product) => ({ product, values: { category_id: product.suggestedCategory } })))} className={buttonClass({ variant: "outline", size: "sm" })}>
                {withoutCategory.length === 1 ? `Pasar 1 de «Otros» a ${categoryName[withoutCategory[0].suggestedCategory]}` : `Sacar ${withoutCategory.length} de «Otros»`}
              </button>
            )}
          </div>
        </div>
      )}

      <div className="rounded-card border border-line bg-panel">
        <div aria-hidden className={`hidden border-b border-line px-4 py-2 text-caption text-muted ${columns}`}>
          <span />
          <span>Nombre</span>
          <span>Marca</span>
          <span>Categoría</span>
          <span>Estado</span>
        </div>
        <ul aria-label="Productos" className="divide-y divide-line">
          {products.map((product) => {
            const { id } = product;
            const name = product.values.name;
            const changed = edits[id]?.values ?? {};
            // Los errores son del último intento: al descartar los cambios de una fila dejan de valer.
            const errors = ((edits[id] || state?.saved?.includes(id)) && !pending && state?.rowErrors?.[id]) || {};
            const control = (field: BulkField, label: string, extra: { options?: Option[]; rows?: number; compact?: boolean } = {}) => (
              <Control name={name} label={label} value={changed[field] ?? product.values[field]} changed={changed[field] !== undefined} error={errors[field]} onChange={(value) => edit([{ product, values: { [field]: value } }])} {...extra} />
            );
            return (
              <li key={id} className={`px-4 py-3 ${edits[id] ? "bg-accent-soft/40" : ""}`}>
                <div className={`grid grid-cols-2 gap-3 ${columns} xl:items-start`}>
                  <label className="flex min-h-11 items-center gap-2.5 text-label col-span-2 xl:col-span-1 xl:min-h-10">
                    <input
                      type="checkbox"
                      checked={marked.has(id)}
                      onChange={() =>
                        setMarked((all) => {
                          const next = new Set(all);
                          if (!next.delete(id)) next.add(id);
                          return next;
                        })
                      }
                      className="size-5 shrink-0 accent-accent md:size-4"
                    />
                    <span className="min-w-0 break-words font-medium xl:sr-only">{name}</span>
                  </label>
                  <div className="min-w-0 col-span-2 xl:col-span-1">{control("name", "Nombre")}</div>
                  <div className="min-w-0 col-span-2 xl:col-span-1">{control("brand", "Marca")}</div>
                  {control("category_id", "Categoría", { options: categories })}
                  {control("status", "Estado", { options: statuses })}
                </div>
                <div className="mt-1 flex flex-wrap items-start gap-x-4 xl:pl-9">
                  <details className="min-w-0 flex-1 basis-64" open={errors.description || errors.keywords ? true : undefined}>
                    <summary className="flex min-h-11 cursor-pointer items-center text-caption font-medium text-accent-strong md:min-h-8">
                      Descripción y palabras clave<span className="sr-only"> de {name}</span>
                    </summary>
                    <div className="grid gap-3 pb-2 lg:grid-cols-2">
                      {control("description", "Descripción", { rows: 3, compact: false })}
                      {control("keywords", "Palabras clave, separadas por comas", { rows: 3, compact: false })}
                    </div>
                  </details>
                  {edits[id] && (
                    <button type="button" onClick={() => setEdits((all) => Object.fromEntries(Object.entries(all).filter(([key]) => key !== id)))} className="min-h-11 text-caption font-medium text-accent-strong hover:underline md:min-h-8">
                      Descartar cambios<span className="sr-only"> de {name}</span>
                    </button>
                  )}
                  <Link href={`/admin/productos/${id}`} className="inline-flex min-h-11 items-center text-caption font-medium text-accent-strong hover:underline md:min-h-8">
                    Abrir ficha<span className="sr-only"> de {name}</span>
                  </Link>
                </div>
                {errors.row && <p className="mt-1 text-label text-danger xl:pl-9">{errors.row}</p>}
              </li>
            );
          })}
        </ul>
      </div>

      <div className="sticky bottom-0 z-20 -mx-4 mt-4 flex flex-wrap items-center gap-3 border-t border-line bg-panel px-4 py-3 md:mx-0 md:rounded-card md:border">
        <button type="submit" disabled={pending || changes.length === 0} className={buttonClass()}>
          {pending ? "Guardando…" : changes.length > 1 ? `Guardar ${changes.length} productos` : "Guardar"}
        </button>
        {changes.length > 0 && !pending && (
          <button type="button" onClick={() => setEdits({})} className={buttonClass({ variant: "ghost" })}>
            Descartar todo
          </button>
        )}
        <FormMessage state={pending ? null : state} />
      </div>
    </form>
  );
}
