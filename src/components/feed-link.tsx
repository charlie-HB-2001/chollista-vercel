import { FEED_PATH } from "@/lib/feed";

/** Anuncia el RSS a los lectores de noticias. React lo coloca en la cabecera de la página. */
export const FeedLink = () => <link rel="alternate" type="application/rss+xml" title="Chollos de Chollista" href={FEED_PATH} />;
