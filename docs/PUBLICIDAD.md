# Publicidad

Un hueco para un anuncio, con el aspecto de la web y siempre rotulado. Sale en la portada (tras las guías), en la lista de guías y a mitad de cada guía. No sale en Chollos, Favoritos, categorías ni fichas.

## Poner un anuncio

Añadirlo a `ads`, en `src/data/ads.ts`, delante de los propios, y publicar. Un anuncio de otra empresa lleva su nombre, un enlace `https://` y el primer y el último día: al acabar, vuelve a salir el propio. Los propios son Ideas para Reyes, hasta el 6 de enero, y después el grupo de Telegram, cuya invitación está en `TELEGRAM_GROUP` (`src/lib/site.ts`). Los cambios de día tardan unos minutos en verse, porque la hora se guarda en caché.

## Apagarlo

En Vercel, Settings → Environment Variables, crear `ADS_ENABLED` con el valor `no` y volver a desplegar. No queda hueco vacío.

## Reglas

- **Rotulado.** La publicidad por internet tiene que identificarse como tal y decir de quién es ([LSSI, artículo 20](https://www.conceptosjuridicos.com/articulos/ley-servicios-sociedad-informacion-articulo-20/)).
- **Lejos de los productos.** Amazon prohíbe colocar materiales de terceros no relacionados muy cerca de su contenido ([Requisitos de participación, 6(d)](https://afiliados.amazon.es/help/operating/policies)).
- **Sin usar contenido de Amazon para vender en otra tienda** (6(z)), sin ventanas emergentes (6(o)) y sin alertas de precio (6(y)).
- **Sin programas de terceros ni cookies.** Es lo que promete la página de privacidad.

## Antes de usar una red de anuncios

AdSense y similares no caben en este hueco sin más. Hace falta un dominio propio ([no admite subdominios corrientes](https://support.google.com/adsense/answer/2784438?hl=es-419)), un aviso con «Aceptar» y «Rechazar» al mismo nivel ([guía de la AEPD](https://www.aepd.es/guias/guia-cookies.pdf)), un [gestor de consentimiento certificado](https://support.google.com/adsense/answer/13554116?hl=es) para los anuncios personalizados, cambiar la página de privacidad y abrir la política de seguridad de `next.config.ts`.
