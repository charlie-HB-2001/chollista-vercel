# Publicación automática desde Telegram

Lo que llega por Telegram se publica solo, con filtros en lugar de revisión. Lo decidió Carlos el 2026-12-25.

| De dónde viene | Dónde se publica | Etiqueta |
|---|---|---|
| Alguien del **grupo** envía un enlace de Amazon | Favoritos. El bot contesta con la ficha | Propuesto por nuestros usuarios |
| Un mensaje de un **canal** autorizado | Favoritos. El bot contesta en el canal con la ficha | Visto en Telegram |
| Producto de un canal que **Amazon tiene rebajado** al menos un 10 % | Además, en Chollos, mientras dure la rebaja | — |

Lo que propone el grupo no pasa nunca a Chollos.

El paso a Chollos necesita la API de Amazon: hasta entonces nadie puede comprobar un descuento y todo se queda en Favoritos. No se guarda como chollo: la web lo decide cada vez que lee el precio (`automaticDeals` en `src/lib/repository.ts`), así que sale solo al terminar la rebaja. Los chollos creados a mano en el panel siguen igual.

## Filtros

Los enlaces largos y los cortos siguen el mismo camino: primero se averigua a qué ficha llevan.

| Filtro | En el grupo, el bot | En un canal, el mensaje |
|---|---|---|
| Grupo o canal autorizado en `/admin/fuentes` | Calla | No se guarda |
| Lleva un enlace de Amazon, largo o corto (`amzn.to`, `amzn.eu`, `a.co`, `link.amazon`, `amzlinks.in`, `amzlink.to`, `bit.ly`) | Calla. Si parece de Amazon pero no se conoce, pide el enlace correcto, sin abrirlo | Se descarta |
| Es una ficha de amazon.es | Explica qué le pasa: es de otro país, no es un producto o el enlace corto no responde | Queda en la cola |
| Cuántos productos lleva | Añade hasta 10 y contesta una vez, con todos | Se publican todos y contesta una vez, con 10 fichas como mucho. Necesita la migración `0011_varios_productos_en_un_canal.sql` |
| No dice que esté agotado | — | Se descarta |
| No es un tema excluido (adultos, tabaco, drogas, armas, insultos) | Dice que no se publica | Se descarta |
| No figura en Amazon sin marca: su nombre no empieza por «Genérico», «Sin marca», «No name», «OEM» o parecidos (`isUnbranded`) | Explica por qué no se publica | Se descarta |
| No lo ha retirado una persona | Dice que no está disponible | Se descarta |
| Hay un nombre válido | No pregunta: lo apunta y lo dice. El nombre se busca después (ver «Productos sin nombre») | Lo apunta igual y, mientras, el mensaje queda en la cola |

Con varios productos en un mensaje, el nombre de cada uno sale de su dirección o del texto que lo acompaña: en su misma línea, encima o debajo (`src/lib/telegram/link-text.ts`). En un canal, si algún enlace va debajo de unas palabras o en un botón, no se sabe qué texto le toca: el nombre sale solo de las direcciones. Lo que no se puede añadir no detiene al resto; en el grupo, además, se explica en la misma respuesta.

Si alguien edita su mensaje para añadir un enlace o corregir un nombre, el bot lo atiende y solo contesta si así añade algo nuevo. Necesita «Actualizar la conexión» en `/admin/fuentes`.

La cola de revisión es opcional: guarda lo que se podría completar a mano. Para exigir revisión en un canal, desmarcar «Publicar solo, sin revisión» en `/admin/fuentes`.

En un canal el bot solo escribe dos cosas: las fichas de los productos o, si falta algún nombre, que lo ha apuntado. Necesita ser administrador **con permiso para publicar mensajes**, y lo leen todos los suscriptores. Para que solo lea, desmarcar «Contestar en el canal» en `/admin/fuentes`. Si no puede contestar, el motivo sale en `/admin/automatizaciones`.

### Productos sin nombre

El bot no pregunta. Contesta que lo ha apuntado y cita el producto, «(ref. ASIN)», y esa referencia queda en `automation_logs`. Una tarea programada de Claude, fuera de este repositorio, mira varias veces al día cuáles siguen sin estar en `products`:

1. Busca `amazon.es/dp/<ASIN>` en un buscador, sin abrir Amazon. Solo vale un resultado cuya dirección lleve ese mismo ASIN; el nombre sale de esa dirección o de su título. Si no aparece, no se inventa: queda apuntado.
2. Lo publica con `public.publish_group_product`, que respeta lo retirado.
3. Abre `/api/telegram/revision`, que renueva el catálogo de la web.

