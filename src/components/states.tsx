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
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function EmptyState(props: StateProps) {
  return <StatePanel icon={<Search size={20} strokeWidth={1.75} aria-hidden />} {...props} />;
}

export function ErrorState(props: StateProps) {
  return <StatePanel role="alert" icon={<CircleAlert size={20} strokeWidth={1.75} aria-hidden />} {...props} />;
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
