// Prueba de humo: servidor real apuntando al MiniMax simulado.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { iniciar } from './minimax-simulado.mjs';
import { armar, estadoInicial, mezclar, fichaTexto, promptsPrototipo, PASOS_IA } from '../public/nucleo.js';
import { construir } from '../scripts/build-prompts.mjs';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let sim, srvs = [];

const lanzar = (puerto, extra = {}) => new Promise((ok, mal) => {
  const p = spawn('node', ['server/index.js'], {
    cwd: RAIZ,
    env: { PATH: process.env.PATH, PORT: String(puerto), MINIMAX_BASE_URL: `http://localhost:${sim.address().port}`, MINIMAX_API_KEY: 'buena', ...extra },
  });
  p.stdout.on('data', (d) => { if (String(d).includes('Taller en')) ok(p); });
  p.on('error', mal);
  srvs.push(p);
});
const puertoLibre = () => 31000 + Math.floor(Math.random() * 2000);

before(async () => { process.env.SIM_RETRASO = '15'; sim = await iniciar(0); });
after(() => { srvs.forEach((p) => p.kill()); sim.close(); });

const estado = (extra = {}) => mezclar(estadoInicial('Equipo Prueba'), {
  reto: { id: 1 }, arbol: { tronco: 'Vuelven a casa con miedo' }, redefinir: { pregunta: '¿Cómo podríamos lograr que lleguen seguros?' },
  prototipo: { descripcion: 'Tarjeta con 3 pasos' }, ...extra,
});
const ia = (base, paso, est, headers = {}, extra) => fetch(base + '/api/ia', { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify({ paso, estado: est, extra }) });
async function leerSSE(r) {
  let txt = '', fin = null, err = null;
  for (const l of (await r.text()).split('\n')) {
    if (!l.startsWith('data:')) continue;
    const o = JSON.parse(l.slice(5));
    if (o.t) txt += o.t; if (o.fin) fin = o.fin; if (o.error) err = o.error;
  }
  return { txt, fin, err };
}

test('/health responde {"ok":true} y /api/health describe el servidor', async () => {
  const puerto = puertoLibre(); await lanzar(puerto);
  const base = 'http://localhost:' + puerto;
  assert.deepEqual(await (await fetch(base + '/health')).json(), { ok: true });
  assert.deepEqual(await (await fetch(base + '/api/health')).json(), { ok: true, ia: true, codigo: false });
  const idx = await fetch(base + '/');
  assert.equal(idx.status, 200); assert.match(await idx.text(), /Del problema público al prototipo/);
  assert.equal((await fetch(base + '/../server/index.js')).status === 200, false);
});

test('/api/ia transmite texto, descarta caracteres CJK y valida la entrada', async () => {
  const puerto = puertoLibre(); await lanzar(puerto);
  const base = 'http://localhost:' + puerto;
  const r = await ia(base, 'arbol', estado());
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type'), /event-stream/);
  const { txt, fin } = await leerSSE(r);
  assert.match(txt, /Simulación/); assert.doesNotMatch(txt, /语/); assert.equal(fin, 'stop');
  // El simulador recibió el rol, la ficha y el recordatorio de idioma.
  const m = sim.ultimo.messages;
  assert.match(m[0].content, /compañera de trabajo/);
  assert.match(m[1].content, /abogada del diablo/); assert.match(m[1].content, /Vuelven a casa con miedo/); assert.match(m[1].content, /RECORDATORIO FINAL/);
  assert.equal(sim.ultimo.stream, true); assert.ok(sim.ultimo.max_completion_tokens >= 8000); assert.equal(sim.ultimo.reasoning_effort, 'medium');
  // validaciones
  assert.equal((await ia(base, 'inexistente', estado())).status, 400);
  assert.equal((await ia(base, 'arbol', estadoInicial(''))).status, 400);       // sin nombre de equipo
  assert.equal((await ia(base, 'arbol', estadoInicial('Otro'))).status, 400);   // sin tronco
  assert.equal((await ia(base, 'ajuste', estado())).status, 400);               // sin pantalla previa
});

