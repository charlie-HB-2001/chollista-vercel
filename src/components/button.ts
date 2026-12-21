type Variant = "primary" | "soft" | "outline" | "ghost";
type Size = "sm" | "md";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-white hover:bg-accent-strong active:bg-ink",
  soft: "bg-accent-soft text-accent-strong hover:bg-accent hover:text-white active:bg-accent-strong",
  outline: "border border-line bg-panel text-ink-soft hover:border-line-strong hover:text-ink active:bg-subtle",
  ghost: "text-accent-strong hover:bg-accent-soft active:bg-accent-soft",
};

/** Estilo común de botones y enlaces con aspecto de botón. */
export function buttonClass({ variant = "primary", size = "md", className = "" }: { variant?: Variant; size?: Size; className?: string } = {}) {
  return `inline-flex shrink-0 items-center justify-center gap-1.5 rounded-control text-label font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 ${
    size === "sm" ? "h-9 px-3" : "h-10 px-4"
  } ${variants[variant]} ${className}`;
}

export const iconButtonClass =
  "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-control text-ink-soft transition-colors duration-150 hover:bg-hover hover:text-ink active:bg-line";
