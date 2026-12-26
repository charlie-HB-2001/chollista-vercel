"use client";

import { useId, useMemo, useState, useSyncExternalStore } from "react";
import { Check, Copy, MessageCircle, Shuffle, X } from "lucide-react";
import { buttonClass, iconButtonClass } from "@/components/button";
import { draw, DRAW_KEY, MAX_PEOPLE, MIN_PEOPLE, parseDraw, parseNames, repeatedName, slipPath, type Couple, type SavedDraw, type Slip } from "@/lib/secret-santa";
import { inputClass, labelClass } from "./fields";

// El sorteo se queda en esta pestaña: al volver de WhatsApp, el móvil puede haber recargado la página.
let memory: string | null = null;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
function read(): string | null {
  try {
    return sessionStorage.getItem(DRAW_KEY) ?? memory;
  } catch {
    return memory;
  }
}
function save(value: SavedDraw | null) {
  memory = value && JSON.stringify(value);
  try {
    if (memory) sessionStorage.setItem(DRAW_KEY, memory);
    else sessionStorage.removeItem(DRAW_KEY);
  } catch {
    // Sin permiso para guardar: el sorteo dura lo que la página.
  }
  listeners.forEach((l) => l());
}

export function SecretSantaTool() {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  const saved = useMemo(() => parseDraw(raw), [raw]);
  return saved ? <Links draw={saved} /> : <Form />;
}