test('el paso de prototipo pide una pantalla HTML y el ajuste usa el HTML actual', async () => {
  const puerto = puertoLibre(); await lanzar(puerto);
  const base = 'http://localhost:' + puerto;
  const { txt } = await leerSSE(await ia(base, 'prototipo', estado()));
  assert.match(txt, /<!DOCTYPE html>/); assert.match(txt, /Boceto · datos ficticios/);
  assert.ok(sim.ultimo.max_completion_tokens >= 20000);
  await leerSSE(await ia(base, 'ajuste', estado({ prototipo: { html: '<!DOCTYPE html><p>HOLA-ACTUAL</p>' } }), {}, 'Agrega un botón de ayuda'));
  assert.match(sim.ultimo.messages[1].content, /HOLA-ACTUAL/); assert.match(sim.ultimo.messages[1].content, /botón de ayuda/);
});

test('límite por equipo: 429 al agotar MAX_GEN_PER_TEAM y 429 si ya hay una respuesta en curso', async () => {
  const puerto = puertoLibre(); await lanzar(puerto, { MAX_GEN_PER_TEAM: '2' });
  const base = 'http://localhost:' + puerto;
  const a = ia(base, 'pluma', estado()); const b = ia(base, 'pluma', estado());
  const [ra, rb] = await Promise.all([a, b]);
  const codigos = [ra.status, rb.status].sort();
  assert.deepEqual(codigos, [200, 429]);
  const rechazada = ra.status === 429 ? ra : rb; const ok = ra.status === 200 ? ra : rb;
  assert.match((await rechazada.json()).error, /en curso/); await ok.text();
  const segunda = await ia(base, 'pluma', estado());
  assert.equal(segunda.status, 200); await segunda.text();
  const tercera = await ia(base, 'pluma', estado());
  assert.equal(tercera.status, 429);
  assert.match((await tercera.json()).error, /Copiar prompt para mi IA/);
  // otro equipo no se ve afectado
  const otro = await ia(base, 'pluma', estado({ equipo: 'Equipo Dos' }));
  assert.equal(otro.status, 200); await otro.text();
});

test('límite global: máximo 3 generaciones simultáneas', async () => {
  const puerto = puertoLibre(); await lanzar(puerto);
  const base = 'http://localhost:' + puerto;
  const rs = await Promise.all(['A', 'B', 'C', 'D'].map((n) => ia(base, 'pluma', estado({ equipo: 'Equipo ' + n }))));
  const cod = rs.map((r) => r.status).sort();
  assert.deepEqual(cod, [200, 200, 200, 429]);
  await Promise.all(rs.map((r) => r.text()));
});

test('el código de acceso se exige cuando TALLER_CODE está definido', async () => {
  const puerto = puertoLibre(); await lanzar(puerto, { TALLER_CODE: 'abril26' });
  const base = 'http://localhost:' + puerto;
  assert.equal((await (await fetch(base + '/api/health')).json()).codigo, true);
  assert.equal((await ia(base, 'pluma', estado())).status, 401);
  assert.equal((await ia(base, 'pluma', estado(), { 'X-Taller-Code': 'mal' })).status, 401);
  const r = await ia(base, 'pluma', estado(), { 'X-Taller-Code': 'abril26' });
  assert.equal(r.status, 200); await r.text();
});

test('CORS: solo los orígenes de ALLOWED_ORIGIN', async () => {
  const puerto = puertoLibre(); await lanzar(puerto, { ALLOWED_ORIGIN: 'https://uno.github.io, https://dos.co' });
  const base = 'http://localhost:' + puerto;
  const ok = await fetch(base + '/api/health', { headers: { Origin: 'https://uno.github.io' } });
  assert.equal(ok.headers.get('access-control-allow-origin'), 'https://uno.github.io');
  const no = await fetch(base + '/api/health', { headers: { Origin: 'https://malo.com' } });
  assert.equal(no.headers.get('access-control-allow-origin'), null);
  const pre = await fetch(base + '/api/ia', { method: 'OPTIONS', headers: { Origin: 'https://dos.co' } });
  assert.equal(pre.status, 204); assert.match(pre.headers.get('access-control-allow-headers'), /X-Taller-Code/);
});

