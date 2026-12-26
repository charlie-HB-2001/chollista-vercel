"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { Gift } from "lucide-react";
import { buttonClass } from "@/components/button";
import { EmptyState } from "@/components/states";
import { formatLongDate } from "@/lib/format";
import { parseSlip } from "@/lib/secret-santa";

const subscribe = (listener: () => void) => {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
};

/** El papelito de una persona. El nombre no se ve hasta que pulsa, por si hay alguien mirando la pantalla. */
export function SecretSantaSlip() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash, () => null);
  const slip = useMemo(() => (hash === null ? null : parseSlip(hash)), [hash]);
  const [opened, setOpened] = useState<string | null>(null);
  if (hash === null) return <p className="py-10 text-body text-muted">Abriendo tu papelito…</p>;
  if (!slip) {
    return (
      <EmptyState
        title="Este enlace no está completo"
        text="Puede que haya llegado cortado. Pide a quien organiza el sorteo que te lo envíe otra vez."
        action={<Link href="/herramientas/amigo-invisible" className={buttonClass()}>Hacer un sorteo</Link>}
      />
    );
  }
  const { giver, receiver, budget, date } = slip;
  return (
    <div className="max-w-xl rounded-card bg-accent-soft p-6 text-center md:p-8" aria-live="polite">
      <Gift size={34} strokeWidth={1.5} className="mx-auto text-accent-strong" aria-hidden />
      {opened === hash ? (
        <>
          <p className="mt-3 text-body text-ink-soft [overflow-wrap:anywhere]">{giver}, tu amigo invisible es</p>
          <p className="mt-1 text-title font-semibold text-accent-strong [overflow-wrap:anywhere]">{receiver}</p>
          {(budget || date) && (
            <p className="mt-3 text-label text-ink-soft [overflow-wrap:anywhere]">
              {budget && <span className="block">Presupuesto: {budget}</span>}
              {date && <span className="block">Entrega: {formatLongDate(`${date}T12:00:00Z`)}</span>}
            </p>
          )}
          <p className="mt-3 text-label font-medium text-ink">Guárdate el secreto.</p>
        </>
      ) : (
        <>
          <p className="mt-3 text-heading font-semibold [overflow-wrap:anywhere]">Hola, {giver}</p>
          <p className="mt-1 text-body text-ink-soft">Comprueba que nadie mira tu pantalla.</p>
          <button type="button" onClick={() => setOpened(hash)} className={buttonClass({ className: "mt-4 px-6" })}>
            Ver a quién regalo
          </button>
        </>
      )}
    </div>
  );
}
