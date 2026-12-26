# Panel de administración

**Está en `/admin` y guarda en Supabase, de donde también lee la web pública: lo que se guarda se ve en la web en la siguiente visita.** Cómo se leen los datos: [SUPABASE.md](SUPABASE.md#cómo-lee-la-web).

Qué se ve en la web:

- **Producto:** si está activo y, además, está en Favoritos o ha sido chollo.
- **Favorito:** si está activado.
- **Chollo:** si está publicado y no ha pasado su fecha de fin.
- **Categoría:** si está visible. Al ocultarla desaparecen sus productos, favoritos y chollos.
- **Precio anotado:** no se ve. Con enlaces de afiliado, Amazon solo permite enseñar precios obtenidos de su API.

## Pantallas

| Pantalla | Dirección | Para qué |
|---|---|---|
| Resumen | `/admin` | Lo pendiente para hoy y lo que puede esperar, recuentos, productos nuevos de hoy, de ayer o de la semana, y últimos errores |
| Buscar | `/admin/buscar` | Productos y chollos a la vez, desde la barra de cualquier pantalla. Un enlace de Amazon o un ASIN abre su producto |
| Preparar enlaces | `/admin/preparar` | Pegar muchos enlaces de Amazon de una vez, copiarlos con la etiqueta propia y publicarlos en Favoritos |
| Cola de revisión | `/admin/revision` | Ver mensaje, canal, fecha, versiones y motivos. Aprobar, aprobar en pausa, rechazar o retirar |
| Productos | `/admin/productos` | Buscar, filtrar, crear, editar, verificar el enlace o marcarlo como no verificado |
| Editar varios productos | `/admin/productos/varios` | Corregir nombre, marca, categoría, estado, descripción y palabras clave de hasta 50 productos y guardarlo todo de una vez |
| Completar fichas | `/admin/completar` | Qué le falta a cada producto y cuáles parecen repetidos |
| Favoritos | `/admin/favoritos` | Añadir, activar, desactivar, ordenar y destacar. Filtra por origen (panel, grupo o canal) y por los más recientes |
| Ordenar Favoritos | `/admin/favoritos/ordenar` | Subir y bajar los de cada categoría y elegir cuáles pueden salir en la portada, sin escribir números |
| Chollos | `/admin/chollos` | Crear, editar, publicar, pausar, caducar, retirar y anotar precios. El filtro «Fecha de fin» busca los publicados sin fecha, los que terminan en 24 horas y los que ya han terminado |
| Pulsaciones | `/admin/pulsaciones` | Cuántas veces se ha pulsado «Ver en Amazon», por día, por producto y por página: hoy, 7 días o 30 días |
| Mensaje para grupos | `/admin/mensaje` | Escribir un texto con varios productos para pegarlo en un grupo o en un canal |
| Categorías | `/admin/categorias` | Nombre, texto, orden y visibilidad |
| Creadores y canales | `/admin/fuentes` | Permiso escrito, autorizar, pausar y revocar |
| Enlaces de afiliado | `/admin/enlaces` | Ver la dirección de cada producto y registrarla |
| Automatizaciones | `/admin/automatizaciones` | Últimas ejecuciones y fallos |
| Ayuda | `/admin/ayuda` | Guía corta para usar el panel, sin tecnicismos. Si cambia una pantalla, hay que cambiarla también |
| Auditoría | `/admin/auditoria` | Quién ha cambiado qué, y deshacer cambios. También al pie de cada ficha. Solo propietario |
| Accesos | `/admin/accesos` | Dar o quitar acceso y cambiar el papel. Solo propietario |
| Configuración | `/admin/configuracion` | Qué está conectado, sin valores de claves. Solo propietario |

### Pulsaciones en «Ver en Amazon»

Cuando alguien pulsa un enlace a Amazon, el navegador avisa a `/api/pulsaciones` del producto y de la página, y la base de datos suma una al total de ese día. No se guarda nada más: ni quién, ni la hora, ni la IP, ni lo que buscaba. La página de privacidad lo explica; si cambia lo que se guarda, hay que cambiarla también.

- **En las fichas** se distingue si se pulsa el producto de la ficha o uno de los parecidos de debajo, sin anotar en qué ficha estaba. Una página nueva con enlaces a Amazon hay que añadirla a `src/lib/clicks.ts`: si no, no cuenta.
- **Ponerlo en marcha:** aplicar `supabase/migrations/0010_pulsaciones.sql` **antes** de publicar la web. Usa la conexión del bot (`AUTOMATION_DATABASE_URL`). Sin ella no cuenta nada, y los enlaces funcionan igual.
- **No son ventas.** Las ventas solo se ven en la cuenta de Afiliados.
- **Es orientativo.** Cuenta también las pulsaciones propias, y no las de quien abre el enlace con el botón derecho o bloquea estos avisos. Alguien podría inflarlo a propósito.
- Las copias de prueba de Vercel no cuentan.

### De las ofertas del día a Favoritos

En «Preparar enlaces» se pegan hasta 50 enlaces de Amazon España, largos o cortos, con texto alrededor o sin él. En el ordenador también se pueden arrastrar desde la página de Amazon. El panel quita los repetidos y la etiqueta de afiliado que traigan, y pone la propia. Después se copian, uno a uno o todos, o se publican en Favoritos los marcados.

- **Elige siempre una persona.** El panel no abre ni lee Amazon, ni la página de ofertas ni las fichas: la [licencia de Afiliados](https://afiliados.amazon.es/help/operating/policies) excluye los robots y las herramientas de extracción de datos, y no admite los enlaces en extensiones del navegador (requisito 5). De un enlace corto solo se lee a qué dirección lleva.
- **Nombre:** sale de la dirección o del texto que acompaña al enlace. Si no hay ninguno que valga, se escribe. Pasa los mismos filtros que en [Telegram](GRUPO.md#filtros).
- **Marca:** se propone si se reconoce en el nombre. Se puede corregir o dejar vacía.
- **Parecidos:** si un producto nuevo tiene casi el mismo nombre que otro del catálogo o de la misma lista, lo avisa antes de publicarlo. Usa la misma comparación que «Posibles duplicados».
- **Después de publicar**, «Completar sus fichas» abre esos productos en «Editar varios» y «Preparar un mensaje» los lleva a «Mensaje para grupos».
- **Sin precio ni foto**, igual que lo que llega por Telegram. No crea chollos.
- Un producto retirado, en borrador o con el enlace sin comprobar no se publica desde aquí: se cambia en su ficha.
- Los enlaces copiados son para la web y para los canales dados de alta en la cuenta de Afiliados.
- Lo pegado se conserva en la pestaña hasta vaciarlo, para poder ir y volver de la aplicación de Amazon en el móvil.

### Editar muchos productos a la vez

En «Productos», «Editar varios» abre la misma lista, con los mismos filtros, y cada campo se corrige ahí mismo. También se pueden marcar varios y ponerles la misma categoría o el mismo estado; «La que sugiere el nombre» usa las mismas palabras que la [publicación automática](GRUPO.md).

- Solo se envían los campos que han cambiado. Si alguno no vale, no se guarda ninguno y se señala cuál.
- Si otra persona ha cambiado un producto mientras tanto, ese no se guarda y los demás sí.
- Si el nombre lleva una marca conocida, o palabras de una categoría, y ese dato falta, se ofrece rellenarlo en todos a la vez. Se revisa antes de guardar. Las marcas salen del catálogo y de una lista corta (`src/lib/admin/brands.ts`); «para Garmin» o «compatible con Samsung» no cuentan.
- El cambio de categoría pasa también a su Favorito y a sus chollos, igual que en la ficha.
- Al salir con cambios sin guardar, pregunta antes.

### Fichas incompletas y productos repetidos

«Completar fichas» cuenta los productos sin comprobar, con la descripción automática, en «Otros», sin marca o sin palabras clave. Cada fila abre esos productos en «Editar varios». El mismo filtro, «Ficha», está en «Productos». Lo archivado y lo descartado no cuenta. «Empieza por estas» enseña las diez incompletas con más [pulsaciones](#pulsaciones-en-ver-en-amazon) en los últimos 30 días; solo sale si hay alguna.

Los posibles duplicados salen de comparar nombres, no de mirar Amazon: dos ASIN distintos con casi las mismas palabras y las mismas cifras. Decide una persona:

- **Archivar este:** deja de verse en la web y Telegram no puede volver a publicarlo. Se recupera cambiando su estado en la ficha.
- **Son distintos:** se anota «Distinto de …» en las notas internas del primero y la pareja no vuelve a salir. Borrar esa línea lo deshace.

### Lo que ha entrado hoy

El resumen enseña los productos nuevos de hoy, de ayer o de los últimos 7 días (en hora de Madrid), de dónde ha venido cada uno y qué le falta. «Desactivar» lo quita de Favoritos sin salir de ahí, y Telegram no puede volver a publicarlo. «Corregirlos a la vez» los abre en «Editar varios». El mismo filtro, «Alta», está en «Productos».

### Buscar desde cualquier pantalla

El buscador de la barra superior (la lupa, en el móvil) mira a la vez en productos y chollos. Si se pega un enlace de Amazon España, largo o corto, o un ASIN, se abre directamente su producto. Si no está en el catálogo, ofrece llevarlo a «Preparar enlaces». De un enlace corto solo se lee a qué dirección lleva: Amazon no se abre.

### Instalar el panel en el móvil y usar «Compartir»

El panel se instala aparte de la web. En Android, con Chrome: abrir `/admin`, menú, «Añadir a pantalla de inicio», «Instalar». Desde entonces «Panel Chollista» sale en el menú «Compartir» de cualquier aplicación. Al compartir un producto desde Amazon se abre «Preparar enlaces» con ese producto ya preparado, y solo falta revisar el nombre y publicarlo. No se publica nada solo.

- El iPhone deja instalarlo, pero [no permite que una web aparezca en «Compartir»](https://caniuse.com/mdn-manifests_webapp_share_target): allí se copia el enlace y se pulsa «Pegar».
- Lo compartido se va sumando a la lista de la pestaña hasta pulsar «Vaciar».
- Si la sesión ha caducado, después de entrar se vuelve a la página que se había pedido, con el enlace. Pasa igual al abrir cualquier dirección del panel sin sesión.
- El archivo es `public/panel.webmanifest`. Está fuera de `/admin` porque el navegador lo pide sin la sesión.

### Deshacer cambios

En «Auditoría» y al pie de cada ficha, el propietario marca uno o varios cambios (hasta 50) y los deshace a la vez. Sirve, por ejemplo, si se ha puesto la categoría equivocada a muchos productos.

- Se pueden deshacer las correcciones de textos, categoría, estado, orden y visibilidad de productos, Favoritos, chollos y categorías. Lo que no tiene casilla no se deshace desde aquí: altas, borrados, ASIN, verificación del enlace, canales y accesos.
- Un chollo pausado o retirado vuelve a publicarse solo si su producto está activo, su enlace está comprobado, la fecha no ha pasado y su creador no ha retirado el mensaje.
- Si un campo se ha vuelto a cambiar después, ese registro no se toca y se avisa.
- Deshacer también queda anotado en la auditoría, así que se puede deshacer a su vez.

### Cambiar los marcados

En «Chollos» y «Favoritos», al marcar filas aparece abajo una barra para cambiarlas a la vez: fecha de fin y estado en los chollos; activar, desactivar y destacar en los Favoritos.

- Para publicar un chollo valen las mismas normas que en su ficha: producto activo, enlace verificado y fecha sin pasar. Si se elige también una fecha nueva, cuenta la nueva.
- El que no se pueda cambiar se queda marcado con el motivo en su fila. Los demás se guardan.
- Cada cambio sale en la auditoría por separado y se puede deshacer allí.

### Un mensaje con varios productos

«Mensaje para grupos» escribe un texto con los productos marcados en «Favoritos» o «Chollos», o con lo que ha entrado hoy, ayer o en 7 días. Se copia, se abre en WhatsApp o se comparte desde el móvil.

- Lleva a las fichas de Chollista, no a Amazon, y no dice precios.
- Solo entra lo que se ve en la web en ese momento, hasta 15 productos.
- No envía nada: lo manda una persona. Los retoques no se guardan.

### Con miles de productos

Al elegir un producto en «Crear chollo», «Cola de revisión» y «Favoritos» se puede escribir parte del nombre o el ASIN. La lista enseña como mucho 100; si solo queda uno, se elige solo.

Medido el 2026-12-25 con 3000 productos en una base de datos local: las pantallas principales del panel responden en unos 0,3 segundos como mucho.

### De un mensaje a un chollo

1. Al abrir un mensaje, la lista de productos empieza por los que enlaza o, si no se reconoce ninguno, por los que comparten palabras con el texto. Es una ayuda: no se elige ninguno por su cuenta.
2. Si no está en el catálogo, «Crea su ficha a partir de este mensaje» abre el alta con el ASIN del enlace ya puesto y el mensaje a la vista. Si el enlace está acortado (`amzn.to`, `amzlink.to`, `bit.ly`) y su producto ya está en el catálogo, llega elegido. Si no, pulsa antes «Averiguar a qué producto llevan».
3. En la ficha nueva se comprueba el enlace y se activa el producto en el mismo paso. «Volver al mensaje» lo deja ya elegido.
4. Si el mensaje dice hasta cuándo dura («hasta el 26/12», «solo hoy»), se ofrece esa fecha como atajo. Hay que pulsarla: no se rellena sola.
5. Si el producto elegido ya tiene un chollo publicado, se avisa para no repetirlo.
6. Si el mensaje dice que la oferta se ha acabado («AGOTADO», «ya no está disponible»), se señala en la cola y al abrirlo. Al editar un mensaje, su chollo deja de verse solo hasta que alguien lo revise.
7. Con un producto sin activar o sin comprobar solo se puede «Aprobar en pausa».
8. Lo que no es una oferta (un saludo, un sorteo) se rechaza desde la propia lista, sin abrirlo. Si el mensaje ya tiene un chollo, hay que abrirlo, porque rechazarlo también retira el chollo.

### De un mensaje pegado a un chollo

Sirve mientras el bot no está conectado, o para una oferta que has visto en otro sitio. En «Crear chollo» se pega el mensaje entero, o solo el enlace de Amazon:

- Si el producto está en el catálogo, sale ya elegido, y la fecha de fin que diga el mensaje se ofrece como atajo.
- Si no está, se abre «Añadir producto» con el ASIN puesto.
- Si no hay enlace, la lista empieza por los productos parecidos al texto.

El texto pegado no se guarda ni pasa al chollo: hay que redactarlo.

## Permisos

| | Público | Con sesión, sin permiso | Editor | Propietario |
|---|---|---|---|---|
| Productos, Favoritos y Chollos | Lee lo publicado | Nada en el panel | Crea y edita | Crea, edita y borra |
| Categorías | Lee las visibles | No | Edita nombre, texto y orden | Crea, edita y borra |
| Notas internas, borradores e historial de precios | No | No | Sí | Sí |
| Cola de revisión | No | No | Decide | Decide |
| Canales y registros | No | No | Lee | Edita canales, lee registros |
| Creadores, accesos y auditoría | No | No | No | Sí |
| Enlaces de afiliado | No | No | Lee | Registra y archiva |

La auditoría no se puede modificar ni borrar desde el panel. El historial de precios admite registros nuevos, pero no correcciones.

Para retirar algo se cambia su estado. Borrar queda para el propietario, y la base de datos lo impide si el producto está en Favoritos, tiene chollos o tiene precios. Nadie puede quitar al último propietario. Para saber si la persona es propietaria, el panel llama a la función `is_owner`.

## Cómo está protegido

1. **`src/proxy.ts`** renueva la sesión y manda a `/admin/entrar` a quien no la tiene, o a `/admin/verificacion` a quien le falta el segundo factor.
2. **Cada página** llama a `requirePanel()` antes de leer nada. Las del propietario, a `requirePanel("owner")`.
3. **Cada acción** pasa por `run()` (`src/lib/admin/action.ts`), que comprueba sesión y papel y valida los datos. Una acción se puede llamar sin abrir la página, por eso se comprueba otra vez.
4. **La base de datos** decide al final: las consultas usan la sesión de la persona y RLS. El panel nunca usa `service_role`. Los permisos exigen el segundo factor (migración 0005), así que una contraseña robada no sirve ni llamando directamente a la API.

Además:

- Las cookies de la sesión son `HttpOnly`, `Secure` y `SameSite=Lax`, y solo se envían a `/admin`.
- `/admin` lleva `noindex` y `no-store`, y no está en el sitemap ni se enlaza desde la web.
- Si dos personas editan lo mismo, la segunda recibe un aviso y no pisa el cambio de la primera.
- Los enlaces de los mensajes y los de afiliado se muestran como texto. Para comprobar una ficha se abre sin etiqueta.
- Cambiar un ASIN deja su enlace sin verificar. Un enlace de afiliado no se puede escribir a mano.
- La cola se aprueba con `approve_source_post`: crea el chollo y saca el mensaje de la cola, o no hace nada. Se niega si el creador lo ha editado mientras tanto o si su canal no está autorizado.

## Compartir un chollo en Telegram

La ficha de un chollo publicado da un texto listo para pegar, sin precio y marcado como publicidad. El primero enlaza con la ficha en Chollista. El segundo lleva el enlace de afiliado y la declaración literal: Amazon exige que el canal esté dado de alta en la cuenta de Afiliados antes de poner enlaces en él. Nada se envía solo.

## Primera entrada del propietario

1. En Vercel, crear `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` en **Production** y volver a desplegar. Sin ellas, `/admin` dice «Panel sin conectar» y la web lee los archivos de `src/data`.
2. En Supabase, Authentication, Users, «Add user», «Create new user»: su correo, una contraseña nueva y «Auto Confirm User».
3. En el editor SQL de Supabase, darle el papel de propietario:

   ```sql
   insert into admin_users (auth_user_id, role)
   select id, 'owner' from auth.users where email = 'correo-del-propietario';
   ```

4. Entrar en `/admin` y escanear el código QR con una aplicación de códigos.

Las demás cuentas se crean igual (paso 2) y el acceso se les da desde la pantalla Accesos.

**Si alguien pierde el móvil:** en Supabase, Authentication, Users, abrir su cuenta y quitarle el segundo factor. En la siguiente entrada configura uno nuevo. Conviene que haya dos propietarios.

## Límites

- Las cuentas se crean en Supabase, no en el panel: hacerlo desde aquí obligaría a usar la clave secreta.
- Los listados se filtran después de leerlos, para buscar sin tildes. La API devuelve 1.000 registros como máximo: antes de llegar ahí habrá que filtrar en la base de datos.
- Una categoría nueva sale en las fichas y en Favoritos con un icono genérico. Para que tenga sitio en el menú hay que añadirla a un grupo en `src/data/category-groups.ts`.
- Las fotos de los productos no se editan todavía.
- Telegram está construido pero sin conectar: la cola está vacía hasta poner las claves y pulsar «Conectar el bot» en «Creadores y canales» ([pasos](AUTOMATIZACION.md#conectarlo)).
