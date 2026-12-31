# Publicar, vigilar y recuperar la web

## Variables de entorno

Se definen en Vercel (Settings → Environment Variables), nunca en el repositorio. Las que empiezan por `NEXT_PUBLIC_` acaban en el navegador: no pueden contener secretos.

| Variable | Secreta | Estado |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | No | Necesaria al conectar un dominio propio |
| `GOOGLE_SITE_VERIFICATION` | No | Opcional: para [Google Search Console](#google-search-console) |
| `NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG` | No | Opcional: por defecto se usa la de Chollista |
| `ADS_ENABLED` | No | Opcional: con `no`, quita el hueco de anuncios de toda la web ([PUBLICIDAD.md](PUBLICIDAD.md)) |
| `LEGAL_OWNER_NAME`, `LEGAL_OWNER_NIF`, `LEGAL_OWNER_ADDRESS`, `LEGAL_CONTACT_EMAIL` | No, pero son datos personales | **Necesarias para el lanzamiento** |
| `AMAZON_CREATORS_CREDENTIAL_ID` | Sí | Cuando Amazon dé acceso a la API |
| `AMAZON_CREATORS_CREDENTIAL_SECRET` | Sí | Cuando Amazon dé acceso a la API |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | No: las protegen los permisos de la base de datos | Las usan el panel ([guía](PANEL.md)) y el catálogo de la web ([guía](SUPABASE.md#cómo-lee-la-web)) |
| `AUTOMATION_DATABASE_URL` | Sí | Recibir mensajes de Telegram. Usuario con el rol `chollista_automation` |
| `TELEGRAM_WEBHOOK_SECRET` | Sí | Reconocer los avisos de Telegram |
| `TELEGRAM_BOT_TOKEN` | Sí | Conectar y desconectar el bot desde el panel |

Si una clave se filtra: revocarla donde se creó, crear otra, cambiarla en Vercel y volver a desplegar. Borrarla del repositorio no basta.

## Antes de publicar

```bash
npm ci
npm run verify                                   # estilo, tipos, pruebas y compilación
npm run test:e2e                                 # Chromium (GitHub prueba además Firefox y Safari); la primera vez: npx playwright install chromium
npm start                                        # en otra terminal
npm run check:site -- http://localhost:3000
npm run test:db                                  # necesita un PostgreSQL local con pg_dump
npm run test:panel                               # necesita Docker y psql. Levanta un Supabase local: no toca el real
```

GitHub ejecuta lo mismo en cada cambio que se sube, en cualquier rama (`.github/workflows/comprobaciones.yml`). La del panel (`panel`) no es obligatoria para publicar: depende de descargar Supabase. Si sale en rojo, hay que mirarla antes.

### Qué impide publicar un cambio con errores

| Barrera | Qué frena | Estado |
|---|---|---|
| Vercel compila con `npm run verify` (`vercel.json`) | Errores de estilo, tipos, pruebas unitarias o compilación: el despliegue falla y la web se queda en la versión anterior | Actúa al publicar `main` y en las ramas `vista-*` |
| Regla de `main` en GitHub (`.github/regla-main.json`) | Además, lo que Vercel no puede ejecutar: pruebas de navegador, permisos de la base de datos y revisión de enlaces. Exige `listo-para-publicar`, e impide borrar `main` o reescribir su historial | **La activa el propietario** |

Para activar la regla en cada repositorio: Settings → Rules → Rulesets → New ruleset → Import a ruleset, elegir `.github/regla-main.json` y pulsar Create. Desde entonces, un cambio solo entra en `main` si ese mismo commit ya ha pasado las comprobaciones en su rama. Se puede desactivar en el mismo sitio.

Fuera de estas comprobaciones queda `npm run check:supabase`: necesita el proyecto real y cuentas de prueba. Las reglas de permisos sí se prueban siempre, en un PostgreSQL vacío.

1. Subir el cambio a una rama de `chollista-vercel`. Vercel solo crea una vista previa si el nombre de la rama empieza por `vista-` (`vercel.json`): el plan gratuito admite 100 despliegues al día, contando las vistas previas, y al agotarlos tampoco se puede publicar.
2. Si cambia lo que se ve, abrir la vista previa en móvil, tablet y escritorio, y probar buscador, filtros y un enlace a Amazon.
3. Revisar `/aviso-legal`, `/privacidad`, `/transparencia` y el pie de página.
4. Pasar la rama a `main`.
5. `npm run check:site -- https://chollista-vercel.vercel.app`

**Deshacer:** en Vercel → Deployments, elegir el despliegue anterior y pulsar Instant Rollback. Después, revertir el commit.

## Vigilancia

| Qué | Dónde mirarlo | Cada cuánto |
|---|---|---|
| Fallos de compilación | Vercel → Deployments, y GitHub → Actions | Llega un correo |
| Errores de la web | Vercel → Logs, filtro `Error` | Semanal |
| Lectura del catálogo | Vercel → Logs, buscar `[catalogo]`: Supabase no responde | Semanal |
| Precios de Amazon | Vercel → Logs, buscar `[amazon]` | Semanal, cuando haya API |
| Páginas, enlaces internos, avisos y etiqueta | GitHub → Actions, «Revisión diaria de la web» (`.github/workflows/revision-diaria.yml`). Con otro dominio, cambiar ahí la dirección | Sola cada mañana; llega un correo si falla. A mano tras cada publicación: `npm run check:site -- https://…` |
| Fuentes de las guías y de las fichas | GitHub → Actions, «Revisión semanal de las fuentes» (`.github/workflows/revision-fuentes.yml`). A mano: `npm run check:sources` | Sola cada lunes; llega un correo si una ha desaparecido, con la guía y la fuente. Las que rechazan a los programas salen como «sin poder comprobar» y no hacen fallar la revisión |
| Enlaces de Amazon rotos | A mano o con la API. `check:site` no visita Amazon: sus normas no permiten rastrearlo | Mensual |
| Productos sin verificar | `npm run catalog:report` | Tras cada importación |
| Chollos caducados | Se ocultan solos al llegar su fecha de fin. Los que no la tienen, a los 7 días de publicarse (`MAX_UNCHECKED_DAYS`), salvo que Amazon confirme el precio. Si uno sigue en pie, ponle fecha de fin en el panel | Semanal |
| «Ofertas que elige Amazon», en Chollos | Abrir a mano las cuatro páginas de `src/data/amazon-pages.ts`: si Amazon cambia una dirección, `check:site` no lo nota porque no visita Amazon | Mensual |
| Rendimiento | [PageSpeed Insights](https://pagespeed.web.dev) | Mensual |
| Disponibilidad | Un servicio externo que avise si `/` no responde 200 | Sin configurar |
| Base de datos | Supabase → Logs y Advisors. El plan gratuito se pausa tras una semana sin uso: hay que reactivarlo a mano | Semanal |
| Automatizaciones | Tabla `automation_logs`; mensajes en estado `failed` | Futuro |

Consultas para cuando exista la base de datos:

```sql
-- Mensajes fallidos o que esperan revisión desde hace más de un día
select status, count(*), min(received_at) from source_posts
where status = 'failed' or (status = 'pending_review' and received_at < now() - interval '1 day') group by status;

-- Canales activos sin actividad en 7 días
select channel_name, last_event_at from sources where status = 'active' and coalesce(last_event_at, authorized_at) < now() - interval '7 days';
```

### Aviso a Bing y a otros buscadores

La revisión diaria avisa sola, por [IndexNow](https://www.indexnow.org/documentation), de las páginas con fecha de ayer o de hoy en el mapa del sitio. Google no usa IndexNow: para Google está el apartado siguiente. Que lo reciban no garantiza que enseñen la página.

- La primera vez, o si pasan días entre preparar y publicar unas guías: GitHub → Actions → «Revisión diaria de la web» → Run workflow, marcando «Avisar a los buscadores de todas las páginas».
- La clave es pública a propósito y está en `public/<clave>.txt` y en `src/lib/indexnow.ts`.
- Si el aviso falla, sale una advertencia en esa ejecución y la revisión no se da por fallida.

### Google Search Console

Es la herramienta gratuita de Google que dice qué páginas enseña, con qué búsquedas y qué errores ve. Para darla de alta:

1. Entrar en https://search.google.com/search-console y añadir una propiedad de tipo «Prefijo de la URL» con la dirección de la web.
2. Elegir la verificación «Etiqueta HTML» y copiar solo lo que va dentro de `content="…"`.
3. Guardarlo en Vercel como `GOOGLE_SITE_VERIFICATION` (Production), volver a desplegar y pulsar «Verificar».
4. En «Sitemaps», enviar `sitemap.xml`.

Al cambiar de dominio hay que añadir el nuevo y repetir los pasos. `check:site` avisa si una página para Google no tiene título o resumen propios, o si no coincide con el mapa del sitio.

## Copias de seguridad

El código y el catálogo inicial están en Git, en dos repositorios. Lo que se edita en el panel se guarda en Supabase, no en Git.

**Lo que hay en Supabase** se copia cada noche en un repositorio privado del propietario, `chollista-copias`, que guarda una versión por cada día con cambios. Incluye catálogo, precios, notas y auditoría, pero no las cuentas del panel ni sus contraseñas. Su README explica cómo recuperar un dato suelto o el catálogo entero, y GitHub avisa por correo si una copia falla. Se activó el 24 de diciembre de 2026, y la primera copia se restauró en una base local con los mismos datos.

Cada tres meses, restaurar la última en un proyecto vacío, contar productos y comparar los ASIN. Una copia que no se ha restaurado no cuenta. Si se cambia la contraseña de la base de datos, hay que actualizar el secreto `SUPABASE_DB_URL` de ese repositorio.

Para restaurar: proyecto nuevo, aplicar el esquema, cargar los datos, comprobar y cambiar las variables en Vercel. No restaurar encima del proyecto dañado.

Las cuentas del panel se vuelven a crear a mano ([guía](PANEL.md#primera-entrada-del-propietario)).

El 22 de diciembre de 2026 se probó con `supabase db dump --data-only` sobre un Supabase completo en local: copia, base vaciada, esquema aplicado, datos restaurados y catálogo, cuentas y auditoría iguales. Ese mismo día se restauró el catálogo entre dos proyectos reales, con 102 registros idénticos.
