# Panel de administración

**Estado: diseño. No está construido**, porque necesita Supabase para el inicio de sesión y para guardar los cambios. Los permisos que aplicará ya están en `supabase/migrations`, probados en local.

## Pantallas

| Pantalla | Para qué | Tablas |
|---|---|---|
| Resumen | Pendientes, últimos errores y canales sin actividad | Varias |
| Cola de revisión | Aprobar, corregir o rechazar mensajes, con el motivo por el que llegaron | `source_posts`, `deals` |
| Productos | Buscar por nombre o ASIN, editar y archivar | `products` |
| Favoritos | Añadir, ordenar y retirar | `favorites` |
| Chollos | Publicar, caducar y retirar | `deals`, `deal_prices` |
| Categorías | Nombre, orden y visibilidad | `categories` |
| Creadores y canales | Alta, permiso firmado, pausar y revocar | `creators`, `sources` |
| Automatizaciones y errores | Últimas ejecuciones y fallos | `automation_logs` |
| Enlaces de afiliado | Etiqueta activa | `affiliate_links` |
| Accesos y auditoría | Quién entra y qué ha cambiado cada uno | `admin_users`, `audit_log` |

## Permisos

| | Público | Con sesión, sin permiso | Editor | Propietario |
|---|---|---|---|---|
| Productos, Favoritos y Chollos | Lee lo publicado | Nada en el panel | Crea y edita | Crea, edita y borra |
| Categorías | Lee las visibles | No | Edita nombre, texto y orden | Crea, edita y borra |
| Notas internas, borradores e historial de precios | No | No | Sí | Sí |
| Cola de revisión | No | No | Decide | Decide |
| Canales y registros | No | No | Lee | Edita canales, lee registros |
| Creadores, accesos y auditoría | No | No | No | Sí |
| Enlaces de afiliado | No | No | Lee | Edita |

La auditoría no se puede modificar ni borrar desde el panel. El historial de precios admite registros nuevos, pero no correcciones.

Para retirar algo se cambia su estado. Borrar queda para el propietario, y la base de datos lo impide si el producto está en Favoritos, tiene chollos o tiene precios. Nadie puede quitar al último propietario. Para saber si la persona es propietaria, el panel llama a la función `is_owner`.

## Cómo protegerlo

- Registro público desactivado en Supabase Auth: el propietario invita a cada persona. Verificación en dos pasos para todos.
- La sesión se comprueba en el servidor en cada página y en cada acción. Ocultar un botón no es una protección.
- Las consultas usan la sesión de la persona, para que la base de datos aplique sus permisos. Nunca `service_role`.
- Cada formulario se valida en el servidor con las reglas de `src/lib/catalog/validators.ts`.
- `/admin` queda fuera del sitemap, con `noindex` y sin caché.
- El primer propietario se crea a mano en `admin_users`, desde el editor SQL de Supabase.
- Al añadir sesiones habrá cookies técnicas: hay que actualizar la página de privacidad.

## Orden de construcción

1. Inicio de sesión y permisos.
2. Productos, Favoritos, Chollos y categorías.
3. Cola de revisión.
4. Creadores, canales y registros.
