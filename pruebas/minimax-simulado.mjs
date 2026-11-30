// MiniMax simulado para probar sin gastar cuota. Clave válida: "buena".
// Uso: npm run simulador (puerto 4999, o SIM_PORT) y arrancar el servidor con
//   MINIMAX_BASE_URL=http://localhost:4999 MINIMAX_API_KEY=buena npm start
import http from 'node:http';
import { fileURLToPath } from 'node:url';

const TEXTO = `**Simulación.** Esto es una respuesta de prueba, sin IA real.

- Primero: lo que dice la ficha parece una hipótesis; verifiquen con la ficha impresa.
- Segundo: falta un actor que bloquea. 语 [esto es una hipótesis]
- Tercero: ¿qué raíz pueden tocar el lunes?

Pregunta incómoda: ¿quién pierde si el problema se resuelve?`;

const HTML = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Boceto</title>
<style>body{margin:0;font:16px system-ui;background:#eee;color:#111}.b{background:#111;color:#fff;text-align:center;font-size:12px;padding:6px}main{max-width:420px;margin:0 auto;padding:16px}
.c{background:#fff;border:2px solid #111;padding:14px;margin-top:12px}button{font:inherit;width:100%;min-height:44px;border:2px solid #111;background:#ddd;margin-top:10px}</style></head>
<body><div class="b">Boceto · datos ficticios</div><main><h1>Llegar a casa</h1><div class="c"><p id="t">¿Cómo te sientes en el trayecto?</p><button onclick="document.getElementById('t').textContent='Gracias, ya sabemos qué hacer.'">Avisar que llegué</button></div></main></body></html>`;

export function iniciar(puerto = Number(process.env.SIM_PORT || 4999)) {
  const srv = http.createServer((req, res) => {
    let b = ''; req.on('data', (c) => (b += c)); req.on('end', async () => {
      if (req.headers.authorization !== 'Bearer buena') { res.writeHead(401); return res.end('{"error":"clave"}'); }
      const j = JSON.parse(b || '{}');
      const usuario = j.messages?.[1]?.content || '';
      srv.ultimo = j; // para que las pruebas inspeccionen lo recibido
      const out = usuario.includes('<!DOCTYPE html>') ? '```html\n' + HTML + '\n```' : TEXTO;
      res.writeHead(200, { 'Content-Type': 'text/event-stream' });
      res.write('data: ' + JSON.stringify({ choices: [{ delta: { reasoning_content: 'pienso' } }] }) + '\n\n');
      for (const p of out.match(/[\s\S]{1,24}/g)) {
        res.write('data: ' + JSON.stringify({ choices: [{ delta: { content: p } }] }) + '\n\n');
        await new Promise((r) => setTimeout(r, Number(process.env.SIM_RETRASO || 5)));
      }
      res.write('data: ' + JSON.stringify({ choices: [{ delta: {}, finish_reason: 'stop' }] }) + '\n\ndata: [DONE]\n\n');
      res.end();
    });
  });
  return new Promise((ok) => srv.listen(puerto, () => ok(srv)));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  iniciar().then((s) => console.log('MiniMax simulado en puerto', s.address().port));
}
