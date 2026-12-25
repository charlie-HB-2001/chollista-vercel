"use client";

import { unstable_isUnrecognizedActionError, unstable_rethrow } from "next/navigation";
import { createContext, startTransition, useActionState, useContext, useId, useState } from "react";
import type { ActionState } from "@/lib/admin/forms";
import { buttonClass } from "../button";

export type FormAction = (state: ActionState | null, form: FormData) => Promise<ActionState>;

const FormContext = createContext<{ errors: Record<string, string>; pending: boolean }>({ errors: {}, pending: false });

export function FormMessage({ state }: { state: ActionState | null }) {
  // El contenedor existe siempre para que los lectores de pantalla anuncien el mensaje.
  return (
    <div role="status" className="empty:hidden">
      {state?.message && <p className={`rounded-control px-3 py-2 text-label ${state.ok ? "bg-positive-soft text-positive" : "bg-danger-soft text-danger"}`}>{state.message}</p>}
    </div>
  );
}

/**
 * Si se corta la conexión, la acción lanza un error y Next.js cambiaría la página por la de
 * error, con lo escrito perdido. Aquí se convierte en un aviso dentro del formulario.
 */
export function keepOnFailure<S extends ActionState>(action: (state: S | null, form: FormData) => Promise<S>): (state: S | null, form: FormData) => Promise<S> {
  return async (state, form) => {
    try {
      return await action(state, form);
    } catch (e) {
      unstable_rethrow(e); // las redirecciones también llegan como errores
      console.error(e);
      return {
        ok: false,
        message: unstable_isUnrecognizedActionError(e)
          ? "La web se ha actualizado mientras tenías esta página abierta. Copia lo que has escrito y recárgala."
          : "No ha llegado la respuesta. Lo que has escrito sigue aquí: comprueba la conexión y, antes de repetirlo, mira si se había guardado.",
      } as S;
    }
  };
}

