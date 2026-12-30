import { ChevronDown } from "lucide-react";

/** Apartado cerrado que se abre al pulsarlo. Su texto va igual en la página: Google lo lee y el navegador lo encuentra. */
export function Disclosure({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="group rounded-card border border-line">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-card px-4 py-4 transition-colors duration-150 hover:bg-subtle [&::-webkit-details-marker]:hidden">
        <h2 className="text-body font-semibold">{title}</h2>
        <ChevronDown size={20} strokeWidth={1.75} className="shrink-0 text-accent-strong transition-transform duration-150 group-open:rotate-180" aria-hidden />
      </summary>
      <div className="px-4 pb-4">{children}</div>
    </details>
  );
}
