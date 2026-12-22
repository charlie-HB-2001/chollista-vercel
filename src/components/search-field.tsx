import { Search, X } from "lucide-react";

type SearchFieldProps = Omit<React.ComponentProps<"input">, "type" | "value" | "onChange" | "className"> & {
  value: string;
  onValue: (v: string) => void;
  /** Se muestra delante del texto, p. ej. dónde se está buscando. */
  leading?: React.ReactNode;
  /** Se muestra al final cuando el campo está vacío. */
  hint?: React.ReactNode;
  /** Con un desplegable debajo, las esquinas inferiores quedan rectas. */
  attached?: boolean;
};

/** Campo de búsqueda de toda la web. El foco se marca en todo el recuadro. */
export function SearchField({ value, onValue, leading, hint, attached = false, ...input }: SearchFieldProps) {
  return (
    <div
      className={`group flex h-11 w-full items-center gap-2 border border-line-field bg-panel pl-3 pr-1 transition-colors hover:border-ink-soft has-[input:focus-visible]:border-accent has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-accent md:h-12 md:pl-3.5 md:pr-1.5 ${
        attached ? "rounded-t-field" : "rounded-field"
      }`}
    >
      <Search size={19} strokeWidth={1.75} className="shrink-0 text-muted group-focus-within:text-accent" aria-hidden />
      {leading}
      <input
        type="search"
        value={value}
        onChange={(e) => onValue(e.target.value)}
        autoComplete="off"
        enterKeyHint="search"
        className="h-full min-w-0 flex-1 text-ellipsis bg-transparent text-base text-ink outline-none placeholder:text-muted"
        {...input}
      />
      {value ? (
        <button
          type="button"
          aria-label="Borrar búsqueda"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onValue("")}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-control text-muted transition-colors hover:bg-subtle hover:text-ink"
        >
          <X size={18} strokeWidth={1.75} aria-hidden />
        </button>
      ) : (
        hint
      )}
    </div>
  );
}

/** Tecla «/», visible solo donde suele haber teclado. */
export const shortcutHint = <kbd className="mr-1.5 hidden rounded-md border border-line bg-canvas px-1.5 py-0.5 font-sans text-caption text-muted lg:inline-block">/</kbd>;
