// Red de seguridad para la salida de la IA: limpiarTexto y pareceIngles.
import test from 'node:test';
import assert from 'node:assert/strict';
import { limpiarTexto, pareceIngles, armar, estadoInicial, mezclar } from '../public/nucleo.js';

test('limpiarTexto: marcado wiki queda solo con el texto visible', () => {
  assert.equal(limpiarTexto('Fuente: radicados de]] [[File:UAESP.md|quejas]] y reportes'), 'Fuente: radicados de quejas y reportes');
  assert.equal(limpiarTexto('Ver [[Ruta de recolección]] y [[a|b]]'), 'Ver Ruta de recolección y b');
  assert.equal(limpiarTexto('Antes [[File:x.png]] después'), 'Antes después');
  assert.equal(limpiarTexto('restos [[ sueltos ]] fin'), 'restos sueltos fin');
});

test('limpiarTexto: etiquetas HTML, enlaces y razonamiento', () => {
  assert.equal(limpiarTexto('<b>Hola</b><br>mundo <span class="x">ok</span>'), 'Hola\nmundo ok');
  assert.equal(limpiarTexto('Mira [la guía](https://ejemplo.co/a) y https://x.org/y fin'), 'Mira la guía y fin');
  assert.equal(limpiarTexto('<think>nota interna en inglés</think>Respuesta final'), 'Respuesta final');
  assert.equal(limpiarTexto('Respuesta <think>sin cerrar aún'), 'Respuesta');
  assert.equal(limpiarTexto('razonamiento suelto</think>\nRespuesta'), 'Respuesta');
});

test('limpiarTexto: respeta el texto normal, la comparación 1 < 2 y es idempotente', () => {
  const ok = '**Personas:** recicladores de Usme\n- Si pasa a < 5 minutos y > 2 reportes\n¿Cómo podríamos lograr que…?';
  assert.equal(limpiarTexto(ok), ok);
  const sucio = '[[File:a|b]] <i>x</i> <think>y</think>z';
  assert.equal(limpiarTexto(limpiarTexto(sucio)), limpiarTexto(sucio));
  assert.equal(limpiarTexto(null), '');
});

test('pareceIngles detecta la mezcla del reporte y no marca español', () => {
  assert.equal(pareceIngles('identificar rutas con más demora, accidents, blocked passages or conflicts and reportes'), true);
  assert.equal(pareceIngles('Nos enfocamos en recicladores de oficio de Usme cuando salen a la ruta, y deciden dónde separar.'), false);
  assert.equal(pareceIngles('admite varias formas de intervene and improve'), true);
  assert.equal(pareceIngles('Horario pintado en el andén, sin papel ni tarjeta'), false);
  assert.equal(pareceIngles('Usen TransMilenio y la app para el trayecto'), false);
});

test('los prompts de texto exigen español, sin inventar fuentes y sin «relee»', () => {
  const P = { sistema: 'S', pluma: '{{FICHA}}{{EXTRA}}', prototipo: '{{FICHA}}' };
  const est = mezclar(estadoInicial('E'), { reto: { id: 2 }, prototipo: { descripcion: 'x' } });
  const t = armar('pluma', est, '', P).user;
  assert.match(t, /solo en español de Colombia/); assert.match(t, /No inventes fuentes/); assert.doesNotMatch(t, /[Rr]elee/);
  assert.doesNotMatch(armar('prototipo', est, '', P).user, /[Rr]elee/);
});
