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
  /** Hundido en una base con relieve, como el de la portada. */
  inset?: boolean;
};

/** Campo de búsqueda de toda la web. El foco se marca en todo el recuadro. */
export function SearchField({ value, onValue, leading, hint, attached = false, inset = false, ...input }: SearchFieldProps) {
  return (
    <div
      className={`group flex h-12 w-full items-center gap-2 border pl-4 pr-1 transition-colors has-[input:focus-visible]:border-accent has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-accent md:pr-2 ${
        inset && !attached ? "neu-hundido border-transparent" : "border-line-field bg-panel hover:border-ink-soft"
      } ${attached ? "rounded-t-field" : "rounded-field"
      }`}
    >
      <Search size={20} strokeWidth={1.75} className="shrink-0 text-muted group-focus-within:text-accent" aria-hidden />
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
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-control text-muted transition-colors hover:bg-subtle hover:text-ink"
        >
          <X size={20} strokeWidth={1.75} aria-hidden />
        </button>
      ) : (
        hint
      )}
    </div>
  );
}

/** Tecla «/», visible solo donde suele haber teclado. */
export const shortcutHint = <kbd className="mr-2 hidden rounded-md border border-line bg-canvas px-2 py-1 font-sans text-caption text-muted lg:inline-block">/</kbd>;
