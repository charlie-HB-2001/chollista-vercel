/** El dato que responde a la pregunta principal de la pantalla. Es lo más grande que hay en ella, y solo hay uno. */
export function BigFigure({ children }: { children: React.ReactNode }) {
  return <span className="tabular block text-figure font-semibold">{children}</span>;
}

/** Barra de avance. El dato va también escrito debajo, así que para los lectores de pantalla es un adorno. */
export function ProgressBar({ value, start, end }: { /** De 0 a 1. */ value: number; start: React.ReactNode; end: React.ReactNode }) {
  return (
    <div className="mt-4 max-w-md">
      <div className="h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
        <div className="h-full rounded-full bg-ink" style={{ width: `${Math.min(1, Math.max(0, value)) * 100}%` }} />
      </div>
      <p className="tabular mt-1.5 flex justify-between gap-4 text-caption text-muted">
        <span>{start}</span>
        <span className="text-right">{end}</span>
      </p>
    </div>
  );
}
