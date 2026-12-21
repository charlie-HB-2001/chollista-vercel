"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { ArrowUpRight, Check, Copy, Download } from "lucide-react";
import { formatDateTime, formatPrice } from "@/lib/format";
import type { DealPricing, LinkStatus } from "@/lib/types";
import { parsePrice, type VerificationFile } from "@/lib/verification";

export interface VerifyProduct { id: string; name: string; asin: string; url: string; linkStatus: LinkStatus }
export interface VerifyDeal { id: string; name: string; asin: string; url: string; pricing: DealPricing; expired: boolean }

interface DealDraft { ended: boolean; price: string; previous: string; checkedAt: string }
interface Draft {
  links: Record<string, { result: "ok" | "wrong"; checkedAt: string }>;
  deals: Record<string, DealDraft>;
}

// El borrador se guarda solo en este navegador, para poder seguir más tarde.
const KEY = "chollista-verificacion";
const EMPTY = '{"links":{},"deals":{}}';
const listeners = new Set<() => void>();
let memory: string | null = null;

function readRaw(): string {
  if (memory !== null) return memory;
  try {
    memory = localStorage.getItem(KEY) ?? EMPTY;
  } catch {
    memory = EMPTY;
  }
  return memory;
}
function write(d: Draft) {
  memory = JSON.stringify(d);
  try {
    localStorage.setItem(KEY, memory);
  } catch {
    // Sin almacenamiento: el borrador dura mientras la página siga abierta.
  }
  listeners.forEach((l) => l());
}
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};
function parseDraft(raw: string): Draft {
  try {
    const d = JSON.parse(raw) as Partial<Draft>;
    return { links: d.links ?? {}, deals: d.deals ?? {} };
  } catch {
    return { links: {}, deals: {} };
  }
}

function dealProblem(d: DealDraft): string | null {
  if (d.ended) return null;
  if (!d.price.trim()) return d.previous.trim() ? "Falta el precio actual." : null;
  const price = parsePrice(d.price);
  if (price === null) return "Escribe el precio así: 24,95";
  if (!d.previous.trim()) return null;
  const previous = parsePrice(d.previous);
  if (previous === null) return "Escribe el precio anterior así: 39,99";
  return previous > price ? null : "El precio anterior debe ser mayor que el actual.";
}
const dealReady = (d: DealDraft) => dealProblem(d) === null && (d.ended || d.price.trim() !== "");

const inputClass = "h-10 w-full rounded-lg border border-[#7f8a9d] bg-panel px-3 text-[0.95rem] text-ink disabled:bg-subtle disabled:text-ink-soft";
const choice = (on: boolean) =>
  `inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[0.86rem] font-medium transition-colors ${on ? "border-accent bg-accent-soft text-accent-strong" : "border-line-strong bg-panel text-ink-soft hover:bg-accent-softer"}`;

function OpenLink({ url, name }: { url: string; name: string }) {
  return (
    <a href={url} target="_blank" rel="nofollow noopener noreferrer" className="inline-flex h-9 items-center gap-1 rounded-full bg-accent-soft px-3.5 text-[0.86rem] font-medium text-accent-strong hover:bg-accent hover:text-white" aria-label={`Abrir en Amazon: ${name}`}>
      Abrir en Amazon
      <ArrowUpRight size={15} strokeWidth={1.75} aria-hidden />
    </a>
  );
}

const linkLabel: Record<LinkStatus, string> = { verified: "Verificado", resolved: "Por verificar", pending_review: "En revisión" };