test('sin clave de IA: 503 con aviso del prompt de respaldo', async () => {
  const puerto = puertoLibre(); await lanzar(puerto, { MINIMAX_API_KEY: '' });
  const r = await ia('http://localhost:' + puerto, 'pluma', estado());
  assert.equal(r.status, 503); assert.match((await r.json()).error, /Copiar prompt/);
});

test('armado de prompts: cada paso con IA se arma, usa su rol y no deja marcas sin reemplazar', () => {
  const P = Object.fromEntries(fs.readdirSync(path.join(RAIZ, 'prompts')).map((f) => [f.slice(0, -3), fs.readFileSync(path.join(RAIZ, 'prompts', f), 'utf8').trim()]));
  const est = estado({ prototipo: { descripcion: 'Tarjeta', html: '<!DOCTYPE html><p>X</p>' }, crazy8: { ideas: ['a', 'b'], elegida: 0 } });
  const roles = { pluma: /investigadora/, arbol: /abogada del diablo/, redefinir: /crítica/, crazy8: /10 ideas MÁS/, prototipo: /constructora/, ajuste: /constructora/, prueba: /usuario simulado/, pitch: /entrenadora/ };
  assert.deepEqual(Object.keys(roles).sort(), Object.keys(PASOS_IA).sort());
  for (const paso of Object.keys(PASOS_IA)) {
    const m = armar(paso, est, 'ajusta el botón', P);
    assert.match(m.user, roles[paso], paso);
    assert.doesNotMatch(m.texto, /\{\{/, paso);
    assert.match(m.user, /Vuelven a casa con miedo/, paso);
    assert.ok(m.texto.startsWith(P.sistema), paso);
  }
  assert.match(armar('ajuste', est, 'x', P).user, /<p>X<\/p>/);
  assert.throws(() => armar('pluma', estadoInicial('x'), '', P), /elijan un reto/);
  assert.match(fichaTexto(est), /EL RETO/);
  const conUsuario = estado({ arbol: { usuario: 'Persona mayor de 70 años en Kennedy', dondeProbar: 'Salón comunal' }, redefinir: { pregunta: '¿Cómo podríamos…?' } });
  for (const paso of ['redefinir', 'crazy8', 'prototipo', 'prueba', 'pitch']) assert.match(armar(paso, conUsuario, 'x', P).user, /Usuario: Persona mayor de 70 años en Kennedy/, paso);
});

test('public/prompts.js está al día con prompts/*.md', () => {
  assert.equal(fs.readFileSync(path.join(RAIZ, 'public', 'prompts.js'), 'utf8'), construir());
});

test('ficha de reto y prompt maestro de prototipo digital', () => {
  assert.ok(estadoInicial('x').ficha && 'indicador' in estadoInicial('x').ficha && 'tarea' in estadoInicial('x').prototipo);
  const est = estado({
    arbol: { usuario: 'Persona mayor de 70 años', raices: [{ t: 'La app pide SMS', n: 'estructura' }], estrella: 0 },
    crazy8: { ideas: ['Madrina digital'], elegida: 0 }, prototipo: { tarea: 'Sacar una cita' },
    ficha: { nombre: 'Citas sin fila', indicador: 'Citas sin fila por mes' },
    prueba: { aprend: ['a1', 'a2', 'a3'], cambio: 'Agregar foto' },
  });
  const p = promptsPrototipo(est);
  assert.match(p.maestro, /Nuestro usuario: Persona mayor de 70 años/);
  assert.match(p.maestro, /Pregunta reto: ¿Cómo podríamos lograr que lleguen seguros\?/);
  assert.match(p.maestro, /Causa raíz que atacamos: La app pide SMS/);
  assert.match(p.maestro, /Idea elegida: Madrina digital/);
  assert.match(p.maestro, /prueba: Sacar una cita/);
  assert.match(p.ajuste, /a1; a2; a3.*Cambia solo esto: Agregar foto/);
  const ft = fichaTexto(est);
  assert.match(ft, /FICHA DE RETO/); assert.match(ft, /Nombre del reto: Citas sin fila/); assert.match(ft, /★ La app pide SMS/); assert.match(ft, /Indicador: Citas sin fila por mes/);
});
