/** Lo que el resumen señala como pendiente. Función pura, con pruebas en tests/attention.test.ts. */

export interface Counts {
  /** Mensajes de Telegram en la cola de revisión. */
  queue: number;
  dealsToReview: number;
  dealsOverdue: number;
  dealsEnding: number;
  dealsOpenEnded: number;
  /** Fallos de las automatizaciones en las últimas 24 horas. */
  recentErrors: number;
  unlinked: number;
  incomplete: number;
  channelsWaiting: number;
  silentChannels: string[];
}

export interface Task {
  href: string;
  title: string;
  /** Qué pasa si se deja, o qué hacer. */
  why: string;
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const when = (n: number, task: Task) => (n > 0 ? [task] : []);

/** `today`: lo que se nota en la web o hace perder algo si espera. `later`: lo que mejora la web sin prisa. */
export function attention(c: Counts): { today: Task[]; later: Task[] } {
  return {
    today: [
      ...when(c.recentErrors, { href: "/admin/automatizaciones?estado=error", title: count(c.recentErrors, "fallo de las automatizaciones", "fallos de las automatizaciones"), why: "En las últimas 24 horas. Puede que falte algún producto por entrar." }),
      ...when(c.dealsEnding, { href: "/admin/chollos?fin=pronto", title: count(c.dealsEnding, "chollo termina en 24 horas", "chollos terminan en 24 horas"), why: "Después deja de verse. Si la oferta sigue, amplía la fecha." }),
      ...when(c.dealsToReview, { href: "/admin/chollos?estado=pending_review", title: count(c.dealsToReview, "chollo por revisar", "chollos por revisar"), why: "Está fuera de la web hasta que decidas." }),
      ...when(c.channelsWaiting, { href: "/admin/fuentes", title: count(c.channelsWaiting, "canal o grupo espera autorización", "canales o grupos esperan autorización"), why: "Sus mensajes no se usan mientras tanto." }),
    ],
    later: [
      ...when(c.queue, { href: "/admin/revision", title: count(c.queue, "mensaje por revisar", "mensajes por revisar"), why: "Es opcional: no salen en la web hasta que los apruebes." }),
      ...when(c.dealsOverdue, { href: "/admin/chollos?fin=pasada", title: count(c.dealsOverdue, "chollo con la fecha pasada", "chollos con la fecha pasada"), why: "Ya no se ve en la web. Márcalo como caducado o ponle otra fecha." }),
      ...when(c.dealsOpenEnded, { href: "/admin/chollos?fin=sin-fecha", title: count(c.dealsOpenEnded, "chollo sin fecha de fin", "chollos sin fecha de fin"), why: "Si no la pones, sigue a la vista aunque la oferta haya acabado." }),
      ...when(c.unlinked, { href: "/admin/productos?falta=enlace", title: count(c.unlinked, "producto con el enlace sin comprobar", "productos con el enlace sin comprobar"), why: "Mientras falte, no se enseña su botón de Amazon." }),
      ...when(c.incomplete, { href: "/admin/completar", title: count(c.incomplete, "ficha incompleta", "fichas incompletas"), why: "Falta la marca, la categoría, la descripción o las palabras clave." }),
      ...c.silentChannels.map((name) => ({ href: "/admin/fuentes", title: `«${name}» lleva más de 3 días sin mensajes`, why: "Comprueba que el bot sigue dentro." })),
    ],
  };
}