Quien sepa el nombre puede adelantarse respondiendo con él al mensaje del bot.

Las reglas de los nombres están en `src/lib/telegram/group-rules.ts`. Los que llegan enteros en mayúsculas se escriben normal: «ZAPATILLAS BROOKS REVEL» pasa a «Zapatillas Brooks Revel».

No hay un máximo de productos al día, ni por persona ni entre todos (decisión de Carlos, 28 de diciembre de 2026; antes, 15 y 40). Un mensaje admite 10 productos; se pueden enviar los mensajes que se quiera. Si alguien abusa, se pone el grupo en pausa en `/admin/fuentes`.

Los mensajes que rechazó el límite antiguo se añaden al abrir `/api/telegram/revision` (`src/lib/telegram/recover.ts`). Telegram no deja pedir un mensaje antiguo: el bot lo reenvía sin sonido, lo lee y borra la copia. Al final contesta una vez con lo añadido.

Telegram deja al bot enviar 20 mensajes por minuto en un grupo. Con más de 20 enlaces seguidos llega a ese tope. Espera lo que pide Telegram, hasta 45 segundos, y sigue: los últimos tardan más, pero todos reciben respuesta. Si aun así no puede contestar, queda anotado en `/admin/automatizaciones`.

## Otras tiendas: AliExpress y Awin

En el **grupo**, el bot admite también productos de AliExpress y de las tiendas que nos hayan aceptado en Awin. Los canales siguen solo con Amazon.

| | AliExpress | Awin |
|---|---|---|
| Enlaces que entiende | El del producto, `s.click.aliexpress.com` y `a.aliexpress.com` | El del producto en la tienda, `awin1.com` y `tidd.ly` |
| Claves en Vercel | `ALIEXPRESS_APP_KEY`, `ALIEXPRESS_APP_SECRET`, `ALIEXPRESS_TRACKING_ID` | `AWIN_API_TOKEN`, `AWIN_PUBLISHER_ID` |
| De dónde sale nuestro enlace | Lo da su API (`src/lib/aliexpress-api.ts`) | Lo escribe la web con el número de la tienda y el nuestro (`src/lib/awin.ts`) |
| Nombre | El título que da la API | El de la dirección o el del mensaje |

- Si alguien envía su propio enlace de afiliado, solo sirve para saber qué producto es: se publica el nuestro.
- Las tiendas de Awin se leen de su API y se guardan una hora. Al entrar en una nueva no hay que tocar nada.
- Para saber si las claves funcionan: panel, Configuración. Al abrirla se pregunta a las dos API (`src/lib/store-status.ts`) y, si algo falla, dice qué clave revisar.
- Sin las claves de un programa, el bot calla con sus enlaces, como antes.
- Van a Favoritos, sin precio ni foto, y no pasan a Chollos. El filtro de productos sin marca es solo para Amazon.
- Si no se sabe el nombre, no se publica y el bot dice por qué: la búsqueda de nombres solo sirve para Amazon.
- Un enlace a una tienda con la que no trabajamos no se contesta, salvo que venga de Awin o de AliExpress.
- Si una tienda nos echa de su programa, sus productos ya publicados siguen en la web: hay que retirarlos a mano.

Necesita `supabase/migrations/0015_otras_tiendas.sql`, aplicada **antes** de publicar la web.

## Consultas

| Dónde | Qué se escribe | Qué contesta el bot |
|---|---|---|
| Grupo autorizado | `/buscar cafetera` | Hasta 5 productos del catálogo, con las mismas reglas que el buscador de la web |
| Grupo autorizado | `/chollos` | Hasta 5 chollos activos, el más nuevo primero, sin precios porque el mensaje se queda en el chat |
| Grupo autorizado | `/ultimos` | Los 5 últimos añadidos |
| Grupo autorizado | `/ayuda` | Cómo se usa |
| Chat privado con el bot | Cualquier texto, con o sin orden | Lo busca |
| Chat privado con el bot | Un enlace, de alguien que está en un grupo autorizado | Lo añade, igual que en el grupo, y contesta en privado |
| Chat privado con el bot | Un enlace de Amazon, de otra persona | La ficha, si ya está. Si no, explica que hace falta estar en el grupo |

En privado se añaden los enlaces de quien está en un grupo autorizado, con las mismas normas que allí (`src/lib/telegram/private.ts`). Como al bot puede escribirle cualquiera, con cada enlace se pregunta a Telegram si esa persona está en el grupo; la respuesta no se guarda. Los enlaces que no son de una tienda con la que trabajamos se tratan como una consulta. Las consultas leen el catálogo público y no se guardan (`src/lib/telegram/commands.ts`). Telegram sugiere las órdenes al escribir «/» después de pulsar «Actualizar la conexión» en `/admin/fuentes`; sin pulsarlo funcionan igual.

