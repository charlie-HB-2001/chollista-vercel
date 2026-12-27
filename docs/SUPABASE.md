# Supabase: datos, permisos y migración

**La web y el panel leen y guardan en `chollista-pruebas` (Fráncfort, plan gratuito). Los archivos de `src/data` se conservan como reserva y para las pruebas.**

| Parte | Estado |
|---|---|
| Esquema, permisos y reglas (`supabase/migrations`, 0001 a 0005) | Aplicado en el proyecto de prueba |
| Catálogo | Cargado en el proyecto de prueba: 45 productos con su ASIN, 43 favoritos, 3 chollos y 3 precios, idénticos campo a campo a los de la web el 22/12/2026. |
| Restauración de una copia | Probada entre dos proyectos reales: 102 registros del catálogo idénticos campo a campo. Cuentas y auditoría, solo en local |
| Permisos por rol, en la base de datos | Probados en el proyecto de prueba: 45 comprobaciones |
| Permisos con sesiones reales, a través de la API | Probados en el proyecto de prueba con `npm run check:supabase`: 52 de 53 antes de la migración 0005; fallaba solo el registro público, que ya está cerrado. Con ella, 70 de 70 en local. Falta repetirla en el proyecto real |
| Registro público desactivado | Hecho, comprobado en la API el 23/12/2026 |
| Cuenta del propietario con acceso y variables de Vercel en uso | Hecho el 24/12/2026 |
| Panel (`/admin`) | En uso. Ver [PANEL.md](PANEL.md) |
| Lectura de la web desde Supabase | Hecha: ver [Cómo lee la web](#cómo-lee-la-web) |

## Cómo lee la web

`src/lib/catalog/public.ts` pide cuatro tablas (`categories`, `products`, `favorites` y `deals`) con la clave pública y sin sesión: solo recibe lo que ve cualquiera, nunca `deal_prices` ni notas internas.

- **Cuándo se renueva:** al guardar en el panel, al momento. Un cambio hecho directamente en Supabase tarda hasta una hora, más lo que tarde la siguiente visita.
- **Si Supabase no responde:** la web sigue con la última lectura buena, hasta 30 días.
- **Si además no hay lectura guardada:** enseña Favoritos y fichas de `src/data`, y ningún chollo, porque alguno podría haberse retirado. Queda en los registros como `[catalogo]`.
- **Si falla al desplegar:** el despliegue se detiene y la web se queda en la versión anterior.
- **Sin las variables** (en local, en GitHub y en las vistas previas de Vercel): lee `src/data`.

`src/data` ya no se actualiza con lo que se edita en el panel. La copia buena es la de Supabase: `supabase/consultas/exportar.sql`.

## Dónde está cada dato

| Dato | En los archivos | En Supabase |
|---|---|---|
| Productos | `src/data/products.json` | `products` |
| Categorías | `src/data/categories.ts` | `categories` |
| Grupos del menú (Hogar, etc.) | `src/data/category-groups.ts` | Se quedan en el código: son navegación, no catálogo |
| Favoritos | `src/data/favorites.ts` | `favorites` |
| Chollos y su vigencia | `src/data/deals.ts` | `deals` |
| Precios y verificaciones | `src/data/prices.json` | `deal_prices` |
| Valoración de un chollo | `deals.ts`, en `rating` | `deal_prices`, junto al precio visto a la vez. La web no la muestra |
| Precios de la API de Amazon | Caché de la web, 24 horas como máximo | No se guardan: lo prohíben sus normas |
| Enlaces de afiliado | Se construyen desde el ASIN (`src/lib/amazon.ts`) | Igual. `affiliate_links` queda vacía, para enlaces con seguimiento propio |
| Creadores, canales, mensajes, usuarios y auditoría | No existen | `creators`, `sources`, `source_posts`, `source_events`, `admin_users`, `audit_log` |

Los identificadores de la web (`p-tapo-c200`) se guardan en la columna `app_id`. Las relaciones entre tablas usan `id`, de tipo uuid.

## Tablas

| Tabla | Depende de | Índices, además de la clave |
|---|---|---|
| `categories` | | |
| `products` | `categories` | `app_id`, `slug` y `asin` únicos; categoría |
| `favorites` | `products`, `categories` | `app_id` y producto únicos; categoría |
| `deals` | `products`, `categories`, `source_posts` | `app_id` y mensaje de origen únicos; estado, fecha, producto, categoría |
| `deal_prices` | `products`, `deals` (del mismo producto) | `app_id` único; producto y chollo, por fecha |
| `affiliate_links` | `products` | Un enlace activo por producto y etiqueta |
| `creators` | | |
| `sources` | `creators` | Canal único; creador |
| `source_posts` (cola de revisión) | `sources`, `products` | Mensaje único por canal; estado y fecha; producto |
| `source_events` | `sources` | Aviso único; canal y mensaje |
| `automation_logs` | `sources`, `source_posts` | Fecha, canal y mensaje |
| `admin_users` | `auth.users` | Usuario único |
| `audit_log` | | Fecha |

Ningún borrado arrastra otros registros, salvo quitar una cuenta de `auth.users`, que le retira el acceso al panel.

### Reglas que aplica la base de datos

- Un ASIN o una dirección no se repiten, y sin ASIN el enlace queda pendiente de revisión.
- `verified` exige una comprobación manual con fecha y referencia.
- Los textos públicos no contienen enlaces ni códigos de afiliado.
- Un precio es positivo, en euros, y pertenece al mismo producto que su chollo. No se admiten precios de la API de Amazon ni descuentos guardados.
- Lo publicado tiene fecha de publicación, y un chollo no caduca antes de empezar.
- Un canal no se activa sin creador y sin fecha de autorización.
- Siempre queda un propietario.

## Permisos

Editor y propietario solo lo son si han entrado con el segundo factor (`aal2`). Con la contraseña sola tienen los mismos permisos que una persona cualquiera con sesión.

RLS está activo en todas las tablas. La base de datos aplica estos permisos aunque alguien use la API sin pasar por la web.

| | Público | Con sesión, sin permiso | Editor | Propietario |
|---|---|---|---|---|
| `products`, `favorites`, `deals` | Lee lo publicado, sin columnas internas | Nada | Lee, crea y edita | También borra |
| `categories` | Lee las visibles | Nada | Lee y edita | También crea y borra |
| `deal_prices` | Nada | Nada | Lee y añade | Lee y añade |
| `source_posts` | Nada | Nada | Lee y decide | Lee y decide |
| `sources`, `affiliate_links` | Nada | Nada | Lee | Todo |
| `source_events`, `automation_logs` | Nada | Nada | Lee | Lee |
| `creators`, `admin_users` | Nada | Nada | Nada | Todo |
| `bot_alerts` | Nada | Nada | Nada | Lee y enciende o apaga |
| `audit_log` | Nada | Nada | Nada | Lee |

- El público ve un producto si está activo y, además, está en Favoritos o ha llegado a ser chollo. Es la misma regla que decide qué fichas tiene la web.
- Un chollo caducado, pendiente o rechazado no se ve.
- Nadie cambia desde el panel los identificadores ni las fechas de alta.
- `service_role` y las claves secretas (`sb_secret_…`) se saltan todo esto: Chollista no las usa.

### Funciones

| Función | Quién la ejecuta | Para qué |
|---|---|---|
| `is_admin`, `is_owner` | Personas con sesión | Las usan las políticas. Cada persona solo puede preguntar por sí misma |
| `approve_source_post`, `dismiss_source_post` | Editor y propietario | Decidir en la cola. Usan los permisos de quien las llama |
| `panel_users` | Propietario | Cuentas y su acceso, con el correo |
| `private.listed_products` | Público | Productos publicados, que son los que puede ver. La API no expone el esquema `private` |
| `record_bot_membership`, `ingest_channel_post`, `claim_source_posts`, `send_to_review`, `retry_source_post`, `log_automation`, `products_for_review` | Solo `chollista_automation` | Recibir y analizar mensajes. Ninguna publica |
| `record_audit`, `set_updated_at`, `keep_one_owner` | Nadie: son disparadores | Auditoría, fecha de cambio y último propietario |

`supabase/tests/estructura.sql` falla si una migración futura abre una tabla, una columna o una función por descuido.

## Lo que tiene que hacer el propietario

No pegues ninguna clave ni contraseña en el chat.

1. Crear el proyecto. **Hecho para `chollista-pruebas`.** Para el definitivo, en [supabase.com](https://supabase.com/dashboard):
   - **Región:** una de la Unión Europea, como Fráncfort o París.
   - **Contraseña de la base de datos:** genera una y guárdala en tu gestor de contraseñas.
   - **«Automatically expose new tables»:** desmarcada. Las migraciones ya dan los permisos justos.
   - **Plan:** el gratuito sirve para probar. [Se pausa tras una semana sin uso y no incluye copias automáticas](https://supabase.com/pricing), así que no vale para la web definitiva.
2. En **Authentication → Sign In / Providers**, desactiva que se puedan registrar usuarios nuevos.
3. En **Settings → API Keys**, copia la URL del proyecto y la clave **publishable** (empieza por `sb_publishable_`). En Vercel → Settings → Environment Variables, crea, para **Production**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
4. No copies en Vercel la clave secreta (`sb_secret_…` o `service_role`).
5. Conecta Supabase en claude.ai, en los conectores, y limita el acceso a ese proyecto. Así se aplican las migraciones sin compartir claves. Si prefieres no hacerlo, los archivos se pueden pegar uno a uno en el editor SQL de Supabase, en el orden de abajo.

Supabase [retira las claves antiguas `anon` y `service_role` a principios de 2027](https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys). Por eso la variable prevista ya no es `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

## Plan de migración

Primero en el proyecto de prueba. En el definitivo, solo con la aprobación del propietario.

1. **Copia:** `npm run db:export`. Revisa el catálogo y se detiene si hay duplicados o referencias rotas. Guarda en `catalog-backups/` el archivo `catalogo.json`, su suma de comprobación y `carga.sql`.
2. **Esquema:** aplicar las migraciones de 0001 a 0005, en ese orden y una sola vez. Cada una se aplica entera o no se aplica.
3. **Carga:** ejecutar `carga.sql`. Si un registro no cuadra, no se guarda ninguno. Repetirla no duplica ni sobrescribe.
4. **Comparación:** ejecutar `supabase/consultas/exportar.sql`, guardar el resultado y pasar `npm run db:compare -- archivo.json`. Tiene que decir «Sin diferencias».
5. **Cuentas:** crear en Authentication una cuenta de propietario, una de editor y una sin permiso. Dar los accesos desde el editor SQL:

   ```sql
   insert into admin_users (auth_user_id, role)
   select id, 'owner' from auth.users where email = 'correo-del-propietario';
   ```

6. **Permisos:** `npm run check:supabase`, con las dos variables anteriores y el correo y la contraseña de las tres cuentas en `PRUEBA_PROPIETARIO_EMAIL`, `PRUEBA_PROPIETARIO_PASSWORD`, `PRUEBA_EDITOR_EMAIL`, `PRUEBA_EDITOR_PASSWORD`, `PRUEBA_SIN_PERMISO_EMAIL` y `PRUEBA_SIN_PERMISO_PASSWORD`. Van en `.env.local`, que no se sube a Git. Las cuentas no deben tener segundo factor: la prueba lo da de alta y lo quita.
7. **Avisos:** Supabase → Advisors no debe mostrar errores. Hay tres advertencias aceptadas, porque una persona con sesión puede ejecutar `is_admin`, `is_owner` y `panel_users`: el panel las necesita, las dos primeras solo responden sobre quien pregunta y la tercera rechaza a quien no sea propietario. La protección contra contraseñas filtradas es de los planes de pago.
8. **Restauración:** sacar una copia, restaurarla en una base vacía y volver a comparar ([OPERACIONES.md](OPERACIONES.md#copias-de-seguridad)).
9. **Lectura:** con las dos variables en Vercel, la web lee de ese proyecto al volver a desplegar.

**Volver atrás.** Revertir el cambio que conecta la web devuelve la lectura a los archivos. Quitar las variables también, pero deja el panel sin conexión. Lo editado en el panel desde entonces se recupera con `exportar.sql`.

## Qué se ha probado y qué no

| Prueba | Dónde |
|---|---|
| Migraciones, reglas, permisos, carga repetida, restauración y detección de un ASIN cambiado | `npm run test:db`, en cada cambio que se sube |
| Migraciones con `supabase db push`, y avisos con `supabase db advisors`: ningún error ni advertencia | Supabase en local, PostgreSQL 17 |
| 70 comprobaciones de permisos por la API, con sesiones reales de Auth y segundo factor | Supabase en local |
| Las 53 anteriores a la migración 0005 | Proyecto de prueba real (52: falta cerrar el registro) |
| Copia con `supabase db dump`, base vaciada y restauración, con cuentas y auditoría | Supabase en local |
| Migraciones, carga, comparación por huella de cada tabla y 45 comprobaciones de permisos dentro de una transacción que se deshace | Proyecto de prueba real |
| Copia por la API y restauración en otro proyecto vacío, con comparación campo a campo | Entre dos proyectos reales |
| Registro cerrado | Proyecto de prueba real: sí, desde el 23/12/2026 |

## Con muchos productos

- Supabase entrega como mucho 1000 filas por lectura y no avisa. Toda lectura que pueda pasar de ahí usa `allRows` (`src/lib/all-rows.ts`).
- Las fichas llegadas de Telegram no se preparan al compilar: se generan en su primera visita.
- El buscador lee `/buscador.json`, que se pide al entrar en la caja. No se incluye en las páginas.
- Los precios de Amazon se piden por tandas y ninguna página espera a Amazon (`src/lib/amazon-prices.ts`). Al añadir un producto solo se pregunta por él. Con el límite inicial de Amazon (8640 peticiones al día, de 10 productos cada una) se pueden renovar cada hora hasta unos 3600 productos: con más, subir `REFRESH_AFTER`.
