import type { Metadata } from "next";
import Link from "next/link";
import { AdminHeader } from "@/components/admin/ui";
import { requirePanel } from "@/lib/admin/access";

export const metadata: Metadata = { title: "Ayuda" };
export const instant = false;

const To = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <Link href={href} className="font-medium text-accent-strong underline">
    {children}
  </Link>
);

interface Topic {
  id: string;
  title: string;
  steps: React.ReactNode[];
  /** Lo que conviene saber además de los pasos. */
  note?: React.ReactNode;
  owner?: boolean;
}

const topics: Topic[] = [
  {
    id: "publicar",
    title: "Publicar productos nuevos",
    steps: [
      <>Copia en Amazon los enlaces que quieras, hasta 50.</>,
      <>Pégalos en <To href="/admin/preparar">Preparar enlaces</To> y pulsa «Preparar enlaces».</>,
      <>Repasa el nombre, la marca y la categoría, y pulsa «Publicar en Favoritos». Se ven en la web al momento.</>,
      <>Pulsa «Completar sus fichas» para escribir la descripción y las palabras clave, o «Preparar un mensaje» para mandarlos a un grupo.</>,
    ],
    note: <>También puedes mandar el enlace al grupo de Telegram: el bot lo publica solo.</>,
  },
  {
    id: "chollo",
    title: "Publicar un chollo",
    steps: [
      <>Abre <To href="/admin/chollos/nuevo">Crear chollo</To> y pega el mensaje o el enlace para encontrar su producto.</>,
      <>Escribe un titular con tus palabras y pon hasta cuándo dura.</>,
      <>Pulsa «Crear en pausa», repásalo y pulsa «Publicar».</>,
    ],
    note: <>No escribas precios: Amazon solo permite enseñar los que da su propio servicio. Al llegar la fecha de fin, el chollo deja de verse solo.</>,
  },
  {
    id: "corregir",
    title: "Corregir nombres, marcas o categorías",
    steps: [
      <>Para uno, escribe su nombre en el buscador de arriba y ábrelo.</>,
      <>Para muchos, usa <To href="/admin/productos/varios">Editar varios</To>: cambia lo que quieras y guárdalo todo a la vez.</>,
      <>Para saber qué falta y qué está repetido, mira <To href="/admin/completar">Completar fichas</To>.</>,
    ],
  },
  {
    id: "interes",
    title: "Saber qué productos interesan más",
    steps: [
      <>Abre <To href="/admin/pulsaciones">Pulsaciones</To>: dice cuántas veces se ha pulsado «Ver en Amazon» cada día, en qué producto y desde qué página.</>,
      <>En <To href="/admin/completar">Completar fichas</To>, «Empieza por estas» enseña las más pulsadas a las que les falta algo.</>,
    ],
    note: <>No son ventas: esas solo se ven en tu cuenta de Afiliados. También cuenta tus propias pulsaciones.</>,
  },
  {
    id: "quitar",
    title: "Quitar algo de la web",
    steps: [
      <><strong>Un Favorito:</strong> pulsa «Desactivar» en <To href="/admin/favoritos">Favoritos</To>. Su chollo, si tiene, se sigue viendo.</>,
      <><strong>Un chollo:</strong> márcalo en <To href="/admin/chollos">Chollos</To> y elige «Retirar» o «Pausar». El producto sigue en Favoritos.</>,
      <><strong>Un producto entero:</strong> ábrelo y pon su estado en «Archivado». Desaparece de todas partes.</>,
    ],
    note: <>Nada se borra: siempre puedes volver a activarlo. Lo que desactivas o archivas, Telegram no lo vuelve a publicar.</>,
  },
  {
    id: "no-se-ve",
    title: "Un producto no se ve en la web",
    steps: [
      <>Mira en su ficha que esté «Activo».</>,
      <>Mira que esté activado en <To href="/admin/favoritos">Favoritos</To> o que tenga un chollo publicado.</>,
      <>Mira que su categoría esté visible en <To href="/admin/categorias">Categorías</To>.</>,
      <>Si se ve pero sin botón de Amazon, falta comprobar su enlace en la ficha.</>,
    ],
  },
  {
    id: "portada",
    title: "Elegir qué sale primero",
    steps: [
      <>Abre <To href="/admin/favoritos/ordenar">Ordenar y portada</To> y elige una categoría.</>,
      <>Sube o baja los productos con las flechas.</>,
      <>Marca «Portada» en los que puedan salir en la página de inicio y pulsa «Guardar el orden».</>,
    ],
  },
  {
    id: "mensaje",
    title: "Mandar varios productos a un grupo",
    steps: [
      <>Marca los que quieras en <To href="/admin/favoritos">Favoritos</To> o en <To href="/admin/chollos">Chollos</To> y pulsa «Preparar mensaje».</>,
      <>O abre <To href="/admin/mensaje">Mensaje para grupos</To> y elige lo nuevo de hoy, de ayer o de la semana.</>,
      <>Cópialo o ábrelo en WhatsApp. El panel no manda nada por su cuenta.</>,
    ],
  },
  {
    id: "deshacer",
    title: "Me he equivocado",
    owner: true,
    steps: [
      <>Abre <To href="/admin/auditoria">Auditoría</To>: están todos los cambios, el último arriba.</>,
      <>Marca los que quieras y pulsa «Deshacer».</>,
    ],
    note: <>Si alguien ha cambiado lo mismo después, ese cambio se respeta y te lo dice. Las altas y los enlaces de Amazon no se deshacen desde ahí.</>,
  },
  {
    id: "avisos",
    title: "Enterarme si el bot falla",
    owner: true,
    steps: [
      <>Abre en Telegram el chat del bot y pulsa «Iniciar». Tiene que hacerlo cada persona que administre el grupo y quiera los avisos.</>,
      <>En <To href="/admin/fuentes">Creadores y canales</To>, pulsa «Activar avisos».</>,
      <>Pulsa «Enviar uno de prueba» y mira si te llega.</>,
    ],
    note: <>Vienen desactivados. El bot junta todo en un mensaje y no repite lo mismo en 24 horas.</>,
  },
  {
    id: "resumen",
    title: "Mandar cada día lo nuevo al grupo",
    owner: true,
    steps: [
      <>En <To href="/admin/fuentes">Creadores y canales</To>, busca «Resumen diario en el grupo» y pulsa «Enviar un ejemplo por privado». Solo te llega si has pulsado «Iniciar» en el chat del bot.</>,
      <>Si te gusta, pulsa «Activar resumen».</>,
    ],
    note: <>Sale por la mañana, sin sonido y sin precios. Los días con menos de tres productos nuevos no escribe: los junta para el siguiente. Para pararlo, «Desactivar resumen».</>,
  },
  {
    id: "movil",
    title: "Tener el panel en el móvil",
    steps: [
      <><strong>Android:</strong> abre el panel en Chrome, toca el menú de tres puntos y elige «Instalar aplicación» o «Añadir a pantalla de inicio».</>,
      <><strong>iPhone:</strong> abre el panel en Safari, toca «Compartir» y elige «Añadir a pantalla de inicio».</>,
      <>En Android, después puedes pulsar «Compartir» en la aplicación de Amazon y elegir «Panel Chollista».</>,
    ],
  },
];

