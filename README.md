# Cuaderno del taller · «Del problema público al prototipo»

App web de una sola página para el taller de 3 horas (Universidad Distrital). Cada equipo llena, en el orden que quiera, los pasos del taller (reto, PLUMA, árbol + iceberg + actores, redefinir, pares, Crazy 8, prototipo, prueba cruzada, pitch) y al final obtiene una ficha imprimible. Todos los pasos son opcionales.

- Node 22, **cero dependencias**, JavaScript vanilla.
- El estado vive en `localStorage` del navegador (por nombre de equipo). El servidor no guarda nada.
- La IA (MiniMax, en streaming) se llama desde el servidor. Cada paso con IA tiene también **«Copiar prompt para mi IA»** para pegarlo en ChatGPT, Claude o Gemini.

## Correr en local

```bash
cp .env.example .env        # y poner MINIMAX_API_KEY (nunca subir .env)
npm run dev                 # http://localhost:3000  (PORT=3100 npm run dev para otro puerto)
npm test                    # regenera public/prompts.js y corre las pruebas
```

Sin clave, la app funciona igual: solo aparece «Copiar prompt para mi IA».

### MiniMax simulado (sin gastar cuota)

```bash
npm run simulador                                  # puerto 4999, clave "buena"
MINIMAX_BASE_URL=http://localhost:4999 MINIMAX_API_KEY=buena PORT=3100 npm start
```

## Variables de entorno

| Variable | Para qué |
| --- | --- |
| `MINIMAX_API_KEY` | Clave de MiniMax (obligatoria para la IA integrada) |
| `MINIMAX_MODEL` | Por defecto `MiniMax-M3.1-Flash` (siempre piensa, a veces miles de tokens; el pensamiento cuenta en `max_completion_tokens`: 16000 para texto, 24000 para pantallas) |
| `MINIMAX_BASE_URL` | Por defecto `https://api.minimax.io/v1` |
| `TALLER_CODE` | Código de acceso a la IA. Vacío = sin código |
| `MAX_GEN_PER_TEAM` | Respuestas de IA por equipo mientras viva el proceso (40) |
| `ALLOWED_ORIGIN` | Orígenes autorizados por CORS, separados por coma (para la copia de Pages) |

Límites en memoria: 3 generaciones simultáneas en total, 1 por equipo. Al superarlos responde 429 con un mensaje que remite a «Copiar prompt para mi IA».

## Prompts

Viven en `prompts/*.md` (uno por paso + `sistema.md`). El servidor los lee de ahí; la copia estática usa `public/prompts.js`, generado con `npm run prompts` (también lo hace `npm test`). **Si editan un `.md`, vuelvan a generar y commiteen `public/prompts.js`.** La lógica compartida (ficha, armado de prompts) está en `public/nucleo.js`, junto con `limpiarTexto` (quita marcado wiki, HTML suelto, enlaces y bloques `<think>` de las respuestas de IA) y `pareceIngles` (si la respuesta se coló al inglés, el cliente la pide de nuevo una vez).

## Desplegar en Coolify

1. New Resource → **Public Repository** → URL del repo, rama `main`.
2. Build Pack: **Dockerfile**. Puerto: **3000**.
3. Variables de entorno (**Runtime**): `MINIMAX_API_KEY`, `TALLER_CODE`, y si hace falta `MAX_GEN_PER_TEAM`, `ALLOWED_ORIGIN`.
4. Health check: ruta **`/health`**. Desplegar. No necesita volumen.

## Copia estática en GitHub Pages

`.github/workflows/pages.yml` publica la carpeta `public/` con `actions/upload-pages-artifact` + `actions/deploy-pages` en cada push a `main`. En el repo: Settings → Pages → Source: **GitHub Actions**.

La copia detecta que `/api/health` no responde y muestra solo «Copiar prompt para mi IA». Para que la copia de Pages use la IA del servidor de Coolify:

1. En `public/config.js` poner `API_BASE: "https://su-servidor.ejemplo"`.
2. En Coolify, `ALLOWED_ORIGIN=https://usuario.github.io` (solo el origen, sin ruta).

## Estructura

```
server/        index.js (HTTP, límites, SSE) · minimax.js (cliente)
public/        index.html · app.js · nucleo.js · styles.css · config.js · prompts.js (generado)
prompts/       sistema.md + un .md por paso con IA
scripts/       build-prompts.mjs
pruebas/       minimax-simulado.mjs · humo.test.mjs
```
