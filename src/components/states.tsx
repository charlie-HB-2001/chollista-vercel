import Link from "next/link";
import { CircleAlert, Search } from "lucide-react";
import { buttonClass } from "./button";
import { PathSuggestions } from "./suggestions";

interface StateProps {
  title: string;
  text: string;
  action?: React.ReactNode;
  /** "h1" cuando el estado ocupa toda la página. */
  titleAs?: "p" | "h1";
}

function StatePanel({ icon, title, text, action, role, titleAs: Title = "p" }: StateProps & { icon: React.ReactNode; role?: "alert" }) {
  return (
    <div role={role} className="flex flex-col items-center px-6 py-14 text-center md:py-20">
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-field bg-subtle text-accent">{icon}</span>
      <Title className="mt-4 text-heading font-semibold">{title}</Title>
      <p className="mt-1 max-w-sm text-body text-muted">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function EmptyState(props: StateProps) {
  return <StatePanel icon={<Search size={21} strokeWidth={1.75} aria-hidden />} {...props} />;
}

export function ErrorState(props: StateProps) {
  return <StatePanel role="alert" icon={<CircleAlert size={21} strokeWidth={1.75} aria-hidden />} {...props} />;
}

/** Esqueleto de una página de listado mientras llega el contenido. */
export function LoadingState({ cards = 8 }: { cards?: number }) {
  return (
    <div role="status" className="animate-pulse">
      <span className="sr-only">Cargando…</span>
      <div className="mb-5 flex items-center gap-3.5">
        <div className="h-11 w-11 rounded-control bg-hover" />
        <div className="h-7 w-44 rounded-control bg-hover" />
      </div>
      <div className="mb-6 h-24 border-b border-line" />
      <div className="product-grid">
        {Array.from({ length: cards }, (_, i) => (
          <div key={i} className="flex h-56 flex-col rounded-card border border-line bg-panel p-4">
            <div className="h-12 w-12 rounded-control bg-subtle" />
            <div className="mt-4 h-4 w-3/4 rounded bg-subtle" />
            <div className="mt-2.5 h-3 w-full rounded bg-subtle" />
            <div className="mt-auto h-9 rounded-control bg-subtle" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Página inexistente de la web pública. */
export function NotFoundState({ title = "Esta página no existe", text = "Puede que el enlace haya cambiado. Prueba desde Favoritos o Chollos." }: { title?: string; text?: string }) {
  return (
    <div className="py-10">
      <EmptyState
        titleAs="h1"
        title={title}
        text={text}
        action={
          <div className="flex gap-2">
            <Link href="/favoritos" className={buttonClass()}>Favoritos</Link>
            <Link href="/chollos" className={buttonClass({ variant: "soft" })}>Chollos</Link>
          </div>
        }
      />
      <PathSuggestions />
    </div>
  );
}
