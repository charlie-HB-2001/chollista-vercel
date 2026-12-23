import type { Metadata } from "next";
import Link from "next/link";
import { Scale } from "lucide-react";
import { OwnerDetails } from "@/components/owner-details";
import { ProseArticle } from "@/components/prose-article";
import { PageHeader } from "@/components/page-header";
import { associateTag } from "@/lib/amazon";
import { ownerComplete } from "@/lib/legal";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Aviso legal",
  description: "Condiciones de uso de Chollista.",
  alternates: { canonical: "/aviso-legal" },
};

export default function AvisoLegalPage() {
  return (
    <>
      <PageHeader icon={<Scale size={22} strokeWidth={1.75} />} title="Aviso legal" description="En qué condiciones puedes usar esta web." />
      <ProseArticle>
        {ownerComplete && (
          <section>
            <h2>Titular de la web</h2>
            <OwnerDetails />
            <p>Sitio web: {site.url}</p>
          </section>
        )}
        <section>
          <h2>Qué es Chollista</h2>
          <p>
            Chollista es una web informativa que reúne productos y ofertas de Amazon España. No vende productos, no cobra
            nada a quien la visita y no interviene en las compras: se hacen en Amazon, con sus precios, condiciones de
            envío, devoluciones y garantías.
          </p>
          <p>
            {associateTag()
              ? "Los enlaces a Amazon son de afiliado y pueden generar una comisión para Chollista."
              : "En este momento, los enlaces a Amazon no llevan código de afiliado."}{" "}
            Lo explicamos en <Link href="/transparencia">Transparencia y afiliación</Link>.
          </p>
        </section>
        <section>
          <h2>Precios e información de los productos</h2>
          <p>
            Los precios y la disponibilidad cambian con frecuencia. Solo publicamos los que
            obtenemos de Amazon, con su fecha. El precio válido es siempre el que muestre Amazon al comprar. Si encuentras un error, lo corregiremos
            en cuanto lo conozcamos.
          </p>
        </section>
        <section>
          <h2>Enlaces a otras webs</h2>
          <p>Los enlaces llevan a páginas de terceros, que tienen sus propias condiciones y políticas de privacidad. Chollista no controla su contenido.</p>
        </section>
        <section>
          <h2>Marcas y contenidos</h2>
          <p>
            Las marcas y los nombres de producto pertenecen a sus titulares y se usan solo para identificar los productos.
            Ni ellos ni Amazon patrocinan o respaldan Chollista.
          </p>
        </section>
        <section>
          <h2>Legislación aplicable</h2>
          <p>Este aviso se rige por la legislación española, sin perjuicio de los derechos que la ley reconoce a los consumidores en su lugar de residencia.</p>
        </section>
      </ProseArticle>
    </>
  );
}
