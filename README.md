# Club Náutico en la nube (Worker de Cloudflare)

Este repo guarda el código de **club-nautico-nube**, la entrada única del club:
https://club-nautico-nube.clubnautico.workers.dev/

La página `clubnautico.github.io` solo redirige aquí. Este repo es **privado**: no lo hagas público.

## Qué hace

| Ruta | Qué es | ¿Pide sesión? |
|---|---|---|
| `/` | Ingreso único (nadadores, familias y profesores). Con sesión de profesor muestra el Panel | No / Sí |
| `/login`, `/salir`, `/ingreso`, `/salida` | Entrar y salir | No |
| `/portal/` | Portal del nadador (archivos estáticos y datos cifrados) | No (cada nadador usa su clave) |
| `/portal-sesion` | Abre el Portal como profesor sin volver a escribir la clave | Sí |
| `/tests/` y `/tests-sesion` | Tests de agua y su clave interna | Sí |
| `/entrenamientos/` y `/asistencias/` | Apps de profesores; sincronizan con `/api/sync`, `/api/hora` y `/api/padron` | Sí |
| `/admin/bajar/…` y `/admin/subir/…` | Respaldo y siembra de datos de entrenamientos y asistencias | Token de administración |
| `/panel-boton.js` | Botón "Panel" que se agrega a Tests de agua | No |

Los datos de entrenamientos y asistencias viven en dos Durable Objects con SQLite: `Sync` (uno por app) y `Guardia`
(frena los intentos fallidos de ingreso: 5 por usuario y 30 por IP cada 10 minutos).

## Archivos

- `src/worker.js`: rutas, sesión (cookie `club_sesion` firmada) e ingreso.
- `src/sync.js`: Durable Objects `Sync` y `Guardia`.
- `src/paginas.js` y `src/estilo.js`: páginas de ingreso, Panel y salida.
- `src/util.js`: criptografía y utilidades.
- `wrangler.toml`: configuración para publicar (**reconstruida**, ver abajo).

## De dónde salió este código

El 23/11/2026 se copió desde Cloudflare (versión 6, publicada con wrangler el 22/11/2026). Los 5 archivos de `src/`
son **idénticos** a los originales: se sacaron del mapa de código que Cloudflare guarda y se comprobaron uno por uno
(SHA-256). El código se publicó desde una PC con Windows que todavía no ubicamos.
Si encuentras esa carpeta (tiene `wrangler.toml` y `src\`), compárala con este repo.

## Qué NO está aquí

1. **Secrets.** Están solo en Cloudflare: `ADMIN_TOKEN`, `SESSION_SECRET` (mínimo 32 caracteres), `TESTS_CLAVE` y `USUARIOS`
   (JSON de profesores con hash PBKDF2, o ese JSON en base64). Nunca los subas al repo. Si se pierden, se crean otros
   con `npx wrangler secret put NOMBRE`. Si cambias `SESSION_SECRET`, todos tienen que volver a ingresar.
2. **Archivos estáticos** (`ASSETS`): copias del portal, de tests, de entrenamientos y de asistencias
   (incluye `asistencias/padron.json`). Cloudflare no deja descargarlos. El portal y tests salen de sus repos
   (`portal-nadador`, `tests-agua`). **Entrenamientos y asistencias no están en ningún repo todavía.**

## Cómo publicar un cambio

Necesitas Node.js en la PC.

```bash
npx wrangler login            # una vez por PC
npx wrangler deploy           # publica src/ y la carpeta de estáticos
npx wrangler secret list      # comprueba que estén los 4 secrets
```

Antes de publicar, la carpeta de estáticos (`directory` en `wrangler.toml`) tiene que tener **todo**: portal, tests,
entrenamientos y asistencias. Si falta algo, esa app deja de abrir. Si no tienes esa carpeta completa, **no publiques**.

No borres ni cambies el bloque `[[migrations]]`: los datos de entrenamientos y asistencias viven en esas clases.