export function VerificationPanel({ deals, products }: { deals: VerifyDeal[]; products: VerifyProduct[] }) {
  const raw = useSyncExternalStore(subscribe, readRaw, () => EMPTY);
  const draft = useMemo(() => parseDraft(raw), [raw]);
  const [message, setMessage] = useState("");

  const setDeal = (id: string, patch: Partial<DealDraft>) => {
    const prev = draft.deals[id] ?? { ended: false, price: "", previous: "", checkedAt: "" };
    write({ ...draft, deals: { ...draft.deals, [id]: { ...prev, ...patch, checkedAt: new Date().toISOString() } } });
  };
  const setLink = (id: string, result: "ok" | "wrong") => {
    const links = { ...draft.links };
    if (links[id]?.result === result) delete links[id];
    else links[id] = { result, checkedAt: new Date().toISOString() };
    write({ ...draft, links });
  };

  const { output, count, problems } = useMemo(() => {
    const out: VerificationFile = { version: 1, links: {}, prices: {} };
    let bad = 0;
    for (const p of products) {
      const l = draft.links[p.id];
      if (l) out.links[p.id] = { asin: p.asin, ...l };
    }
    for (const d of deals) {
      const v = draft.deals[d.id];
      if (!v) continue;
      if (dealProblem(v)) bad++;
      else if (dealReady(v))
        out.prices[d.id] = {
          asin: d.asin,
          active: !v.ended,
          price: v.ended ? null : parsePrice(v.price),
          previousPrice: v.ended ? null : parsePrice(v.previous),
          checkedAt: v.checkedAt,
        };
    }
    return { output: JSON.stringify(out, null, 2), count: Object.keys(out.links).length + Object.keys(out.prices).length, problems: bad };
  }, [draft, deals, products]);

  const blocked = count === 0 || problems > 0;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(output);
      setMessage("Resultado copiado.");
    } catch {
      setMessage("No se ha podido copiar. Usa «Descargar».");
    }
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([output], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "verificacion.json";
    a.click();
    URL.revokeObjectURL(url);
    setMessage("Archivo descargado.");
  };

  return (
    <div className="max-w-4xl space-y-10">
      <section>
        <h2 className="mb-4 text-[1.08rem] font-semibold">Precios de los chollos</h2>
        <ul className="space-y-3">
          {deals.map((d) => {
            const v = draft.deals[d.id] ?? { ended: false, price: "", previous: "", checkedAt: "" };
            const problem = dealProblem(v);
            return (
              <li key={d.id} className="rounded-2xl border border-line bg-panel p-4 shadow-xs">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold">{d.name}</h3>
                    <p className="mt-0.5 text-[0.85rem] text-ink-soft">
                      {d.expired
                        ? "Marcado como terminado: no se publica."
                        : `Ahora en la web: ${d.pricing.price === null ? "sin precio" : formatPrice(d.pricing.price)} · ${d.pricing.verifiedAt ? `comprobado el ${formatDateTime(d.pricing.verifiedAt)}` : "sin verificar"}`}
                    </p>
                  </div>
                  <OpenLink url={d.url} name={d.name} />
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <label className="text-[0.85rem] font-medium text-ink-soft">
                    Precio actual en Amazon
                    <input className={`mt-1 ${inputClass}`} inputMode="decimal" autoComplete="off" value={v.price} disabled={v.ended} onChange={(e) => setDeal(d.id, { price: e.target.value })} aria-describedby={problem ? `${d.id}-error` : undefined} />
                  </label>
                  <label className="text-[0.85rem] font-medium text-ink-soft">
                    Precio anterior, si Amazon lo muestra
                    <input className={`mt-1 ${inputClass}`} inputMode="decimal" autoComplete="off" value={v.previous} disabled={v.ended} onChange={(e) => setDeal(d.id, { previous: e.target.value })} aria-describedby={problem ? `${d.id}-error` : undefined} />
                  </label>
                </div>
                {problem && <p id={`${d.id}-error`} role="alert" className="mt-2 text-[0.85rem] font-medium text-[#a12a1d]">{problem}</p>}
                <label className="mt-3 inline-flex items-center gap-2 text-[0.88rem] text-ink-soft">
                  <input type="checkbox" className="h-4 w-4 accent-[#2f6fb8]" checked={v.ended} onChange={(e) => setDeal(d.id, { ended: e.target.checked })} />
                  La oferta ha terminado
                </label>
              </li>
            );
          })}
        </ul>
      </section>

      <section>
        <h2 className="text-[1.08rem] font-semibold">Enlaces de producto</h2>
        <p className="mb-4 mt-1 text-[0.9rem] text-ink-soft">Marca si la ficha que se abre corresponde al producto indicado.</p>
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-panel shadow-xs">
          {products.map((p) => {
            const r = draft.links[p.id]?.result;
            return (
              <li key={p.id} className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
                <div className="min-w-0">
                  <h3 className="text-[0.95rem] font-medium">{p.name}</h3>
                  <p className="text-[0.8rem] text-ink-soft">{p.asin} · {linkLabel[p.linkStatus]}</p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2" role="group" aria-label={p.name}>
                  <OpenLink url={p.url} name={p.name} />
                  <button type="button" aria-pressed={r === "ok"} onClick={() => setLink(p.id, "ok")} className={choice(r === "ok")}>
                    {r === "ok" && <Check size={14} aria-hidden />} Es correcto
                  </button>
                  <button type="button" aria-pressed={r === "wrong"} onClick={() => setLink(p.id, "wrong")} className={choice(r === "wrong")}>
                    {r === "wrong" && <Check size={14} aria-hidden />} No coincide
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="rounded-2xl border border-line bg-panel p-5 shadow-xs">
        <h2 className="text-[1.08rem] font-semibold">Enviar el resultado</h2>
        <p className="mt-1 text-[0.9rem] text-ink-soft">
          {count === 1 ? "1 comprobación lista." : `${count} comprobaciones listas.`}
          {problems > 0 && " Corrige antes los precios señalados."} Copia el resultado y pégaselo a quien publica la web.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button type="button" disabled={blocked} onClick={copy} className="inline-flex h-10 items-center gap-2 rounded-full bg-accent px-5 text-sm font-medium text-white hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-50">
            <Copy size={15} aria-hidden /> Copiar resultado
          </button>
          <button type="button" disabled={blocked} onClick={download} className="inline-flex h-10 items-center gap-2 rounded-full bg-accent-soft px-5 text-sm font-medium text-accent-strong disabled:cursor-not-allowed disabled:opacity-50">
            <Download size={15} aria-hidden /> Descargar
          </button>
          <p role="status" className="text-sm text-ink-soft">{message}</p>
        </div>
      </section>
    </div>
  );
}
