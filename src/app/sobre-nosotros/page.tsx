import type { Metadata } from "next";
import Link from "next/link";
import { Ban, Eye, Link2, ListChecks, Users } from "lucide-react";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = {
  title: "Sobre nosotros",
  description: "Qué es Chollista, de dónde salen los productos y ofertas que publica y cómo se comprueban.",
  alternates: { canonical: "/sobre-nosotros" },
};

const principles = [
  { Icon: ListChecks, title: "Partimos de otras fuentes", text: "Los productos y las ofertas proceden de listas y canales dedicados a Amazon. No hemos probado todos los productos, así que no lo presentamos como una opinión propia." },
  { Icon: Ban, title: "No inventamos datos", text: "Solo mostramos precios obtenidos de Amazon, con la fecha de la consulta. Si no los tenemos, no los publicamos. Tampoco mostramos valoraciones." },
  { Icon: Link2, title: "Te llevamos a la ficha original", text: "Los botones abren la página del producto en Amazon España, en una pestaña nueva, para que compruebes precio, disponibilidad y condiciones." },
  { Icon: Eye, title: "Somos transparentes", text: "Los enlaces a Amazon son de afiliado: podemos ganar una comisión si compras. No cambia lo que pagas." },
];

export default function SobreNosotrosPage() {
  return (
    <div className="max-w-4xl">
      <PageHeader
        icon={<Users size={22} strokeWidth={1.75} />}
        title="Sobre nosotros"
        description="Chollista reúne en un solo sitio productos y ofertas de Amazon España, para que encuentres antes lo que buscas."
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
            <Link href="/favoritos" className="font-medium text-accent hover:underline">Favoritos</Link> es un catálogo permanente de productos, sin precios.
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
    </div>
  );
}
