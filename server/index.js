// Servidor del cuaderno del taller. Sin dependencias (Node 22). Sin estado: solo limita usos en memoria.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { armar, mezclar, estadoInicial, PASOS_IA, slug } from '../public/nucleo.js';
import { generar } from './minimax.js';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUB = path.join(RAIZ, 'public');
const PORT = Number(process.env.PORT || 3000);
const CODIGO = process.env.TALLER_CODE || '';
const MAX = Number(process.env.MAX_GEN_PER_TEAM || 40);
const MAX_GLOBAL = 3;
const ORIGENES = (process.env.ALLOWED_ORIGIN || '').split(',').map((x) => x.trim().replace(/\/$/, '')).filter(Boolean);

// Los mismos .md que usa la copia estática (public/prompts.js).
const DIR_P = path.join(RAIZ, 'prompts');
const PROMPTS = Object.fromEntries(fs.readdirSync(DIR_P).filter((f) => f.endsWith('.md')).map((f) => [f.slice(0, -3), fs.readFileSync(path.join(DIR_P, f), 'utf8').trim()]));

const json = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };

function cors(req, res) {
  const o = req.headers.origin;
  if (o && (ORIGENES.includes('*') || ORIGENES.includes(o.replace(/\/$/, '')))) {
    res.setHeader('Access-Control-Allow-Origin', o);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Taller-Code');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  }
}

function leer(req, limite = 400_000) {
  return new Promise((ok, mal) => {
    let n = 0; const partes = [];
    req.on('data', (c) => { n += c.length; if (n > limite) { mal(new Error('El contenido enviado es demasiado grande.')); req.destroy(); } else partes.push(c); });
    req.on('end', () => { try { ok(JSON.parse(Buffer.concat(partes).toString('utf8') || '{}')); } catch { mal(new Error('Solicitud mal formada.')); } });
    req.on('error', mal);
  });
}

const igual = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };

// ---------- cupos ----------
const equipos = new Map(); // slug -> { n, ocupado }
const uso = (id) => { if (!equipos.has(id)) equipos.set(id, { n: 0, ocupado: false }); return equipos.get(id); };
let activos = 0;

function mensajeError(e) {
  console.error('[ia]', e.message, e.detalle || '');
  if (e.message === 'SIN_CLAVE') return 'El servidor no tiene configurada la clave de la IA.';
  if (e.message === 'HTTP_401' || e.message === 'HTTP_403') return 'La IA rechazó la clave del servidor.';
  if (e.message === 'HTTP_429') return 'La IA alcanzó su límite de uso. Intenten en unos minutos.';
  if (e.name === 'TimeoutError') return 'La IA tardó demasiado en responder.';
  if (e.message.startsWith('HTTP_') || e.message.startsWith('MINIMAX')) return 'La IA devolvió un error (' + e.message + ').';
  return 'No se pudo completar la respuesta.';
}
const AVISO = ' Usen «Copiar prompt para mi IA» y péguenlo en ChatGPT, Claude o Gemini.';
// La IA a veces se desliza a chino, japonés o coreano: se descartan esos caracteres.
const limpiar = (x) => x.replace(/[　-〿぀-ヿ㐀-䶿一-鿿가-힯＀-￯]/g, '');

async function rutaIA(req, res) {
  if (CODIGO && !igual(req.headers['x-taller-code'] || '', CODIGO)) return json(res, 401, { error: 'El código de acceso no es correcto. Pídanselo a la persona que facilita.' + AVISO });
  if (!process.env.MINIMAX_API_KEY) return json(res, 503, { error: 'La IA no está configurada en este servidor.' + AVISO });
  let paso, mensajes;
  let equipo;
  try {
    const { paso: p, estado, extra } = await leer(req);
    paso = p;
    if (!PASOS_IA[paso] || !estado || typeof estado !== 'object') throw new Error('Solicitud no válida.');
    equipo = slug(estado.equipo);
    if (!equipo) throw new Error('Pongan el nombre del equipo en «Inicio».');
    if (String(extra || '').length > 1500) throw new Error('La instrucción adicional es muy larga.');
    const m = armar(paso, mezclar(estadoInicial(), estado), extra, PROMPTS);
    mensajes = [{ role: 'system', content: m.system }, { role: 'user', content: m.user }];
  } catch (e) { return json(res, 400, { error: e.message }); }

  const u = uso(equipo);
  if (u.ocupado) return json(res, 429, { error: 'Su equipo ya tiene una respuesta en curso. Esperen a que termine.' });
  if (u.n >= MAX) return json(res, 429, { error: 'Su equipo agotó las respuestas de IA de esta sesión.' + AVISO });
  if (activos >= MAX_GLOBAL) return json(res, 429, { error: 'Hay muchos equipos usando la IA a la vez. Intenten en unos segundos.' + AVISO });
  u.ocupado = true; u.n++; activos++;

  res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', 'X-Accel-Buffering': 'no' });
  const enviar = (o) => { if (!res.writableEnded) res.write(`data: ${JSON.stringify(o)}\n\n`); };
  const ac = new AbortController();
  res.on('close', () => ac.abort());
  const pulso = setInterval(() => { if (!res.writableEnded) res.write(': pulso\n\n'); }, 10_000);
  let hubo = false;
  try {
    enviar({ p: 1 });
    const fin = await generar({
      mensajes, html: PASOS_IA[paso].html, signal: ac.signal,
      onTexto: (x) => { const l = limpiar(x); if (l) { hubo = true; enviar({ t: l }); } },
      onPensando: () => enviar({ p: 1 }),
    });
    enviar({ fin: fin.finish, vacio: !hubo });
  } catch (e) {
    if (!hubo) u.n--;
    if (!ac.signal.aborted) enviar({ error: mensajeError(e) + AVISO });
  } finally {
    clearInterval(pulso); u.ocupado = false; activos--;
    if (!res.writableEnded) res.end();
  }
}

// ---------- estáticos ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
function estatico(res, ruta) {
  const archivo = path.normalize(path.join(PUB, ruta === '/' ? '/index.html' : ruta));
  if (!archivo.startsWith(PUB + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(archivo, (err, buf) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('No encontrado'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(archivo)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' });
    res.end(buf);
  });
}

const servidor = http.createServer(async (req, res) => {
  try {
    const ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    cors(req, res);
    if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
    if (ruta === '/health') return json(res, 200, { ok: true });
    if (ruta === '/api/health') return json(res, 200, { ok: true, ia: !!process.env.MINIMAX_API_KEY, codigo: !!CODIGO });
    if (ruta === '/api/ia' && req.method === 'POST') return await rutaIA(req, res);
    if (ruta.startsWith('/api/')) return json(res, 404, { error: 'Ruta no encontrada.' });
    if (req.method !== 'GET') { res.writeHead(405); return res.end(); }
    return estatico(res, ruta);
  } catch (e) {
    console.error('[servidor]', e.message);
    if (!res.headersSent) json(res, 400, { error: 'Solicitud no válida.' }); else res.end();
  }
});

servidor.listen(PORT, () => console.log(`Taller en http://localhost:${PORT} · IA: ${process.env.MINIMAX_API_KEY ? 'configurada' : 'sin clave'} · código: ${CODIGO ? 'sí' : 'no'}`));
