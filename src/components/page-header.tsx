import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { formatInt } from "@/lib/format";
import { buttonClass } from "./button";
import { BigFigure } from "./main-figure";

/** Título de página. Con `figure`, el dato principal va delante y es lo más grande de la pantalla. */
export function PageHeader({ title, figure, description, icon }: { title: string; figure?: number; description?: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div className="mb-5 flex items-start gap-3.5">
      {icon && <span className="mt-1.5 shrink-0 text-ink-soft">{icon}</span>}
      <div>
        <h1 className="text-title font-semibold">
          {figure !== undefined && <><BigFigure>{formatInt(figure)}</BigFigure> </>}
          {title}
        </h1>
        {description && <p className="mt-1 max-w-2xl text-body text-muted">{description}</p>}
      </div>
    </div>
  );
}

export function SectionTitle({ title, count, href, linkLabel, icon }: { title: string; count?: number; href?: string; linkLabel?: string; icon?: React.ReactNode }) {
  return (
    <div className="mb-3 flex min-h-9 items-center justify-between gap-4">
      <h2 className="flex items-center gap-2 text-heading font-semibold">
        {icon && <span className="text-ink-soft">{icon}</span>}
        {title}
        {count !== undefined && <span className="tabular text-label font-normal text-muted">{count}</span>}
      </h2>
      {href && (
        <Link href={href} className={buttonClass({ variant: "ghost", size: "sm", className: "-mr-3" })}>
          {linkLabel}
          <ArrowRight size={15} strokeWidth={1.75} aria-hidden />
        </Link>
      )}
    </div>
  );
}
