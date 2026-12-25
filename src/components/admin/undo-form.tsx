"use client";

import { useRef, useState } from "react";
import { ActionForm, SubmitButton, type FormAction } from "./form";

/** Lista de cambios con casillas para deshacer varios. El botón solo sale cuando hay alguno marcado. */
export function UndoForm({ action, children }: { action: FormAction; children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [marked, setMarked] = useState(0);
  const count = (form: HTMLFormElement | null) => setMarked(form?.querySelectorAll('input[name="entry"]:checked').length ?? 0);
  return (
    <div ref={root} tabIndex={-1} aria-label="Cambios" role="group" onChange={(e) => count((e.target as HTMLInputElement).form)}>
      <ActionForm
        label="Deshacer cambios"
        className="flex flex-col gap-3"
        action={async (state, form) => {
          const result = await action(state, form);
          if (result.ok) {
            document.querySelectorAll<HTMLInputElement>('input[name="entry"]:checked').forEach((box) => (box.checked = false));
            setMarked(0);
            root.current?.focus(); // el botón pulsado desaparece
          }
          return result;
        }}
      >
        {children}
        {marked > 0 && (
          <div className="sticky bottom-0 -mx-4 border-t border-line bg-panel px-4 py-3 md:mx-0 md:rounded-card md:border">
            <SubmitButton busy="Deshaciendo…">{marked === 1 ? "Deshacer el cambio marcado" : `Deshacer los ${marked} cambios marcados`}</SubmitButton>
          </div>
        )}
      </ActionForm>
    </div>
  );
}
