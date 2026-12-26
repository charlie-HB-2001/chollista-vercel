import type { Metadata } from "next";
import Link from "next/link";
import { Calculator } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { PackCalculator, PowerCalculator } from "@/components/calculators";
import { calculatorsNav } from "@/components/nav-config";
import { PageHeader } from "@/components/page-header";
import { ShareButton } from "@/components/share-button";
import { openGraph } from "@/lib/site";

const description = "Compara envases por precio por unidad y calcula cuánta electricidad gasta un aparato y cuánto te cuesta. Con tus números y sin registro.";
const { href: path, label: title } = calculatorsNav;

export const metadata: Metadata = {
  title: "Calculadora de precio por unidad y de consumo eléctrico",
  description,
  alternates: { canonical: path },
  openGraph: openGraph({ title: "Calculadoras para comprar mejor", description, path }),
};

const linkClass = "font-medium text-accent-strong underline";

export default function CalculadorasPage() {
  return (
    <>
      <Breadcrumbs trail={[{ name: "Inicio", href: "/" }, { name: title, href: path }]} />
      <PageHeader icon={<Calculator size={22} strokeWidth={1.75} aria-hidden />} title="Calculadoras para comprar mejor" description="Con los números que tú pones. Se calculan en tu navegador: no los recibimos ni los guardamos." />
      <div className="max-w-3xl space-y-5">
        <section id="precio-por-unidad" aria-labelledby="precio-por-unidad-titulo" className="scroll-mt-20 rounded-card border border-line p-4 md:p-6">
          <h2 id="precio-por-unidad-titulo" className="text-heading font-semibold">¿Qué envase sale mejor?</h2>
          <p className="mt-1 text-label text-ink-soft">
            Pon el precio y cuánto trae cada uno: lavados, pastillas, rollos, gramos… Usa la misma medida en todos. El envase grande no siempre es el más barato.
          </p>
          <PackCalculator />
          <p className="mt-4 text-label text-ink-soft">
            En detergentes, compara lavados y no litros:{" "}
            <Link href="/guias/detergente-capsulas-o-gel" className={linkClass}>cápsulas, gel o polvo</Link>.
          </p>
        </section>
        <section id="consumo" aria-labelledby="consumo-titulo" className="scroll-mt-20 rounded-card border border-line p-4 md:p-6">
          <h2 id="consumo-titulo" className="text-heading font-semibold">¿Cuánto gasta un aparato?</h2>
          <p className="mt-1 text-label text-ink-soft">
            La potencia está en la etiqueta del aparato y el precio del kWh, en tu factura. La cuenta supone que funciona siempre a esa potencia: si se para a ratos, como los que tienen termostato, gastará menos.
          </p>
          <PowerCalculator />
          <p className="mt-4 text-label text-ink-soft">
            El mes se cuenta de 30 días, sin la parte fija de la factura. Más sobre la cuenta en{" "}
            <Link href="/guias/cuanto-consume-un-calefactor" className={linkClass}>cuánto consume un calefactor</Link>.
          </p>
        </section>
        <ShareButton title="Calculadoras para comprar mejor" path={path} />
      </div>
    </>
  );
}
