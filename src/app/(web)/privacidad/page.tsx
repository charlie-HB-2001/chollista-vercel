import type { Metadata } from "next";
import Link from "next/link";
import { LockKeyhole } from "lucide-react";
import { OwnerDetails } from "@/components/owner-details";
import { ProseArticle } from "@/components/prose-article";
import { PageHeader } from "@/components/page-header";
import { ownerComplete } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Privacidad y cookies",
  description: "Qué datos se tratan al visitar Chollista, para qué y qué derechos tienes.",
  alternates: { canonical: "/privacidad" },
};

export default function PrivacidadPage() {
  return (
    <>
      <PageHeader icon={<LockKeyhole size={22} strokeWidth={1.75} />} title="Privacidad y cookies" description="Chollista no tiene registro ni formularios, y no sigue lo que hace cada visitante." />
      <ProseArticle>
        {ownerComplete && (
          <section>
            <h2>Responsable del tratamiento</h2>
            <OwnerDetails />
          </section>
        )}
        <section>
          <h2>Qué datos se tratan</h2>
          <p>
            <strong>Al visitar la web.</strong> El proveedor de alojamiento, Vercel Inc., recibe los datos técnicos
            necesarios para servir las páginas, como la dirección IP, el navegador y la página solicitada. Sirven para que la
            web funcione y sea segura. La base legal es el interés legítimo en mantener el servicio.
          </p>
          {ownerComplete && (
          <p>
            <strong>Si nos escribes.</strong> Usamos tu correo y lo que nos cuentes solo para responderte, y lo conservamos
            el tiempo necesario para atender tu consulta. La base legal es el interés legítimo en contestarte.
          </p>
          )}
          <p>
            <strong>Si pulsas un enlace a una tienda.</strong> Sumamos una pulsación al total del día de ese producto y de la
            página en la que está, para saber qué resulta útil. Guardamos solo ese total: ni quién pulsa, ni la hora, ni la
            dirección IP, ni el navegador, así que no podemos saber qué ha hecho una persona. No usa cookies.
          </p>
          <p>
            <strong>Si escribes en nuestro grupo de Telegram.</strong> Un programa lee los mensajes para encontrar enlaces de
            productos y contesta con la ficha del producto. Guardamos el producto, su nombre y qué contestó el programa, para saber si funciona, pero no quién lo pide ni el texto
            del mensaje. Quien está en el grupo ve tu perfil de Telegram y lo que publiques, y Telegram lo trata según su propia política. La base legal es el interés
            legítimo en atender lo que se pide.
          </p>
          <p>
            <strong>Si preguntas a nuestro bot de Telegram.</strong> Un programa lee lo que le escribes para buscar en
            nuestro catálogo y contestarte. Anotamos que ha llegado una consulta y si se ha contestado, pero no quién pregunta ni qué busca.
            Si le envías el enlace de un producto, preguntamos a Telegram si estás en nuestro grupo. Si lo estás, lo añadimos a la
            web y guardamos el producto, pero no quién lo ha enviado.
          </p>
          <p>No vendemos datos, no hacemos perfiles y no tomamos decisiones automatizadas.</p>
        </section>
        <section>
          <h2>Quién más puede tratarlos</h2>
          <p>
            Vercel es una empresa de Estados Unidos, por lo que los datos técnicos pueden tratarse fuera del Espacio
            Económico Europeo. Puedes consultar las garantías que aplica en su{" "}
            <a href="https://vercel.com/legal/privacy-notice" target="_blank" rel="noopener noreferrer">aviso de privacidad</a>.
          </p>
          <p>Cuando pulsas un enlace a Amazon sales de Chollista, y Amazon trata tus datos según su propia política.</p>
          <p>
            Los enlaces a otras tiendas pasan por AliExpress o por <a href="https://privacy.awin.com/" target="_blank" rel="noopener noreferrer">Awin</a>, que
            anotan la visita, también con cookies, para saber que vienes de Chollista. Después, la tienda trata tus datos según su propia política.
          </p>
        </section>
        <section>
          <h2>Cookies</h2>
          <p>
            Chollista no instala cookies propias ni de terceros para contar pulsaciones, medir visitas o mostrar publicidad. Amazon, AliExpress, Awin y las demás tiendas pueden usar
            las suyas cuando pulsas uno de sus enlaces. Si esto cambia, lo indicaremos aquí y pediremos tu consentimiento cuando
            haga falta.
          </p>
          <p>
            Los anuncios de la portada y de las guías son textos fijos que servimos nosotros: no siguen a nadie ni dependen de
            quién los ve, y no contamos quién los mira ni quién los pulsa. Si pulsas uno de otra empresa, sales de Chollista y se
            aplica la política de esa web.
          </p>
          <p>
            Si guardas productos en <Link href="/guardados">Guardados</Link>, la lista se queda en el almacenamiento de tu navegador para poder
            enseñártela otra vez. No la recibimos ni la usamos para nada más. Se borra al vaciarla o al borrar los datos de navegación.
            Si la compartes, los productos van en el propio enlace, en una parte que tu navegador no nos envía: los verá quien tenga ese enlace.
            Si eliges WhatsApp o Telegram para enviarla, esa aplicación recibe el enlace.
          </p>
          <p>
            Lo que escribes en las <Link href="/herramientas">herramientas</Link> no sale de tu navegador. En el detector de dropshipping,
            si pulsas «Buscar en AliExpress» o «Buscar en Google», esa web recibe el nombre del producto. En el sorteo de amigo invisible, los
            nombres y el resultado se quedan en esa pestaña hasta que la cierras o empiezas otro sorteo. El enlace de cada persona lleva su nombre,
            el de quien le ha tocado, el presupuesto y la fecha en una parte que el navegador no nos envía. Los puede ver quien tenga el
            enlace, y también WhatsApp o la aplicación con la que lo mandes.
          </p>
          <p>
            La zona de administración, reservada al equipo de Chollista, usa cookies técnicas para mantener la sesión iniciada.
            Solo se crean al entrar en ella y no se envían en el resto de la web.
          </p>
        </section>
        <section>
          <h2>Tus derechos</h2>
          <p>
            Puedes pedir el acceso, la rectificación o la supresión de tus datos, limitar su tratamiento u oponerte a él{ownerComplete ? ", escribiendo al correo del responsable" : ""}. Si crees que no se han respetado tus derechos, puedes reclamar ante la{" "}
            <a href="https://www.aepd.es" target="_blank" rel="noopener noreferrer">Agencia Española de Protección de Datos</a>.
          </p>
        </section>
      </ProseArticle>
    </>
  );
}