function Form() {
  const id = useId();
  const [text, setText] = useState("");
  const [couples, setCouples] = useState<Couple[]>([]);
  const [one, setOne] = useState("");
  const [other, setOther] = useState("");
  const [budget, setBudget] = useState("");
  const [date, setDate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const names = parseNames(text);
  // Si se borra un nombre, su pareja deja de contar.
  const valid = couples.filter((c) => c.every((n) => names.includes(n)));
  const pair: Couple | null = names.includes(one) && names.includes(other) && one !== other && !valid.some((c) => c.includes(one) && c.includes(other)) ? [one, other] : null;

  const start = () => {
    const repeated = repeatedName(names);
    if (names.length < MIN_PEOPLE) return setError(`Hacen falta al menos ${MIN_PEOPLE} nombres.`);
    if (names.length > MAX_PEOPLE) return setError(`Caben como mucho ${MAX_PEOPLE} personas. Haced dos grupos.`);
    if (repeated) return setError(`«${repeated}» está dos veces. Añade un apellido o una inicial para distinguirlos.`);
    const pairs = draw(names, valid);
    if (!pairs) return setError("Con esas parejas no hay reparto posible. Quita alguna o añade a más gente.");
    save({ slips: pairs.map(([giver, receiver]) => ({ giver, receiver, budget: budget.trim(), date })), sent: [] });
    // El formulario es más alto que el resultado: en el móvil, el aviso quedaría fuera de la pantalla.
    requestAnimationFrame(() => document.getElementById("sorteo-hecho")?.scrollIntoView({ block: "center" }));
  };

  const select = (label: string, value: string, set: (v: string) => void, except: string) => (
    <select aria-label={label} value={names.includes(value) ? value : ""} onChange={(e) => set(e.target.value)} className={`${inputClass} min-w-0 border-line-field`}>
      <option value="">Elige un nombre</option>
      {[...new Set(names)].filter((n) => n !== except).map((n) => (
        <option key={n}>{n}</option>
      ))}
    </select>
  );

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        start();
      }}
    >
      <div>
        <label htmlFor={`${id}-names`} className={labelClass}>
          Quién participa <span className="font-normal text-muted">(un nombre por línea)</span>
        </label>
        <textarea
          id={`${id}-names`}
          rows={6}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setError(null);
          }}
          placeholder={"Ana\nLuis\nMarta\nPablo"}
          autoComplete="off"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={`${id}-count${error ? ` ${id}-error` : ""}`}
          className={`w-full rounded-control border bg-panel px-3 py-2.5 text-base text-ink placeholder:text-muted ${error ? "border-danger" : "border-line-field"}`}
        />
        <p id={`${id}-count`} className="tabular mt-1 text-caption text-muted">
          {names.length === 1 ? "1 persona" : `${names.length} personas`}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-budget`} className={labelClass}>
            Presupuesto <span className="font-normal text-muted">(si quieres)</span>
          </label>
          <input id={`${id}-budget`} type="text" maxLength={60} autoComplete="off" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="Entre 10 y 20 €" className={`${inputClass} border-line-field`} />
        </div>
        <div>
          <label htmlFor={`${id}-date`} className={labelClass}>
            Día de la entrega <span className="font-normal text-muted">(si quieres)</span>
          </label>
          <input id={`${id}-date`} type="date" value={date} onChange={(e) => setDate(e.target.value)} className={`${inputClass} border-line-field`} />
        </div>
      </div>

      {names.length >= MIN_PEOPLE && (
        <fieldset className="min-w-0">
          <legend className="text-label font-medium">
            Que no se regalen entre sí <span className="font-normal text-muted">(parejas, hermanos…)</span>
          </legend>
          <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
            {select("Una persona", one, setOne, other)}
            {select("La otra persona", other, setOther, one)}
            <button
              type="button"
              disabled={!pair}
              onClick={() => {
                if (!pair) return;
                setCouples([...valid, pair]);
                setOne("");
                setOther("");
                setError(null);
              }}
              className={buttonClass({ variant: "outline", className: "max-sm:col-span-2 sm:!h-11" })}
            >
              Añadir
            </button>
          </div>
          {valid.length > 0 && (
            <ul className="mt-2.5 flex flex-wrap gap-2">
              {valid.map((c) => (
                <li key={c.join("\n")} className="inline-flex min-w-0 max-w-full items-center rounded-control bg-subtle pl-3 text-label">
                  <span className="truncate">{c.join(" y ")}</span>
                  <button type="button" onClick={() => setCouples(valid.filter((v) => v !== c))} aria-label={`Quitar a ${c.join(" y ")}`} className={iconButtonClass}>
                    <X size={16} strokeWidth={1.75} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </fieldset>
      )}

      <div role="alert" id={`${id}-error`} className="text-label font-medium text-danger empty:hidden">
        {error}
      </div>
      <button type="submit" className={buttonClass({ className: "w-full sm:w-auto sm:px-8" })}>
        <Shuffle size={17} strokeWidth={1.75} aria-hidden />
        Sortear
      </button>
    </form>
  );
}

const message = (slip: Slip, url: string) => `${slip.giver}, ya está hecho el sorteo del amigo invisible. Abre tu enlace para ver a quién le regalas, y no se lo enseñes a nadie:\n${url}`;

function Links({ draw: { slips, sent } }: { draw: SavedDraw }) {
  const [copied, setCopied] = useState<{ giver: string; ok: boolean } | null>(null);
  const [asking, setAsking] = useState(false);
  const urlOf = (slip: Slip) => new URL(slipPath(slip), window.location.origin).toString();
  const mark = (giver: string) => save({ slips, sent: [...new Set([...sent, giver])] });

  const copy = async (slip: Slip) => {
    try {
      await navigator.clipboard.writeText(message(slip, urlOf(slip)));
      setCopied({ giver: slip.giver, ok: true });
      mark(slip.giver);
    } catch {
      setCopied({ giver: slip.giver, ok: false });
    }
  };

  return (
    <div className="space-y-4">
      <div id="sorteo-hecho" className="rounded-card bg-accent-soft p-4 md:p-5" role="status">
        <p className="text-heading font-semibold">Sorteo hecho</p>
        <p className="mt-1 text-body text-ink-soft">Envía a cada persona su enlace en privado. No abras los de los demás: verías su resultado.</p>
        <p className="tabular mt-2 text-label font-semibold text-accent-strong">
          {sent.length} de {slips.length} {sent.length === 1 ? "enviado" : "enviados"}
        </p>
      </div>
      <ul className="divide-y divide-line">
        {slips.map((slip) => {
          const done = sent.includes(slip.giver);
          const mine = copied?.giver === slip.giver ? copied : null;
          return (
            <li key={slip.giver} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
              <span className="flex min-w-32 flex-1 items-center gap-2 text-body font-semibold">
                <span className="[overflow-wrap:anywhere]">{slip.giver}</span>
                {done && <Check size={17} strokeWidth={2} className="shrink-0 text-positive" aria-label="Enviado" role="img" />}
              </span>
              <span className="flex gap-2">
                <a href={`https://wa.me/?text=${encodeURIComponent(message(slip, urlOf(slip)))}`} target="_blank" rel="noopener noreferrer" onClick={() => mark(slip.giver)} aria-label={`Enviar a ${slip.giver} por WhatsApp`} className={buttonClass({ variant: "soft" })}>
                  <MessageCircle size={16} strokeWidth={1.75} aria-hidden />
                  WhatsApp
                </a>
                <button type="button" onClick={() => copy(slip)} aria-label={mine ? undefined : `Copiar el mensaje para ${slip.giver}`} className={buttonClass({ variant: "outline" })}>
                  <Copy size={16} strokeWidth={1.75} aria-hidden />
                  <span aria-live="polite">{mine ? (mine.ok ? "Copiado" : "No se ha podido") : "Copiar"}</span>
                </button>
              </span>
            </li>
          );
        })}
      </ul>
      {asking ? (
        <div className="rounded-field border border-line p-4">
          <p className="text-label text-ink">Se borrará este sorteo y los enlaces que hayas enviado dejarán de servir para el nuevo. ¿Seguro?</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => save(null)} className={buttonClass()}>Sí, empezar otro</button>
            <button type="button" onClick={() => setAsking(false)} className={buttonClass({ variant: "outline" })}>No, seguir con este</button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setAsking(true)} className={buttonClass({ variant: "ghost", className: "-ml-4" })}>
          Hacer otro sorteo
        </button>
      )}
    </div>
  );
}
