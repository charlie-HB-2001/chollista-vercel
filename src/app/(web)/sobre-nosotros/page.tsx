import type { Metadata } from "next";
import Link from "next/link";
import { Users } from "lucide-react";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = {
  title: "Sobre nosotros",
  description: "Qué es Chollista, de dónde salen los productos y las ofertas que publica y cómo hacemos las guías de compra.",
  alternates: { canonical: "/sobre-nosotros" },
};

export default function SobreNosotrosPage() {
  return (
    <div className="max-w-4xl">
      <PageHeader
        icon={<Users size={22} strokeWidth={1.75} />}
        title="Sobre nosotros"
        description="Chollista reúne en un solo sitio productos y ofertas de Amazon España, para que encuentres antes lo que buscas."
      />
      <section className="rounded-panel border border-line bg-panel p-6 md:p-8">
        <h2 className="text-heading font-semibold tracking-[-0.01em]">Dos formas de explorar</h2>
        <div className="mt-3 space-y-3 text-body text-ink-soft">
          <p>Los productos y las ofertas salen de listas y canales dedicados a Amazon. No los hemos probado todos.</p>
          <p>
            <Link href="/favoritos" className="font-medium text-accent hover:underline">Favoritos</Link> es un catálogo permanente de productos.
          </p>
          <p>
            <Link href="/chollos" className="font-medium text-accent hover:underline">Chollos</Link> recoge ofertas puntuales con su fecha de publicación. Los precios cambian rápido, así que te recomendamos comprobarlos en Amazon antes de comprar.
          </p>
          <p>
            Chollista es un proyecto independiente. Participa en el programa de afiliados de Amazon, pero ni Amazon ni las marcas que aparecen en la web lo patrocinan o respaldan.{" "}
            <Link href="/transparencia" className="font-medium text-accent hover:underline">Más sobre transparencia y afiliación</Link>.
          </p>
        </div>
      </section>

      <section id="guias" className="mt-6 scroll-mt-24 rounded-panel border border-line bg-panel p-6 md:p-8">
        <h2 className="text-heading font-semibold tracking-[-0.01em]">Cómo hacemos las guías</h2>
        <div className="mt-3 space-y-3 text-body text-ink-soft">
          <p>
            Las <Link href="/guias" className="font-medium text-accent hover:underline">guías de compra</Link> y los datos del fabricante de algunas fichas salen de fuentes que puedes abrir: organismos públicos, normas, fabricantes, organizaciones de consumidores y, cuando no hay otra mejor, medios especializados. Están al final de cada página.
          </p>
          <ul className="list-disc space-y-1.5 pl-5 marker:text-muted">
            <li>No hemos probado los productos. Si dos fuentes no coinciden en un dato, no lo ponemos.</li>
            <li>Que un producto aparezca en una guía no quiere decir que sea el mejor: es el que tenemos en el catálogo.</li>
            <li>Cada una lleva la fecha en que se contrastó por última vez. Las normas cambian: si vas a tomar una decisión importante, abre la fuente.</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