const words: [string, string][] = [
  ["Producto", "La ficha de un artículo de Amazon: nombre, marca, categoría y enlace."],
  ["Favorito", "Un producto que se enseña siempre, con oferta o sin ella."],
  ["Chollo", "Una oferta de un producto, normalmente con fecha de fin."],
  ["ASIN", "El código de diez letras y números con el que Amazon identifica cada producto."],
  ["En pausa", "Guardado, pero no se ve en la web."],
];

export default async function HelpPage() {
  const { role } = await requirePanel();
  const shown = topics.filter((t) => !t.owner || role === "owner");
  return (
    <div className="max-w-3xl">
      <AdminHeader title="Cómo se usa el panel" description="Toca lo que quieras hacer. Todo lo que guardas se ve en la web al momento." />
      <div className="divide-y divide-line overflow-hidden rounded-card border border-line bg-panel">
        {shown.map((t) => (
          <details key={t.id} id={t.id} name="ayuda">
            <summary className="min-h-11 cursor-pointer px-4 py-3 font-medium hover:bg-hover">{t.title}</summary>
            <div className="px-4 pb-4">
              <ol className="list-decimal space-y-2 pl-5 text-body">
                {t.steps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
              {t.note && <p className="mt-3 text-label text-ink-soft">{t.note}</p>}
            </div>
          </details>
        ))}
      </div>
      <h2 className="mb-3 mt-8 text-heading font-semibold">Palabras del panel</h2>
      <dl className="space-y-2 text-label">
        {words.map(([word, meaning]) => (
          <div key={word}>
            <dt className="inline font-medium">{word}: </dt>
            <dd className="inline text-ink-soft">{meaning}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
