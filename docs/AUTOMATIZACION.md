# Automatización de Telegram

**Estado: sin conectar. No hay bot, webhook ni n8n.** El [panel](PANEL.md) y su cola de revisión existen, y el proyecto de prueba de Supabase también. La lectura de mensajes y las reglas de revisión están escritas y probadas con avisos inventados; el esquema se ha probado en un PostgreSQL local.

## Cómo funcionará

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
| Webhook y flujos de n8n | Sin construir |

## Cuándo se podrá publicar sin revisión

`reviewPost` solo devuelve `publish` si se cumple todo a la vez:

- El canal está activo y el propietario le ha dado permiso para publicar solo (`auto_publish`, desactivado por defecto).
- El mensaje no es un reenvío y todos sus enlaces son fichas de amazon.es del mismo producto.
- El producto ya existe, está activo y su enlace está verificado.
- Amazon ha dado un precio hace menos de 24 horas y el producto está disponible.

Hoy es imposible, porque falta la API de Amazon. Además, la base de datos **no tiene ninguna función que permita publicar a la automatización**: habrá que añadirla en una migración propia cuando la revisión manual lleve un tiempo funcionando bien.

Los enlaces acortados (`amzn.to`, `amzlink.to`) no se siguen: van a revisión.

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

Se recomienda una ruta propia en la web (`/api/telegram`) en lugar del Telegram Trigger de n8n, para que el secreto, los límites y la prevención de duplicados se prueben con el resto del código. Al construirla:

- `setWebhook` con `secret_token` (de 1 a 256 caracteres: letras, números, `_` y `-`) y `allowed_updates` con los tres tipos de `ALLOWED_UPDATES`.
- Comprobar la cabecera `X-Telegram-Bot-Api-Secret-Token` en tiempo constante antes de leer el cuerpo. Si no coincide, responder 401.
- Rechazar cuerpos de más de 256 KB.
- Responder 200 a lo que se ignora o ya se ha recibido. Responder 500 solo si no se ha podido guardar, para que Telegram lo reintente.
- Telegram conserva los avisos sin entregar 24 horas como máximo: una caída más larga pierde mensajes.
- Un bot solo admite un webhook. Para probar hace falta **otro bot y otra base de datos**.

## Flujos de n8n

| Flujo | Se inicia | Qué hace | Funciones que usa |
|---|---|---|---|
| Recepción | Webhook de la web, no n8n | Guarda el aviso | `ingest_channel_post`, `record_bot_membership` |
| Validación | Cada minuto | Reserva mensajes, los analiza y los manda a revisión | `claim_source_posts`, `send_to_review`, `retry_source_post` |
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
