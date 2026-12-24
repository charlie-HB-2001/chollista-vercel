# Publicar, vigilar y recuperar la web

## Variables de entorno

Se definen en Vercel (Settings → Environment Variables), nunca en el repositorio. Las que empiezan por `NEXT_PUBLIC_` acaban en el navegador: no pueden contener secretos.

| Variable | Secreta | Estado |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | No | Necesaria al conectar un dominio propio |
| `NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG` | No | Opcional: por defecto se usa la de Chollista |
| `LEGAL_OWNER_NAME`, `LEGAL_OWNER_NIF`, `LEGAL_OWNER_ADDRESS`, `LEGAL_CONTACT_EMAIL` | No, pero son datos personales | **Necesarias para el lanzamiento** |
| `AMAZON_CREATORS_CREDENTIAL_ID` | Sí | Cuando Amazon dé acceso a la API |
| `AMAZON_CREATORS_CREDENTIAL_SECRET` | Sí | Cuando Amazon dé acceso a la API |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | No: las protegen los permisos de la base de datos | Las usan el panel ([guía](PANEL.md)) y el catálogo de la web ([guía](SUPABASE.md#cómo-lee-la-web)) |
| `AUTOMATION_DATABASE_URL` | Sí | Futura, con el webhook. Usuario con el rol `chollista_automation` |
| `TELEGRAM_WEBHOOK_SECRET` | Sí | Futura, con el webhook |
| `TELEGRAM_BOT_TOKEN` | Sí | Futura. Solo hace falta al configurar el bot; la web no la necesita para recibir |

Si una clave se filtra: revocarla donde se creó, crear otra, cambiarla en Vercel y volver a desplegar. Borrarla del repositorio no basta.

## Antes de publicar

```bash
npm ci
npm run verify                                   # estilo, tipos, pruebas y compilación
npm run test:e2e                                 # Chromium (GitHub prueba además Firefox y Safari); la primera vez: npx playwright install chromium
npm start                                        # en otra terminal
npm run check:site -- http://localhost:3000
npm run test:db                                  # necesita un PostgreSQL local con pg_dump
```

GitHub ejecuta lo mismo en cada cambio que se sube, en cualquier rama (`.github/workflows/comprobaciones.yml`).

### Qué impide publicar un cambio con errores

| Barrera | Qué frena | Estado |
|---|---|---|
| Vercel compila con `npm run verify` (`vercel.json`) | Errores de estilo, tipos, pruebas unitarias o compilación: el despliegue falla y la web se queda en la versión anterior | Actúa en cada rama que contenga `vercel.json` |
| Regla de `main` en GitHub (`.github/regla-main.json`) | Además, lo que Vercel no puede ejecutar: pruebas de navegador, permisos de la base de datos y revisión de enlaces. Exige `listo-para-publicar`, e impide borrar `main` o reescribir su historial | **La activa el propietario** |

Para activar la regla en cada repositorio: Settings → Rules → Rulesets → New ruleset → Import a ruleset, elegir `.github/regla-main.json` y pulsar Create. Desde entonces, un cambio solo entra en `main` si ese mismo commit ya ha pasado las comprobaciones en su rama. Se puede desactivar en el mismo sitio.

Fuera de estas comprobaciones queda `npm run check:supabase`: necesita el proyecto real y cuentas de prueba. Las reglas de permisos sí se prueban siempre, en un PostgreSQL vacío.

1. Subir el cambio a una rama de `chollista-vercel`: Vercel crea una vista previa.
2. Abrirla en móvil, tablet y escritorio, y probar buscador, filtros y un enlace a Amazon.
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
| Páginas, enlaces internos, avisos y etiqueta | `npm run check:site -- https://…` | Tras cada publicación y cada semana |
| Enlaces de Amazon rotos | A mano o con la API. `check:site` no visita Amazon: sus normas no permiten rastrearlo | Mensual |
| Productos sin verificar | `npm run catalog:report` | Tras cada importación |
| Chollos caducados | Se ocultan solos si tienen fecha de fin. Los que no la tienen hay que retirarlos a mano | Semanal |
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

## Copias de seguridad

El código y el catálogo inicial están en Git, en dos repositorios. **Lo que se edita en el panel solo está en Supabase.**

**Con Supabase:** los planes de pago hacen una copia diaria (7 días en Pro). El gratuito no la garantiza, y Supabase recomienda exportar por cuenta propia ([documentación](https://supabase.com/docs/guides/platform/backups)). Mientras siga en el plan gratuito no hay copia automática. Hay que:

1. Programar una exportación diaria con `supabase db dump`, una vez para el esquema y otra con `--data-only`, guardada cifrada fuera de Supabase y del repositorio, que es público.
2. Conservar 7 copias diarias y 4 semanales.
3. Cada tres meses, restaurar la última en un proyecto vacío, contar productos y comparar los ASIN. Una copia que no se ha restaurado no cuenta.

Para restaurar: proyecto nuevo, aplicar el esquema, cargar los datos, comprobar y cambiar las variables en Vercel. No restaurar encima del proyecto dañado.

La copia guarda también las cuentas del panel, con sus contraseñas cifradas: trátala como un secreto.

El 22 de diciembre de 2026 se probó con `supabase db dump --data-only` sobre un Supabase completo en local: copia, base vaciada, esquema aplicado, datos restaurados y catálogo, cuentas y auditoría iguales. Ese mismo día se restauró el catálogo entre dos proyectos reales, con 102 registros idénticos.