/** Formulario del panel. Conserva lo escrito si el servidor lo rechaza y no se puede enviar dos veces. */
export function ActionForm({ action, hidden = {}, children, className = "flex flex-col gap-4", label }: { action: FormAction; hidden?: Record<string, string | number>; children: React.ReactNode; className?: string; label?: string }) {
  const [state, dispatch, pending] = useActionState(keepOnFailure(action), null);
  return (
    <form
      aria-label={label}
      noValidate
      action={dispatch}
      onSubmit={(e) => {
        // Sin esto React vacía los campos al terminar la acción, también cuando ha fallado.
        e.preventDefault();
        if (pending) return;
        const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
        startTransition(() => dispatch(data));
      }}
      className={className}
    >
      {Object.entries(hidden).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <FormContext value={{ errors: state?.errors ?? {}, pending }}>{children}</FormContext>
      <FormMessage state={state} />
    </form>
  );
}

const control = "w-full rounded-control border bg-panel px-3 text-base text-ink placeholder:text-muted md:text-label";
const border = (error?: string) => (error ? "border-danger" : "border-line-field");

interface FieldProps {
  name: string;
  label: string;
  hint?: string;
  className?: string;
}

function useField(name: string, hint?: string) {
  const id = useId();
  const error = useContext(FormContext).errors[name];
  return { error, attributes: { id, name, "aria-invalid": error ? true : undefined, "aria-describedby": hint || error ? `${id}-ayuda` : undefined } };
}

function Frame({ id, label, hint, error, className = "", children }: { id: string; label: string; hint?: string; error?: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-label font-medium">
        {label}
      </label>
      {children}
      {(error || hint) && (
        <p id={`${id}-ayuda`} className={`mt-1 text-caption ${error ? "text-danger" : "text-muted"}`}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
}

export function TextField({ name, label, hint, className, ...input }: FieldProps & Omit<React.InputHTMLAttributes<HTMLInputElement>, "id" | "name" | "className">) {
  const { error, attributes } = useField(name, hint);
  return (
    <Frame id={attributes.id} label={label} hint={hint} error={error} className={className}>
      <input type="text" {...input} {...attributes} className={`h-11 md:h-10 ${control} ${border(error)}`} />
    </Frame>
  );
}

export function TextArea({ name, label, hint, className, rows = 3, defaultValue }: FieldProps & { rows?: number; defaultValue?: string }) {
  const { error, attributes } = useField(name, hint);
  return (
    <Frame id={attributes.id} label={label} hint={hint} error={error} className={className}>
      <textarea rows={rows} defaultValue={defaultValue} {...attributes} className={`block py-2 ${control} ${border(error)}`} />
    </Frame>
  );
}

export interface Option {
  value: string;
  label: string;
}

/** Con `suggested`, esas opciones salen arriba, en un grupo con ese título. */
export function SelectField({ name, label, hint, className, options, suggested, defaultValue, placeholder }: FieldProps & { options: Option[]; suggested?: { label: string; options: Option[] }; defaultValue?: string; placeholder?: string }) {
  const { error, attributes } = useField(name, hint);
  const items = (list: Option[]) =>
    list.map((o) => (
      <option key={o.value} value={o.value}>
        {o.label}
      </option>
    ));
  return (
    <Frame id={attributes.id} label={label} hint={hint} error={error} className={className}>
      <select defaultValue={defaultValue ?? (placeholder === undefined ? undefined : "")} {...attributes} className={`h-11 md:h-10 ${control} ${border(error)}`}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {suggested && suggested.options.length > 0 ? (
          <>
            <optgroup label={suggested.label}>{items(suggested.options)}</optgroup>
            <optgroup label="Todos">{items(options.filter((o) => !suggested.options.some((s) => s.value === o.value)))}</optgroup>
          </>
        ) : (
          items(options)
        )}
      </select>
    </Frame>
  );
}

export function CheckField({ name, label, hint, defaultChecked }: FieldProps & { defaultChecked?: boolean }) {
  const { error, attributes } = useField(name, hint);
  return (
    <div>
      <label className="flex min-h-11 items-center gap-2.5 text-label md:min-h-9">
        <input type="checkbox" defaultChecked={defaultChecked} {...attributes} className="size-5 shrink-0 accent-accent md:size-4" />
        {label}
      </label>
      {(error || hint) && (
        <p id={`${attributes.id}-ayuda`} className={`text-caption ${error ? "text-danger" : "text-muted"}`}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
}

type Variant = Parameters<typeof buttonClass>[0];

/** Botón de envío. Con `intent` indica al servidor cuál de las opciones se ha elegido. */
export function SubmitButton({ children, intent, busy = "Guardando…", ...style }: { children: React.ReactNode; intent?: string; /** Lo que pone mientras se espera. */ busy?: string } & NonNullable<Variant>) {
  const { pending } = useContext(FormContext);
  return (
    <button type="submit" disabled={pending} {...(intent ? { name: "intent", value: intent } : {})} className={buttonClass({ ...style, className: style.className ?? "self-start" })}>
      {pending ? busy : children}
    </button>
  );
}

/** Acción de un solo botón. Con `confirm`, pide una segunda pulsación antes de hacerla. */
export function ActionButton({ action, fields, children, confirm, describe, ...style }: { action: FormAction; fields: Record<string, string | number>; children: React.ReactNode; confirm?: string; /** Nombre del elemento, para lectores de pantalla. */ describe?: string } & Variant) {
  const [asking, setAsking] = useState(false);
  const label = (
    <>
      {children}
      {describe && <span className="sr-only"> {describe}</span>}
    </>
  );
  return (
    <ActionForm action={action} hidden={fields} className="flex flex-col gap-2">
      {confirm && !asking ? (
        <button type="button" onClick={() => setAsking(true)} className={buttonClass({ size: "sm", variant: "outline", ...style })}>
          {label}
        </button>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          {confirm && <p className="text-label text-ink-soft">{confirm}</p>}
          <SubmitButton size="sm" variant={confirm ? "primary" : "outline"} {...(confirm ? {} : style)}>
            {confirm ? "Sí, continuar" : label}
          </SubmitButton>
          {confirm && (
            <button type="button" onClick={() => setAsking(false)} className={buttonClass({ size: "sm", variant: "ghost" })}>
              Cancelar
            </button>
          )}
        </div>
      )}
    </ActionForm>
  );
}
