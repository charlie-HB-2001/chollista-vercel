import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { ProseArticle } from "@/components/prose-article";
import { PageHeader } from "@/components/page-header";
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
        icon={<ShieldCheck size={24} strokeWidth={1.75} />}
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
                <strong className="font-semibold text-ink">En calidad de Afiliado de Amazon, obtengo ingresos por las compras adscritas que cumplen los requisitos aplicables.</strong>{" "}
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
          <h2>Enlaces a otras tiendas</h2>
          <p>
            Algunos productos se venden en AliExpress o en tiendas del programa de afiliados Awin. Su botón dice el nombre de la
            tienda y lleva un enlace de afiliado: si compras, podemos recibir una comisión, sin que cambie el precio que pagas.
            De estos productos no enseñamos el precio.
          </p>
        </section>

        <section>
          <h2>Anuncios</h2>
          <p>
            En la portada y en las guías hay un hueco para anuncios. Si es de otra empresa, pone «Publicidad de» y su nombre; si
            es de una página nuestra o de nuestro grupo de Telegram, pone «De Chollista». Ningún anunciante decide qué productos salen ni qué dicen las guías.
          </p>
        </section>

        <section>
          <h2>Relación con Amazon y con las marcas</h2>
          <p>
            Chollista es un proyecto independiente. Ni Amazon ni las marcas de los productos que aparecen en la web lo
            patrocinan o respaldan. Amazon y el logotipo de Amazon son marcas registradas de Amazon.com, Inc. o de sus
            afiliados.
          </p>
        </section>

        <section>
          <h2>Precios</h2>
          <p>
            Los precios en Amazon cambian con frecuencia. Solo publicamos los que obtenemos de Amazon, junto a la fecha y la
            hora de la consulta. Si no tenemos un precio reciente, no mostramos ninguno.
          </p>
          <p>
            Los precios y la disponibilidad de los productos son correctos en la fecha y hora indicadas y pueden cambiar. El
            precio válido es siempre el que aparece en Amazon al comprar. No mostramos valoraciones.
          </p>
        </section>

        <section>
          <h2>De dónde sale la selección</h2>
          <p>
            Los productos y las ofertas proceden de listas y canales dedicados a Amazon. No hemos probado todos los
            productos ni presentamos la selección como una opinión propia.
          </p>
          <p>
            En Favoritos, los productos con la etiqueta «Propuesto por nuestros usuarios» los añade un programa cuando alguien
            envía un enlace en nuestro grupo de Telegram, y los de «Visto en Telegram» salen de canales con los que
            colaboramos. Pasan unos filtros automáticos, pero nadie los revisa antes. Solo pasan a Chollos si Amazon confirma una rebaja.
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
          <h2>{owner.email ? "Contacto" : "Más información"}</h2>
          {owner.email && (
            <p>
              Si detectas un enlace roto o un dato incorrecto, escríbenos a <a href={`mailto:${owner.email}`}>{owner.email}</a>.
            </p>
          )}
          <p>
            Consulta también el <Link href="/aviso-legal">aviso legal</Link> y la página de <Link href="/privacidad">privacidad y cookies</Link>.
          </p>
        </section>
      </ProseArticle>
    </>
  );
}
