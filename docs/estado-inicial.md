# Estado inicial antes del rediseño

Línea base del 21 de diciembre de 2026 (paso 1 del documento 07). Sirve para comparar: si algo de esta lista empeora, lo ha causado un cambio posterior.

## Punto de partida

| Dato | Valor |
|---|---|
| Repositorio que publica Vercel | `charlie-HB-2001/chollista-vercel` |
| Commit base | `81182c4625d1b073f17c8f1e683ac38fb20d39b1` (`main`) |
| Rama de trabajo | `rediseno-guiado-07` |
| Copia en `charlie-HB-2001/Chollista` | `81884e9313a2f3b478b300af6355afcd5a98081d`, con los mismos archivos |
| Entorno de la prueba | Node.js 22.24.0, npm 10.9.9, Linux |

## Comprobaciones

| Comprobación | Comando | Resultado |
|---|---|---|
| Instalación con el lockfile | `npm ci` | PASS, 393 paquetes; `package-lock.json` no cambia |
| Vulnerabilidades conocidas | `npm audit` | PASS, 0 |
| Lint | `npm run lint` | PASS, sin avisos |
| Tipos | `npm run typecheck` | PASS, antes de compilar |
| Pruebas | `npm test` | PASS, 91 de 91 en 7 archivos |
| Compilación de producción | `npm run build` | PASS, sin avisos |
| Web compilada en local | `npm run check:site -- http://localhost:3111` | PASS, 13 páginas y 45 enlaces de Amazon |
| Web publicada | `npm run check:site -- https://chollista-vercel.vercel.app` | PASS, 13 páginas y 45 enlaces de Amazon |
| Permisos de la base de datos | `npm run test:db` | PASS en un PostgreSQL 16 local y temporal, no en Supabase |

No hay fallos previos.

## Avisos

- `npm ci` avisa de un conflicto de versiones: `eslint-plugin-import` 2.32.0, que llega con `eslint-config-next`, declara compatibilidad hasta ESLint 9 y el proyecto usa ESLint 10. No impide instalar ni ejecutar el lint. No se ha cambiado.

## Datos que hay que conservar

- 45 productos con 45 ASIN distintos, 43 favoritos y 3 chollos.
- Los 45 enlaces de Amazon llevan la etiqueta `chollista0b-21`.
- 13 páginas públicas: `/`, `/favoritos`, `/chollos`, seis en `/categoria/`, `/sobre-nosotros`, `/transparencia`, `/aviso-legal` y `/privacidad`.

## Sin comprobar

- Supabase, Telegram, n8n y la API de Amazon reales: no están conectados.
- Que cada ficha de Amazon corresponda al producto (paso 2).
- Diseño por anchos de pantalla, accesibilidad y otros navegadores: no hay pruebas automáticas de interfaz en un navegador.
