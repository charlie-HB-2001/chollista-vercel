import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { ProseArticle } from "@/components/prose-article";
import { PageHeader } from "@/components/ui";
import { associateTag } from "@/lib/amazon";
import { owner } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Transparencia y afiliación",
  description: "Cómo funcionan los enlaces a Amazon en Chollista, de dónde salen los precios y cómo nos financiamos.",
  alternates: { canonical: "/transparencia" },
};

export default function TransparenciaPage() {
  const isAffiliate = associateTag() !== null;

  return (
    <>
      <PageHeader
        icon={<ShieldCheck size={22} strokeWidth={1.75} />}
        title="Transparencia y afiliación"
        description="Qué hay detrás de cada enlace y de cada precio que ves en Chollista."
      />

      <ProseArticle>
        <section>
          <h2>Enlaces a Amazon</h2>
          {isAffiliate ? (
            <>
              <p>
                Chollista participa en el Programa de Afiliados de Amazon EU, un programa de publicidad para afiliados
                diseñado para ofrecer a sitios web un modo de obtener comisiones por publicidad, publicitando e incluyendo
                enlaces a Amazon.es.
              </p>
              <p>
                <strong className="font-semibold text-ink">Como Afiliado de Amazon, obtenemos ingresos por las compras adscritas que cumplen los requisitos aplicables.</strong>{" "}
                Esto no cambia el precio que pagas.
              </p>
            </>
          ) : (
            <p>
              Por ahora, los botones «Ver en Amazon» llevan a la ficha original del producto en Amazon España, sin ningún
              código de afiliado. Si en el futuro incorporamos enlaces de afiliado propios, lo indicaremos en esta página
              y junto a los enlaces.
            </p>
          )}
          <p>
            Los enlaces a Amazon se marcan como externos y se abren en una pestaña nueva.
          </p>
        </section>

        <section>
          <h2>Relación con Amazon y con las marcas</h2>
          <p>
            Chollista es un proyecto independiente. No está afiliado, patrocinado ni respaldado por Amazon ni por las marcas
            de los productos que aparecen en la web. Amazon y el logotipo de Amazon son marcas registradas de Amazon.com,
            Inc. o de sus afiliados.
          </p>
        </section>

        <section>
          <h2>Cómo verificamos los precios</h2>
          <p>Los precios en Amazon cambian con frecuencia. Por eso cada chollo muestra uno de estos estados:</p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5">
            <li><strong className="font-semibold text-ink">Precio verificado:</strong> la web lo ha consultado en Amazon en las últimas 24 horas. Se hace de forma automática.</li>
            <li><strong className="font-semibold text-ink">Pendiente de actualizar:</strong> se consultó hace más de 24 horas y puede haber cambiado.</li>
            <li><strong className="font-semibold text-ink">Sin verificar:</strong> es el dato de la publicación original y no lo hemos podido consultar en Amazon.</li>
          </ul>
          <p>
            El porcentaje de descuento de un precio comprobado se calcula con el precio actual y el anterior que muestra Amazon. No
            mostramos valoraciones. El precio válido es siempre el que aparece en Amazon al comprar.
          </p>
        </section>

        <section>
          <h2>De dónde sale la selección</h2>
          <p>
            Los productos y las ofertas proceden de listas y canales dedicados a Amazon. No hemos probado todos los
            productos ni presentamos la selección como una opinión propia.
          </p>
        </section>

        <section>
          <h2>Imágenes y textos</h2>
          <p>
            Las descripciones de los productos son de redacción propia. Solo usaremos imágenes de producto procedentes de
            fuentes autorizadas, como las herramientas oficiales del programa de afiliados de Amazon.
          </p>
        </section>

        <section>
          <h2>Contacto</h2>
          {owner.email ? (
            <p>
              Si detectas un enlace roto o un dato incorrecto, escríbenos a <a href={`mailto:${owner.email}`}>{owner.email}</a>.
            </p>
          ) : (
            <p>Todavía no hay una dirección de contacto publicada.</p>
          )}
          <p>
            Consulta también el <Link href="/aviso-legal">aviso legal</Link> y la página de <Link href="/privacidad">privacidad y cookies</Link>.
          </p>
        </section>
      </ProseArticle>
    </>
  );
}
