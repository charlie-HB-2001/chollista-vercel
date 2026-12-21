import type { Metadata } from "next";
import Link from "next/link";
import { Ban, Eye, Link2, ListChecks, Users } from "lucide-react";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = {
  title: "Sobre nosotros",
  description: "Quiénes somos y cómo seleccionamos los productos y las ofertas de Amazon España que publicamos en Chollista.",
  alternates: { canonical: "/sobre-nosotros" },
};

const principles = [
  { Icon: ListChecks, title: "Elegimos menos, pero mejor", text: "Preferimos una lista corta de productos que funcionan a un escaparate infinito. Cada favorito tiene un motivo para estar aquí." },
  { Icon: Ban, title: "No inventamos datos", text: "No publicamos precios, descuentos ni valoraciones que no podamos respaldar. Cuando un dato procede de una fuente sin verificar, lo indicamos junto al producto." },
  { Icon: Link2, title: "Te llevamos a la ficha original", text: "Cada botón abre la página del producto en Amazon España, en una pestaña nueva, para que compruebes precio, disponibilidad y condiciones." },
  { Icon: Eye, title: "Somos transparentes", text: "Si en algún momento ganamos una comisión por una compra, lo explicamos con claridad. No cambia lo que pagas ni lo que recomendamos." },
];

export default function SobreNosotrosPage() {
  return (
    <div className="max-w-4xl">
      <PageHeader
        icon={<Users size={22} strokeWidth={1.75} />}
        title="Sobre nosotros"
        description="Chollista nace para ahorrarte tiempo: revisamos productos y ofertas de Amazon España y nos quedamos solo con lo que de verdad merece la pena."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        {principles.map(({ Icon, title, text }) => (
          <div key={title} className="rounded-2xl border border-line bg-panel p-5 shadow-xs">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent-strong">
              <Icon size={19} strokeWidth={1.75} aria-hidden />
            </span>
            <h2 className="mt-4 text-[1.02rem] font-semibold tracking-[-0.01em]">{title}</h2>
            <p className="mt-1.5 text-[0.9rem] leading-relaxed text-muted">{text}</p>
          </div>
        ))}
      </div>

      <section className="mt-6 rounded-2xl border border-line bg-panel p-6 shadow-xs md:p-8">
        <h2 className="text-[1.15rem] font-semibold tracking-[-0.01em]">Dos formas de explorar</h2>
        <div className="mt-3 space-y-3 text-[0.95rem] leading-relaxed text-ink-soft">
          <p>
            <Link href="/favoritos" className="font-medium text-accent hover:underline">Favoritos</Link> es nuestra selección permanente: productos que recomendaríamos aunque no estuvieran rebajados.
          </p>
          <p>
            <Link href="/chollos" className="font-medium text-accent hover:underline">Chollos</Link> recoge ofertas puntuales con su fecha de publicación. Los precios cambian rápido, así que te recomendamos comprobarlos en Amazon antes de comprar.
          </p>
          <p>
            Chollista es un proyecto independiente. No tenemos ninguna relación oficial con Amazon y no estamos patrocinados por las marcas que aparecen en la web.{" "}
            <Link href="/transparencia" className="font-medium text-accent hover:underline">Más sobre transparencia y afiliación</Link>.
          </p>
        </div>
      </section>
    </div>
  );
}
