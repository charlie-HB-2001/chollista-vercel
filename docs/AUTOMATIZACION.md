# Automatización de Telegram

**Estado: construido y sin conectar.** La web sabe recibir mensajes, guardarlos y dejarlos en la cola de revisión. Se ha probado con avisos inventados y un Supabase local, no con mensajes reales. Falta poner las claves, aplicar la migración `0006` y conectar el bot. n8n no está conectado ni hace falta para recibir.

Nada de un canal se publica solo: todo mensaje espera a una persona. La única excepción son los productos que se piden en un grupo autorizado: ver [GRUPO.md](GRUPO.md).

## Cómo funciona

1. El creador firma el permiso y añade el bot a su canal como administrador, sin más permisos que los imprescindibles.
2. Telegram avisa de que el bot ha entrado (`my_chat_member`). El canal queda registrado como **pendiente**: todavía no se guarda ningún mensaje.
3. El propietario lo revisa en el panel, lo asocia al creador y lo activa. La base de datos no permite activar un canal sin creador ni fecha de autorización.
4. Cada mensaje llega al webhook, se comprueba el secreto y se guarda una sola vez.
5. Se buscan enlaces y ASIN, y se compara con el catálogo.
6. El mensaje pasa a la cola de revisión con sus motivos.
7. Una persona lo aprueba, corrige o rechaza en el panel.

| Pieza | Dónde está |
|---|---|
| Lectura y validación de avisos | `src/lib/telegram/update.ts` |
| Decisión: publicar, revisar o descartar | `src/lib/telegram/review.ts` |
| Tablas, cola, permisos y funciones | `supabase/migrations/0003_permisos_y_automatizacion.sql` |
| Cola de revisión | `/admin/revision` |
| Webhook | `src/app/api/telegram/route.ts` y `src/lib/telegram/webhook.ts` |
| Análisis de lo recibido | `src/lib/telegram/process.ts` |
| Acceso restringido a la base de datos | `src/lib/telegram/queue.ts` y `supabase/migrations/0006_telegram.sql` |
| Conectar, desconectar y comprobar el bot | `/admin/fuentes` (`src/lib/telegram/bot.ts` y `src/lib/telegram/diagnosis.ts`) |
| Flujos de n8n | Sin construir |

## Cuándo se podrá publicar sin revisión

`reviewPost` solo devuelve `publish` si se cumple todo a la vez:

- El canal está activo y el propietario le ha dado permiso para publicar solo (`auto_publish`, desactivado por defecto).
- El mensaje no es un reenvío y todos sus enlaces son fichas de amazon.es del mismo producto.
- El producto ya existe, está activo y su enlace está verificado.
- Amazon ha dado un precio hace menos de 24 horas y el producto está disponible.

Hoy es imposible, porque falta la API de Amazon. Además, la base de datos **no tiene ninguna función que permita publicar a la automatización**: habrá que añadirla en una migración propia cuando la revisión manual lleve un tiempo funcionando bien.

Al analizar un mensaje, la web pregunta a los acortadores conocidos (`amzn.to`, `amzn.eu`, `a.co`, `amzlink.to`, `bit.ly`) y lee la dirección a la que redirigen, sin abrir Amazon (`src/lib/telegram/short-links.ts`). Si el producto está en el catálogo, el mensaje llega a la cola con él ya elegido. El mensaje guardado conserva sus enlaces originales y va igualmente a revisión. Si un enlace no se averigua o el producto es nuevo, quien revisa puede pulsar «Averiguar a qué producto llevan».

## Ediciones y eliminaciones

