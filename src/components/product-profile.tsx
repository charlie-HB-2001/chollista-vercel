import type { ProductProfile as Profile } from "@/data/product-profiles";
import { formatDate } from "@/lib/format";
import { SourceList } from "./source-list";
import { Units } from "./units";

/** Datos del fabricante y nuestra lectura de ellos, debajo de la compra. */
export function ProductProfile({ profile }: { profile: Profile }) {
  return (
    <div className="mt-10 grid gap-x-12 gap-y-8 lg:grid-cols-2">
      <section>
        <h2 className="text-heading font-semibold">Datos del fabricante</h2>
        <p className="mt-1 text-label text-muted">Modelo: {profile.model}</p>
        <dl className="mt-3 divide-y divide-line rounded-field border border-line text-label">
          {profile.facts.map((f) => (
            <div key={f.label} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 px-3.5 py-2.5">
              <dt className="font-medium text-ink">{f.label}</dt>
              <dd className="text-ink-soft"><Units>{f.value}</Units></dd>
            </div>
          ))}
        </dl>
      </section>
      <div className="space-y-8">
        <section>
          <h2 className="text-heading font-semibold">Para quién encaja</h2>
          <p className="mt-2 text-body text-ink-soft">{profile.fits}</p>
        </section>
        <section>
          <h2 className="text-heading font-semibold">Qué tener en cuenta</h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-body text-ink-soft marker:text-muted">
            {profile.mind.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="text-body font-semibold">De dónde salen estos datos</h2>
          <SourceList sources={profile.sources} />
          <p className="mt-2 text-caption text-muted">
            Consultado el {formatDate(profile.reviewedAt)}. No hemos probado el producto. Si Amazon indica otra cosa, vale lo que diga su ficha.
          </p>
        </section>
      </div>
    </div>
  );
}
