type Variant = "primary" | "soft" | "outline" | "ghost" | "soft-md-ghost";
type Size = "sm" | "md";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-white hover:bg-accent-strong active:bg-ink",
  soft: "bg-accent-soft text-accent-strong hover:bg-accent hover:text-white active:bg-accent-strong",
  outline: "border border-line bg-panel text-ink-soft hover:border-line-strong hover:text-ink active:bg-subtle",
  ghost: "text-accent-strong hover:bg-accent-soft active:bg-accent-soft",
  // Botón suave en móvil y enlace discreto desde 768 px, para listados largos.
  "soft-md-ghost": "bg-accent-soft text-accent-strong hover:bg-active active:bg-active md:bg-transparent md:hover:bg-accent-soft",
};

/** Estilo común de botones y enlaces con aspecto de botón. */
export function buttonClass({ variant = "primary", size = "md", className = "" }: { variant?: Variant; size?: Size; className?: string } = {}) {
  return `inline-flex shrink-0 items-center justify-center gap-1.5 rounded-control text-label font-semibold transition-colors duration-150 disabled:pointer-events-none disabled:border-transparent disabled:bg-subtle disabled:text-muted ${
    size === "sm" ? "h-11 px-3 md:h-9" : "h-11 px-4 md:h-10"
  } ${variants[variant]} ${className}`;
}

export const iconButtonClass =
  "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-control text-ink-soft transition-colors duration-150 hover:bg-hover hover:text-ink active:bg-line";