| Caso | Qué ocurre |
|---|---|
| Telegram repite un aviso | Se reconoce y se ignora |
| El creador edita texto o enlaces | Se actualiza el mismo mensaje y vuelve a la cola. Si ya había un chollo publicado, se retira hasta revisarlo |
| Llega tarde una edición antigua | Se guarda en el historial, pero no cambia el mensaje |
| El creador borra un mensaje | **Telegram no lo comunica**: la documentación de la [Bot API](https://core.telegram.org/bots/api) solo recoge avisos de borrado para cuentas de empresa. Hay que pedir al creador que edite el mensaje antes de borrarlo («AGOTADO», por ejemplo) o que avise, y retirarlo desde el panel (estado `removed`) |
| El bot sale del canal | El canal queda revocado y no se aceptan más mensajes. Volver a añadirlo no lo reactiva |

Un mensaje solo puede dar lugar a un chollo; lo garantiza un índice único.

## Webhook

La ruta `/api/telegram` de la web recibe los avisos. Sin configurar, responde 404.

- Comprueba la cabecera `X-Telegram-Bot-Api-Secret-Token` en tiempo constante antes de leer el cuerpo. Si no coincide, responde 401.
- Rechaza cuerpos de más de 256 KB.
- Responde 200 a lo que guarda, ignora o ya había recibido. Responde 500 solo si no ha podido guardar, para que Telegram lo reintente.
- Analiza el mensaje después de responder. Si falla, lo vuelve a intentar con el siguiente aviso que llegue, pasada la espera.
- Las fotos no se guardan ni se descargan. Del pie de foto se leen el texto y los enlaces.
- Telegram conserva los avisos sin entregar 24 horas como máximo: una caída más larga pierde mensajes.
- Un bot solo admite un webhook: conectarlo a otra dirección lo desconecta de esta.

### Conectarlo

1. Aplicar `supabase/migrations/0006_telegram.sql`.
2. Crear en el editor SQL de Supabase el usuario de la web, con una contraseña de letras y números que solo se guarda en Vercel:

   ```sql
   create role chollista_web login password 'LA_CONTRASEÑA' in role chollista_automation connection limit 10;
   alter role chollista_web set statement_timeout = '10s';
   ```

3. Poner en Vercel, solo en Production y como Sensitive:
   - `TELEGRAM_BOT_TOKEN`: la clave que da @BotFather.
   - `TELEGRAM_WEBHOOK_SECRET`: entre 32 y 256 letras, números, `_` o `-`, al azar.
   - `AUTOMATION_DATABASE_URL`: la dirección «Transaction pooler» de Supabase (puerto 6543), cambiando `postgres.` por `chollista_web.` y con la contraseña anterior.
4. Volver a desplegar y pulsar «Conectar el bot» en `/admin/fuentes`.
5. Añadir el bot como administrador del canal. Aparece como «Sin autorizar»: hay que asignarle un creador con el permiso anotado y activarlo.

Si algo falla, `/admin/fuentes` dice qué hay que corregir en «Base de datos», y el Resumen avisa al propietario. La comprobación se conecta y mira los permisos, sin escribir nada:

| Lo que dice el panel | Qué hacer |
|---|---|
| Al usuario le falta el identificador del proyecto | En la dirección, el usuario es `chollista_web.` seguido del identificador, no solo `chollista_web` |
| Supabase rechaza la contraseña | Ponerle otra con `alter role chollista_web password '…'` y usar esa misma en Vercel |
| Supabase ha bloqueado la conexión | Demasiados intentos con la contraseña mala. Corregirla y esperar unos minutos |
| Es la conexión directa | Copiar la dirección «Transaction pooler» |
| Falta aplicar la migración 0006 | Paso 1 |

Tras cambiar una variable en Vercel hay que volver a desplegar.

Para cortar la recepción: «Desconectar» en esa misma pantalla, o pausar solo un canal. Si la clave del bot se filtra, `/revoke` en @BotFather y cambiarla en Vercel.

## Flujos de n8n

| Flujo | Se inicia | Qué hace | Funciones que usa |
|---|---|---|---|
| Recepción | Webhook de la web, no n8n | Guarda el aviso | `ingest_channel_post`, `record_bot_membership` |
| Validación | Tras cada aviso, en la web | Reserva mensajes, los analiza y los manda a revisión | `claim_source_posts`, `send_to_review`, `retry_source_post` |
| Revisión | Cada mañana | Avisa de cuántos mensajes esperan | Falta por crear |
| Publicación | Desactivado | Requiere la migración descrita arriba | Ninguna |
| Errores | Error Trigger de n8n | Registra el fallo y avisa al propietario | `log_automation` |

- **Reintentos:** la base de datos espera 1, 2, 4 y 8 minutos, y al quinto intento marca el mensaje como fallido. No hace falta activar además los reintentos de n8n.
- **Sin duplicados:** dos ejecuciones simultáneas no pueden reservar el mismo mensaje. Si una se corta, el mensaje se libera a los 5 minutos.
- **Pausar un canal:** al cambiar su estado a `paused` o `revoked` deja de recibir y de procesar. El historial se conserva.
- **Credenciales:** n8n se conecta con un usuario propio que hereda de `chollista_automation`. Ese rol no puede leer ni escribir tablas, solo ejecutar estas funciones. Nunca debe usar `service_role`.
- **Registros:** no guardar en n8n el contenido de las ejecuciones correctas. `log_automation` oculta los tokens de Telegram que aparezcan en un error.
- **Alertas:** el flujo de errores se elige en los ajustes de cada flujo ([documentación](https://docs.n8n.io/build/flow-logic/handle-errors-gracefully)).

## Permiso del creador

Que el bot reciba un mensaje no da derecho a republicarlo. Antes de activar un canal hay que tener por escrito:

- Quién autoriza, qué canal y desde cuándo.
- Si se pueden republicar sus textos, sus imágenes o ninguno de los dos (`can_republish_text`, `can_republish_images`). Por defecto, ninguno: solo se usa la identidad del producto y la descripción se redacta aparte.
- Que los enlaces se sustituyen por los de Chollista y que las comisiones son de Chollista, o el reparto acordado.
- Cómo aparece citado el canal, si aparece.
- Que puede retirar el permiso cuando quiera, y qué pasa entonces con lo publicado.

En `agreement_reference` se guarda dónde está el documento, no el documento. El correo del creador solo lo ve el propietario, y la firma del autor de cada mensaje no se guarda.

## Orden para activarlo

1. Supabase conectado y catálogo migrado.
2. Panel con inicio de sesión y cola de revisión.
3. Bot y canal de prueba, sin creadores reales.
4. Un creador con permiso firmado y todo a revisión.
5. Publicación automática, solo con la API de Amazon y tras un periodo de prueba.