## Productos vistos en canales de otras personas

No se leen canales ajenos de forma automática, ni con un programa ni por `t.me/s/`. Las condiciones de Telegram lo prohíben: el acceso al contenido de los usuarios es solo para su [uso normal](https://telegram.org/tos/content-licensing), y las de los bots ponen como ejemplo prohibido [extraer el contenido de canales públicos](https://telegram.org/tos/bot-developers) (4.3).

Lo que se puede hacer: una persona ve un producto y lo envía al grupo, con el enlace largo o reenviando el mensaje: con un enlace corto suelto no hay de dónde sacar el nombre y el bot lo apunta para buscarlo. Si reenvía el mensaje entero, el bot toma el producto y, si la dirección no trae el nombre, el nombre corto que aparezca en el mensaje. No usa el resto del texto, el precio ni la foto, y el enlace que se publica es el de Chollista. Conviene elegir producto a producto y no volcar un canal entero: la ley protege las recopilaciones frente a la extracción repetida o sistemática (artículo 133 de la Ley de Propiedad Intelectual).

Para conectar un canal ajeno de forma automática hace falta que su dueño añada el bot.

## Qué se publica sin la API de Amazon

- **Nombre:** el que lleva la dirección de Amazon (`/Botella-de-acero/dp/…`) o, si no lo trae, la línea del mensaje que parezca el nombre de un producto, sin su precio. No se lee la web de Amazon, porque su licencia excluye las herramientas de extracción de datos. De los títulos largos solo se toma el principio. También se entienden frases corrientes («Quiero esta freidora de aire Cecotec»); si lo que queda no es concreto, el bot lo apunta.
- **Categoría:** se deduce de las palabras del nombre; si no hay pistas, «Otros».
- **Marca:** si el nombre lleva una conocida (`src/lib/admin/brands.ts`), la web la enseña sin guardarla. La que se ponga en el panel manda. Ante la duda, por ejemplo «funda para Samsung», no se pone ninguna.
- **Sin precio, foto ni características.** La ficha pide confirmar el modelo en Amazon.

**Lo que no se puede comprobar:** que el nombre corresponda al producto. Se corrige en Productos. Las respuestas que no son un nombre, como «gracias», no se publican ni se contestan. `6"` se escribe «6 pulgadas», porque las comillas se quitan de los nombres.

## Retirar un producto

Pulsar «Desactivar» en `/admin/favoritos`, o archivarlo en `/admin/productos`. Telegram no puede volver a publicarlo.

El filtro «Origen» de `/admin/favoritos` separa lo que llega del grupo y de los canales, y «Más recientes primero» enseña lo último. Desde el Resumen se llega con un clic.

También desde el grupo, quien lo administra puede contestar al mensaje del bot que lleva la ficha:

- `/nombre Freidora de aire Cecotec` corrige el nombre y, si da pistas, la categoría. La dirección de la ficha no cambia.
- `/categoria cocina` lo cambia de sección. Vale una parte del nombre: «hogar», «niños».
- `/quitar` lo archiva. Para volver a ponerlo hay que ir al panel.
- Si el mensaje lleva varios productos, se dice cuál: `/quitar 2`, `/nombre 2 Freidora de aire`.

Solo alcanza a lo que ha añadido el grupo, nunca a la selección propia. Necesitan la migración `0008_corregir_desde_telegram.sql`; sin ella, el bot contesta que no están activadas y lo demás funciona igual.

## Privacidad

De los grupos no se guarda quién escribe ni el texto de los mensajes: solo el número del aviso, para no procesarlo dos veces, y el producto. Con las órdenes de administrador se pregunta a Telegram si quien escribe administra el grupo; la respuesta tampoco se guarda.

## Saber si el bot funciona

`/admin/automatizaciones` enseña qué ha llegado al bot y qué ha contestado, como «Ha llegado al grupo: un enlace» y «Contestado en Telegram: Ya está en Chollista: Tetera de cristal». Si llega algo y no aparece una respuesta, el bot ha callado o ha fallado; los fallos salen en la misma lista. También se anotan «Actualizar la conexión» y el aviso de prueba.

No se copia el mensaje ni lo que se busca, ni se anota la conversación entre personas ni nada de grupos sin autorizar. Del chat privado hay un máximo de 300 notas al día (`src/lib/telegram/journal.ts`), porque puede escribir cualquiera; las de productos que esperan un nombre no cuentan. De los grupos se anota todo: de ahí salen los productos que esperan un nombre.

## Avisos de averías

El bot puede escribir en privado a quienes administran los grupos autorizados cuando algo falla. **Vienen desactivados**: los enciende el propietario en `/admin/fuentes`, donde también se puede enviar uno de prueba. Necesitan la migración `0009_avisos_del_bot.sql`; sin ella, el panel lo dice y lo demás funciona igual.

| Avisa de | Cuándo |
|---|---|
| Mensajes de canales sin procesar | Llevan más de 30 minutos esperando, o han fallado del todo en las últimas 24 horas |
| Enlaces no reconocidos | 3 o más que parecían de Amazon en 24 horas. En Automatizaciones queda el servidor de cada uno, sin el mensaje ni quién lo envió |
| Conexión con Telegram | Hay mensajes que Telegram no consigue entregar, o el bot está conectado a otra dirección |
| Base de datos | No responde en dos intentos seguidos. Como mucho, un aviso cada 12 horas |

- **Agrupados:** un solo mensaje con todo lo que pasa. Lo mismo no se repite en 24 horas, y si aparece algo nuevo se espera al menos 6.
- **Cuándo se comprueba:** al llegar mensajes, como mucho cada 10 minutos, y una vez al día (`/api/telegram/revision`, programada en `vercel.json`). Si no llega ningún mensaje, una avería puede tardar hasta un día en avisarse.
- **A quién:** se pregunta a Telegram en cada envío quién administra el grupo. No se guarda. Telegram solo deja escribir a quien ha abierto antes el chat del bot y ha pulsado «Iniciar».
- **Lo que no puede avisar:** si se cae Vercel entero o el token del bot deja de valer, no hay quien envíe el mensaje. De la web avisa por correo la revisión diaria de GitHub.

## Resumen diario

Por la mañana, el bot puede escribir en el grupo lo nuevo de la web. **Viene desactivado** en todos los grupos: lo enciende y lo apaga el propietario con un botón en `/admin/fuentes`, donde también puede recibir un ejemplo por privado. Necesita la migración `0012_resumen_diario.sql`; sin ella, el panel lo dice y lo demás funciona igual.

- **Qué lleva:** hasta 6 fichas de Chollista, lo más nuevo primero, y cuántas más hay. Nada de precios, descuentos ni plazos: el mensaje se queda en el grupo y no se podrían demostrar.
- **Cuándo:** lo manda la revisión diaria, entre las 9 y las 12 de Madrid, sin sonido. Un mensaje al día como mucho.
- **Con menos de 3 productos nuevos** no escribe: cuentan para el siguiente, hasta una semana.
- **Si Telegram falla** al enviarlo, ese día no se repite y el motivo queda en `/admin/automatizaciones`.

Los [requisitos de participación de Amazon](https://afiliados.amazon.es/help/operating/policies) (apartado 4) permiten Enlaces Especiales en mensajes directos si quien los recibe los ha pedido. El resumen no lleva ninguno, solo enlaces a Chollista, pero sigue la misma idea: va a un grupo al que cada persona entra porque quiere. Conviene decir en la descripción del grupo que el bot manda este resumen, y no añadir a nadie sin preguntarle. El mensaje empieza por «#publicidad», como pide Amazon para las [redes sociales](https://afiliados.amazon.es/help/node/topic/GHQNZAU6669EZS98).

## Normas de Amazon

[Requisitos de participación](https://afiliados.amazon.es/help/operating/policies): no comprar con los enlaces propios, ni pedir, incentivar o permitir que lo hagan amigos, familiares, empleados o socios (6u); no ofrecer nada a cambio de usarlos (6g). El bot no invita a comprar. Sus mensajes enlazan a Chollista, no a Amazon, y no repiten el aviso de afiliado: está en la web (decisión del 27 de diciembre de 2026).

## Ponerlo en marcha

1. Aplicar `supabase/migrations/0007_grupo.sql`. **Antes** de publicar la web: la versión nueva lee una columna que crea esta migración.
2. Publicar la web.
3. En `/admin/fuentes`, pulsar «Actualizar la conexión».
4. Añadir el bot al grupo **como administrador**. Si no lo es, Telegram solo le entrega las órdenes y las respuestas a sus mensajes.
5. En `/admin/fuentes`, abrir el grupo y ponerlo en «Autorizado».
6. Enviar un enlace de prueba. No comprar con él: las compras propias no valen.

Para pararlo: poner el grupo o el canal en pausa en esa misma pantalla.
