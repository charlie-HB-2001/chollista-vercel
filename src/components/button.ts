type Variant = "primary" | "soft" | "outline" | "ghost";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-white hover:bg-accent-strong active:bg-ink",
  soft: "bg-accent-soft text-accent-strong hover:bg-accent hover:text-white active:bg-accent-strong",
  outline: "border border-line bg-panel text-ink-soft hover:border-line-strong hover:text-ink active:bg-subtle",
  ghost: "text-accent-strong hover:bg-accent-soft active:bg-accent-soft",
};

/** Altos de la cuadrícula de 8. `lg` es para la acción principal de una página: solo una. `sm`, solo en el panel. */
const sizes: Record<Size, string> = {
  sm: "h-11 px-3 text-label md:h-9",
  md: "h-12 px-4 text-label md:h-10",
  lg: "h-14 px-6 text-body md:text-lead",
};

/** Estilo común de botones y enlaces con aspecto de botón. */
export function buttonClass({ variant = "primary", size = "md", className = "" }: { variant?: Variant; size?: Size; className?: string } = {}) {
  return `inline-flex shrink-0 items-center justify-center gap-2 rounded-control font-semibold transition-colors duration-150 disabled:pointer-events-none disabled:border-transparent disabled:bg-subtle disabled:text-muted ${
    sizes[size]
  } ${variants[variant]} ${className}`;
}

export const iconButtonClass =
  "inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-control text-ink-soft transition-colors duration-150 hover:bg-hover hover:text-ink active:bg-line md:h-10 md:w-10";
