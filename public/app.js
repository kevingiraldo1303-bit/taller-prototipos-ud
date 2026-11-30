// Cuaderno del taller · una sola página, JavaScript sin dependencias.
import { RETOS, NIVELES, PASOS_IA, estadoInicial, mezclar, slug, esc, secciones, fichaTexto, armar, fichaReto, causasAuto, actoresAuto, promptsPrototipo, limpiarTexto, pareceIngles } from './nucleo.js';
import { sistemaHTML, sistemaBloque, hayDatosSistema } from './sistema.js';

const API = (window.TALLER?.API_BASE || '').replace(/\/$/, '');
const LS = 'taller.v1.';
const $ = (s, r = document) => r.querySelector(s);
const nl = (s) => esc(s).replace(/\n/g, '<br>');
let S = null;                 // estado del equipo
let api = { ok: false, ia: false, codigo: false };
let corriendo = false;
let sinGuardado = false;

// ---------- almacenamiento ----------
const leerLS = (k) => { try { return localStorage.getItem(k); } catch { sinGuardado = true; return null; } };
const escribirLS = (k, v) => { try { localStorage.setItem(k, v); } catch { sinGuardado = true; } };
const cargar = (id) => { try { return JSON.parse(leerLS(LS + id)); } catch { return null; } };
function guardarYa() { if (!S) return; escribirLS(LS + slug(S.equipo), JSON.stringify(S)); escribirLS(LS + 'ultimo', slug(S.equipo)); }
let tmr; const guardar = () => { clearTimeout(tmr); tmr = setTimeout(guardarYa, 300); };
addEventListener('beforeunload', () => { clearTimeout(tmr); guardarYa(); });

const get = (k) => k.split('.').reduce((o, x) => o?.[x], S);
function set(k, v) { const ks = k.split('.'); const u = ks.pop(); ks.reduce((o, x) => o[x], S)[u] = v; }
const tiene = (x) => String(x ?? '').trim() !== '';

// ---------- definición de los pasos ----------
const campo = (k, label, { ph = '', area = false, rows = 2, max = 300, ayuda = '' } = {}) =>
  `<label class="f"><span class="fl">${label}</span>${ayuda ? `<small>${ayuda}</small>` : ''}${area
    ? `<textarea data-k="${k}" rows="${rows}" maxlength="${max}" placeholder="${esc(ph)}">${esc(get(k))}</textarea>`
    : `<input type="text" data-k="${k}" maxlength="${Math.min(max, 200)}" placeholder="${esc(ph)}" value="${esc(get(k))}">`}</label>`;

const opcionesNivel = (n) => Object.entries(NIVELES).map(([v, t]) => `<option value="${v}"${v === n ? ' selected' : ''}>${t}</option>`).join('');
const filaArbol = (lista, i, r, raiz) => `<div class="fila">${raiz ? `<label class="estrella" title="Raíz con estrella"><input type="radio" name="estrella" data-k="arbol.estrella" data-num="1" value="${i}"${S.arbol.estrella === i ? ' checked' : ''}><span class="sr">Raíz con estrella</span><svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,2 15,9 22,9.5 16.5,14.5 18.5,22 12,18 5.5,22 7.5,14.5 2,9.5 9,9"/></svg></label>` : ''}
  <input type="text" data-k="arbol.${lista}.${i}.t" maxlength="160" placeholder="${raiz ? 'Lo que no se ve…' : 'Lo que se ve…'}" value="${esc(r.t)}" aria-label="${raiz ? 'Raíz' : 'Rama'} ${i + 1}">
  <select data-k="arbol.${lista}.${i}.n" aria-label="Nivel del iceberg">${opcionesNivel(r.n)}</select>
  <button type="button" class="x" data-act="quitar" data-lista="${lista}" data-i="${i}" aria-label="Quitar">×</button></div>`;

const ejemploPluma = () => {
  const col = (n, xs, ok) => `<div><b>${n}</b>${xs.map((x, i) => `<span class="${i === ok ? 'ok' : 'no'}">${x}</span>`).join('')}</div>`;
  return `<p>El reto 1, tal como llega: <s>Inseguridad en Bogotá</s> (enorme). Para cada letra, varios candidatos; sobrevive uno.</p>
  <div class="cols4">${col('P · Personas', ['Toda la ciudad', 'Todos los usuarios de TransMilenio', 'Estudiantes de la Aduanilla'], 2)}${col('L · Lugares', ['Estaciones del centro', 'El trayecto hacia Bosa', 'Toda la red de buses'], 1)}${col('M · Momentos', ['A cualquier hora', 'Fines de semana', 'Después de las 9&nbsp;p.&nbsp;m.'], 2)}${col('A · Actividades', ['Esperar en la estación', 'Cambiar de ruta y decidir si denuncian', 'Todo lo que hacen en la calle'], 1)}</div>
  <p class="frase">«Nos enfocamos en <u>estudiantes de la Aduanilla</u>, en <u>el trayecto hacia Bosa</u>, cuando vuelven <u>después de las 9 p. m.</u> y tienen que <u>cambiar de ruta y decidir si denuncian</u>.»</p>`;
};
const ejemploArbol = () => `<p>Reto 1, problema: <b>Vuelven a casa con miedo.</b> Se baja el iceberg preguntando «¿por qué?»:</p>
  <ul class="ice"><li><b>Evento</b> (rama, lo que pasa): No denuncian</li><li><b>Patrón</b> (rama, lo que se repite): Cambian de ruta según el día</li>
  <li><b>Estructura</b> (raíz, reglas e incentivos): Denunciar cuesta una hora y nadie explica qué sigue</li><li><b>Modelo mental</b> (raíz, creencias): «Cuidarse es responsabilidad de cada quien»</li></ul>
  <p>En el árbol: tronco = <b>Vuelven a casa con miedo</b>; ramas = las dos de arriba; raíces = las dos de abajo, con su nivel. Se marca una raíz con estrella.</p>
  <p>Un bucle (ejemplo de los huecos): cuando pasa <b>A</b> (pocos reportes), aumenta <b>B</b> (la entidad cree que no hay huecos)… y <b>B</b> empeora <b>A</b> (no invierte en difundir, y vuelve a empezar).</p>`;
const ejemploRedefinir = () => `<p>Ejemplo con el reto 2 (basura en la esquina):</p><ul class="ice"><li><b>Raíz con estrella:</b> La gente no sabe cuándo sacar las bolsas</li>
  <li><b>Brecha:</b> Debería pasar: las bolsas salen la noche del recorrido. Pasa: salen cualquier noche y amanecen rotas en la esquina.</li>
  <li><b>Primera versión:</b> <s>«¿Cómo hacer una app de horarios?»</s> Ya trae la solución.</li>
  <li><b>Versión final:</b> «¿Cómo podríamos lograr que las familias de Santa Fe saquen sus bolsas la noche correcta, para que el material llegue limpio?»</li></ul>`;

const ejemploFicha = () => `<p>Reto 1 del taller (ilustrativo):</p><ol class="ice">
  <li><b>Nombre:</b> Volver de noche sin miedo</li>
  <li><b>Pregunta:</b> ¿Cómo podríamos lograr que los estudiantes que vuelven de noche hacia Bosa reporten lo que les pasa en menos de un minuto y sepan qué sigue?</li>
  <li><b>Problemática:</b> Debería pasar: quien vive algo en el trayecto sabe en un minuto qué hacer. Pasa: no denuncia porque cuesta una hora y nadie explica qué sigue.</li>
  <li><b>Usuario:</b> Estudiante de la Aduanilla que vuelve sola a Bosa después de las 9 p. m., sin datos en el celular.</li>
  <li><b>Causas:</b> ★ Denunciar cuesta una hora y nadie explica qué sigue (estructura). «Cuidarse es responsabilidad de cada quien» (creencia, hipótesis).</li>
  <li><b>Actores:</b> Bienestar universitario (aprueba el piloto), TransMilenio/SITP, Secretaría de Seguridad.</li>
  <li><b>Datos y recursos:</b> La entrada de la sede a las 9 p. m.; 10 estudiantes dispuestos a probar.</li>
  <li><b>Intentos previos:</b> Línea de denuncia general: poco conocida (hipótesis).</li>
  <li><b>Cambio esperado:</b> Que reportar tome menos de un minuto. Indicador: reportes por semana en la sede.</li>
  <li><b>Restricciones:</b> Sin datos personales; sin presupuesto; una semana de piloto.</li></ol>`;

const PASOS = [
  { id: 'reto', t: 'El reto', h: 'Elijan un reto',
    que: 'Escojan el reto que les mueva algo, no el que parezca más fácil.',
    pasos: ['Lean las cinco tarjetas.', 'Escojan una (o escriban su propio reto).', 'Decídanlo en un par de minutos, sin pelear por la primera opción.'],
    tiene: () => !!S.reto.id,
    campos: () => `<div class="retos">${RETOS.map((r) => `<button type="button" class="reto${S.reto.id === r.id ? ' sel' : ''}" data-act="reto" data-id="${r.id}" aria-pressed="${S.reto.id === r.id}"><small>Reto ${r.id}</small><b>${r.titulo}</b><span>${r.pared}</span></button>`).join('')}
      <button type="button" class="reto${S.reto.id === 'otro' ? ' sel' : ''}" data-act="reto" data-id="otro" aria-pressed="${S.reto.id === 'otro'}"><small>Otro</small><b>Uno propio</b><span>Escriban el reto en una frase</span></button></div>` +
      (S.reto.id === 'otro' ? campo('reto.otro', 'Su reto', { area: true, rows: 3, ph: 'Un problema público de Bogotá que les importe' }) : '') + detalleReto() },
  { id: 'pluma', t: 'Acotar (PLUMA)', h: 'Acoten el reto con PLUMA',
    que: '«Inseguridad en Bogotá» es demasiado grande para tres horas. Respondan ¿de quién hablamos exactamente?',
    pasos: ['Un post-it por letra: <b>P</b>ersonas · <b>L</b>ugares · <b>M</b>omentos · <b>A</b>ctividades.', 'En cada uno: ¿quién?, ¿dónde?, ¿cuándo?, ¿haciendo qué?', 'Elijan una combinación y descarten el resto.'],
    ejemplo: ejemploPluma,
    tiene: () => ['p', 'l', 'm', 'a', 'frase'].some((k) => tiene(S.pluma[k])),
    campos: () => `<div class="grid2">${campo('pluma.p', 'P · Personas', { ph: '¿Quién?' })}${campo('pluma.l', 'L · Lugares', { ph: '¿Dónde?' })}${campo('pluma.m', 'M · Momentos', { ph: '¿Cuándo?' })}${campo('pluma.a', 'A · Actividades', { ph: '¿Haciendo qué?' })}</div>
      ${campo('pluma.frase', 'Su frase', { area: true, rows: 3, ph: 'Nos enfocamos en [persona] en [lugar] cuando [momento]…', ayuda: 'Si no cabe en una frase, todavía no está acotado.' })}
      <button type="button" class="btn sec chico" data-act="frase">Armar un borrador con lo de arriba</button>`,
    ia: { paso: 'pluma', ayuda: 'Pídanle qué más deberían saber de este problema en Bogotá. Verifiquen todo con la ficha del reto: puede inventar fuentes o cifras.' } },
  { id: 'arbol', t: 'Árbol, iceberg y actores', h: 'Dibujen el sistema de su reto',
    que: 'Tronco, ramas, raíces, actores y un bucle. Lo que se ve son las ramas; lo que sostiene el problema está en las raíces.',
    pasos: ['Tronco: el problema ya acotado.', 'Ramas (lo que se ve) y raíces (lo que no se ve).', 'Marquen cada causa con su nivel del iceberg.', 'Alrededor: los actores (sufren, deciden, bloquean) y un bucle.'],
    ejemplo: ejemploArbol,
    tiene: () => { const a = S.arbol; return tiene(a.tronco) || a.ramas.some((r) => tiene(r.t)) || a.raices.some((r) => tiene(r.t)) || tiene(a.sufren) || tiene(a.deciden) || tiene(a.bloquean) || tiene(a.bucleA) || tiene(a.bucleB) || tiene(a.usuario) || tiene(a.dondeProbar); },
    campos: () => { const a = S.arbol; return `${campo('arbol.tronco', 'Tronco · el problema acotado', { ph: 'Ej.: Vuelven a casa con miedo' })}
      <div class="grupo"><p class="fl">Ramas · lo que se ve</p>${a.ramas.map((r, i) => filaArbol('ramas', i, r, false)).join('')}${a.ramas.length < 5 ? '<button type="button" class="btn sec chico" data-act="agregar" data-lista="ramas">Agregar rama</button>' : ''}</div>
      <div class="grupo"><p class="fl">Raíces · lo que no se ve <small>Marquen con la estrella la raíz que quieren atacar.</small></p>${a.raices.map((r, i) => filaArbol('raices', i, r, true)).join('')}${a.raices.length < 5 ? '<button type="button" class="btn sec chico" data-act="agregar" data-lista="raices">Agregar raíz</button>' : ''}</div>
      <div class="grid3">${campo('arbol.sufren', 'Quiénes sufren', { ph: 'Quiénes viven el problema' })}${campo('arbol.deciden', 'Quiénes deciden', { ph: 'Quiénes pueden cambiarlo' })}${campo('arbol.bloquean', 'Quiénes bloquean', { ph: 'Quiénes lo mantienen' })}</div>
      <div class="grupo"><p class="fl">Un bucle <small>Cuando pasa A, aumenta B… y B empeora A.</small></p><div class="grid2">${campo('arbol.bucleA', 'A', { ph: 'Pasa esto…' })}${campo('arbol.bucleB', 'B', { ph: '…y por eso aumenta esto' })}</div>
      <p class="bucle" id="bucle">${bucleTxt()}</p></div>
      <div class="grupo"><p class="fl">Nuestro usuario <small>Ya saben quiénes sufren, deciden y bloquean. Ahora escojan a quién le van a diseñar.</small></p>
      ${campo('arbol.usuario', '¿Para quién vamos a diseñar?', { ph: 'Ej.: Estudiante de la Aduanilla que vuelve sola a Bosa después de las 9 p. m.', ayuda: 'Escojan UNA persona, casi siempre de «Sufren». Quien decide (p. ej. Bienestar) no es el usuario: es quien aprueba el piloto.' })}
      ${campo('arbol.dondeProbar', '¿Dónde lo encontramos para probar?', { ph: 'Ej.: En la fila de la EPS o en el salón comunal' })}</div>`; },
    ia: { paso: 'arbol', ayuda: 'Les contradice a propósito: qué causa raíz están ignorando, qué actor falta. Ella propone, ustedes deciden.' } },
  { id: 'redefinir', t: 'Redefinir', h: 'Reescriban su reto desde la raíz',
    que: 'Partan de la raíz con estrella, no del síntoma. La primera versión casi nunca es la buena.',
    pasos: ['Escriban la brecha: «debería pasar A, pasa B».', 'Conviértanla en «¿Cómo podríamos…?».', 'Reescríbanla varias veces.'],
    ejemplo: ejemploRedefinir,
    tiene: () => tiene(S.redefinir.brecha) || tiene(S.redefinir.pregunta),
    campos: () => `${starRaiz()}${campo('redefinir.brecha', 'La brecha', { area: true, ph: 'Debería pasar… Pasa…' })}${campo('redefinir.pregunta', 'Nuestra pregunta', { area: true, rows: 3, ph: '¿Cómo podríamos lograr que…?', ayuda: 'Sin decir cómo: la solución todavía no va aquí. Pásenla a una tira de papel grande.' })}${fichaRetoCampos()}`,
    ia: { paso: 'redefinir', ayuda: '¿La pregunta es muy amplia o muy cerrada? ¿Ya supone una solución?' } },
  { id: 'pares', t: 'Conexión entre pares', h: 'Galería de pliegos',
    que: 'Cada equipo pega su pliego y su pregunta en la pared; los demás les dejan una crítica y un reconocimiento. Feedback antes de prototipar es lo que más ahorra.',
    pasos: ['Peguen el pliego y la pregunta en la pared.', 'Rotan: en cada pliego dejan «¿Qué no están viendo?» y «Lo más potente es…».', 'Vuelvan a su pliego, lean y elijan <b>un</b> comentario para incorporar.'],
    tiene: () => ['no_ven', 'potente', 'incorporar'].some((k) => tiene(S.pares[k])),
    campos: () => `${campo('pares.no_ven', '¿Qué no estamos viendo?', { area: true, ph: 'Lo que nos dejaron en los post-its' })}${campo('pares.potente', 'Lo más potente es…', { area: true, ph: 'Lo que reconocieron' })}${campo('pares.incorporar', 'El comentario que incorporamos', { area: true, ph: 'Solo uno' })}` },
  { id: 'crazy8', t: 'Crazy 8', h: '8 ideas en 8 minutos',
    que: 'Ideas para su pregunta «¿Cómo podríamos…?». Solos y en silencio; lo feo está bien. Después, en equipo, eligen una.',
    pasos: ['Doblen la hoja en 8 recuadros y escriban una idea por recuadro.', 'Pásenlas aquí, cortas.', 'Pídanle 10 ideas más a la IA y comparen.', 'Elijan una: la que mejor ataque la raíz con estrella. Decidir es comprometerse, no consensuar.'],
    tiene: () => S.crazy8.ideas.some(tiene) || S.crazy8.elegida !== null,
    campos: () => `${tiene(S.redefinir.pregunta) ? `<p class="recuerdo"><b>Su pregunta:</b> ${esc(S.redefinir.pregunta)}</p>` : ''}
      <div class="c8">${S.crazy8.ideas.map((x, i) => `<div class="celda"><label><span class="fl">${i + 1}</span><input type="text" data-k="crazy8.ideas.${i}" maxlength="90" value="${esc(x)}" placeholder="Idea ${i + 1}"></label>
        <label class="eleg"><input type="radio" name="elegida" data-k="crazy8.elegida" data-num="1" value="${i}"${S.crazy8.elegida === i ? ' checked' : ''}> Esta</label></div>`).join('')}</div>
      ${campo('crazy8.porque', 'Por qué elegimos esta idea', { area: true, ph: 'Ataca la raíz con estrella porque…' })}`,
    ia: { paso: 'crazy8', ayuda: 'Después de sus 8, pídanle 10 más y comparen: ¿cuáles les faltaban? ¿cuáles ya habían pensado?' } },
  { id: 'prototipo', t: 'Prototipo', h: 'Construyan el prototipo de baja fidelidad',
    que: 'Hagan su idea tangible: algo que otra persona pueda usar o vivir, no solo escuchar. Rápido y feo.',
    pasos: ['Escojan formato: papel, storyboard, guion, maqueta o una pantalla con IA.', 'Háganlo rápido y feo.', 'Si les toma <b>más de 20 minutos</b>, ya no es baja fidelidad.'],
    tiene: () => tiene(S.prototipo.formato) || tiene(S.prototipo.descripcion) || tiene(S.prototipo.html),
    campos: () => `<fieldset class="ops"><legend class="fl">Formato</legend>${['Papel', 'Storyboard', 'Guion', 'Maqueta', 'Pantalla con IA'].map((f) => `<label class="op"><input type="radio" name="formato" data-k="prototipo.formato" value="${f}"${S.prototipo.formato === f ? ' checked' : ''}><span>${f}</span></label>`).join('')}</fieldset>
      ${campo('prototipo.descripcion', 'Qué es y cómo se usa', { area: true, rows: 4, ph: 'Una tarjeta de 3 pasos que… Quien la use podrá…' })}`,
    extra: () => panelPrompt() + panelPantalla() },
  { id: 'prueba', t: 'Prueba cruzada', h: 'Prueben el prototipo de otro equipo',
    que: 'Lo que la gente hace dice más que lo que opina. Quien explica da el contexto en 30 segundos y se calla.',
    pasos: ['Una persona explica el contexto en <b>30 segundos y se calla</b>.', 'Otro equipo prueba el prototipo.', 'Los demás observan: ¿qué hizo?, ¿dónde se trabó?, ¿qué entendió?'],
    tiene: () => S.prueba.aprend.some(tiene) || tiene(S.prueba.cambio),
    campos: () => `${S.prueba.aprend.map((_, i) => campo(`prueba.aprend.${i}`, `Aprendizaje ${i + 1}`, { ph: i === 0 ? 'Algo que vimos que hizo la persona' : '' })).join('')}${campo('prueba.cambio', 'El cambio que haríamos', { area: true, ph: 'Un solo cambio, el que más duele', ayuda: 'Solo uno.' })}`,
    ia: { paso: 'prueba', ayuda: 'Opcional, para ensayar antes: reacciona como una persona del reto. No sustituye probar con una persona de verdad.' } },
  { id: 'pitch', t: 'Pitch', h: 'El pitch: 5 casillas, 3 minutos',
    que: 'Una sola idea por casilla. Prohibido terminar con «gracias»: terminen pidiendo algo concreto.',
    pasos: ['Gancho: un dato, una pregunta o una historia.', 'Problema: el redefinido, no el de la ficha.', 'Solución en máximo 3 líneas y así funciona: muestren el prototipo.', 'Llamado a la acción: qué le piden al jurado.'],
    tiene: () => ['gancho', 'problema', 'solucion', 'asi', 'llamado'].some((k) => tiene(S.pitch[k])),
    campos: () => `${campo('pitch.gancho', '1 · Gancho', { area: true, ph: 'Un dato, una pregunta o una historia' })}${campo('pitch.problema', '2 · Problema', { area: true, ph: 'El redefinido, no el de la ficha' })}${campo('pitch.solucion', '3 · Solución', { area: true, ph: 'En máximo 3 líneas' })}${campo('pitch.asi', '4 · Así funciona', { area: true, ph: 'Muestren el prototipo' })}${campo('pitch.llamado', '5 · Llamado a la acción', { area: true, ph: 'Un piloto, una reunión, un dato, un permiso…' })}`,
    ia: { paso: 'pitch', ayuda: 'Revisa las cinco casillas y les plantea la pregunta difícil que haría el jurado.' } },
];

const ligado = (id, label, donde) => `<div class="lig"><span class="fl">${label}</span><p data-lig="${id}"></p><small>${donde}</small></div>`;
const LIG = { pregunta: () => S.redefinir.pregunta, brecha: () => S.redefinir.brecha, usuario: () => S.arbol.usuario, causas: () => causasAuto(S), actores: () => actoresAuto(S) };
function ligados() {
  document.querySelectorAll('[data-lig]').forEach((e) => {
    const x = String(LIG[e.dataset.lig]() ?? '').trim();
    e.textContent = x || 'Aún vacío'; e.classList.toggle('vacio-lig', !x);
  });
}
function fichaRetoCampos() {
  const c = (k, label, ph, ayuda) => campo('ficha.' + k, label, { area: true, rows: 2, max: 300, ph, ayuda });
  return `<section class="fr"><h2>Ficha de reto</h2>
    <p class="nota">Una hoja con lo esencial del reto, inspirada en las fichas GovTech de Bogotá. Máximo 2 o 3 líneas por campo. Lo que ya escribieron arriba y en el árbol aparece solo; no hay que repetirlo.</p>
    <aside class="alerta"><b>Error típico:</b> la pregunta ya trae la solución. Por ejemplo «¿Cómo podríamos diseñar una solución digital (app) que…?». Una buena ficha describe el problema y deja abierta la solución.</aside>
    <details class="ej"><summary>Ver ejemplo</summary><div>${ejemploFicha()}</div></details>
    <div class="fr-grid">
    ${c('nombre', '1 · Nombre del reto', 'Corto y memorable', 'Ej.: Volver de noche sin miedo').replace('<label class="f">', '<label class="f fr-nombre">')}
    ${ligado('pregunta', '2 · Pregunta reto', 'Es la de arriba («Nuestra pregunta»); se edita allí. Sin decir la solución.')}
    ${ligado('brecha', '3 · Problemática', 'Es la brecha de arriba: qué debería pasar y qué pasa hoy.')}
    ${ligado('usuario', '4 · Usuario', 'Viene del paso «Árbol, iceberg y actores».')}
    ${c('poblacion', 'Población', 'A cuántas personas afecta, si se sabe', 'Opcional. Si no hay cifra, escriban «por confirmar».')}
    ${ligado('causas', '5 · Causas', 'La raíz ★ y las demás raíces, del árbol. Marquen las hipótesis.')}
    ${c('causasExtra', 'Causas: algo más', '1 o 2 causas más, o «hipótesis»')}
    ${ligado('actores', '6 · Actores', 'Quién decide y quién bloquea, del árbol.')}
    ${c('actores', 'Actores: algo más', 'Quién aprueba un piloto, aliados')}
    ${c('datos', '7 · Datos y recursos', 'Qué datos, lugares o personas tenemos para probar')}
    ${c('intentos', '8 · Intentos previos', 'Qué se ha hecho antes y qué pasó (éxitos o fracasos)')}
    ${c('cambio', '9 · Cambio esperado', 'Qué cambiaría')}
    ${campo('ficha.indicador', 'Un indicador', { area: true, rows: 2, ph: 'Cómo sabremos que cambió: algo que se pueda contar', ayuda: 'Solo uno, y observable.' })}
    ${c('restricciones', '10 · Restricciones', 'Legales, técnicas, de tiempo o de presupuesto')}
    </div></section>`;
}

const copiaBtn = (v, txt = 'Copiar') => `<button type="button" class="btn sec chico" data-act="copiar-prompt" data-v="${v}">${txt}</button>`;
function panelPrompt() {
  const P = promptsPrototipo(S);
  const pre = (v) => `<pre class="prompt" data-pp="${v}">${esc(P[v])}</pre>`;
  const var_ = (v, t, d) => `<div class="var"><div><b>${t}</b><small>${d}</small></div>${copiaBtn(v)}</div><details class="pegar"><summary>Ver texto</summary>${pre(v)}</details>`;
  return `<section class="pp"><h3>Prompt para hacer su prototipo digital <small>(para pegar en Claude, ChatGPT o Gemini)</small></h3>
    <p class="lead2">Lo ideal: que todos terminen con un prototipo digital. Si nadie en el equipo programa, este prompt lo hace por ustedes.</p>
    <p class="nota">Se arma solo con su usuario, su pregunta, su raíz con estrella y su idea elegida. Completen lo que falte y copien.</p>
    ${campo('prototipo.tarea', 'Lo que debe poder hacer el usuario en la prueba', { area: true, rows: 2, max: 200, ph: 'Una tarea, p. ej. «reportar lo que pasó y saber qué sigue»' })}
    <div class="btns">${copiaBtn('maestro', 'Copiar prompt')}</div>
    <details class="pegar" open><summary>Vista previa del prompt</summary>${pre('maestro')}</details>
    <p class="fl pp-var">Si el equipo no hace pantalla, tres versiones cortas</p>
    ${var_('storyboard', 'Storyboard', '6 viñetas: qué ve, hace y siente el usuario')}
    ${var_('guion', 'Guion de servicio', '3 frases de quien atiende y 3 respuestas, para actuarlo en 2 minutos')}
    ${var_('ajuste', 'Ajuste después de probar', 'Usa sus aprendizajes y su cambio del paso «Prueba cruzada»')}
  </section>`;
}
function refrescarPrompts() { if (!$('[data-pp]')) return; const P = promptsPrototipo(S); document.querySelectorAll('[data-pp]').forEach((e) => { e.textContent = P[e.dataset.pp]; }); }

function bucleTxt() { const a = S.arbol; return tiene(a.bucleA) || tiene(a.bucleB) ? `${esc(a.bucleA || 'A')} → ${esc(a.bucleB || 'B')} → ${esc(a.bucleA || 'A')}` : 'A → B → A'; }
function starRaiz() { const a = S.arbol; const r = a.estrella !== null ? a.raices[a.estrella] : null; return r && tiene(r.t) ? `<p class="recuerdo"><b>Su raíz con estrella:</b> ${esc(r.t)}</p>` : ''; }
function detalleReto() {
  const r = RETOS.find((x) => x.id === S.reto.id); if (!r) return '';
  return `<article class="ficha-reto"><p class="fl">La persona y su problema</p><p>${esc(r.quien)}</p><p class="dato">${esc(r.dato)}</p><p>${esc(r.dtxt)}</p>${r.nota ? `<p class="nota">${esc(r.nota)}</p>` : ''}<p class="fuente">Fuente: ${esc(r.fuente)}</p><p class="fl">La pregunta detonante</p><p class="q">${esc(r.q)}</p></article>`;
}

// ---------- panel de IA ----------
const rolDe = (p) => PASOS_IA[p].rol;
function panelIA(cfg) {
  return `<section class="ia" data-paso="${cfg.paso}"><h3>IA como <span>${rolDe(cfg.paso)}</span></h3><p>${cfg.ayuda}</p>
    <label class="f"><span class="fl">Algo más que quieran pedirle <small>(opcional)</small></span><input type="text" class="extra" maxlength="300" placeholder="Ej.: enfócate en el trayecto de noche"></label>
    <div class="btns"><button type="button" class="btn rojo solo-ia" data-act="ia">Pedir a la IA</button><button type="button" class="btn sec" data-act="prompt">Copiar prompt para mi IA</button></div>
    <p class="solo-copia nota">En esta copia no hay IA integrada: copien el prompt y péguenlo en ChatGPT, Claude o Gemini.</p>
    <p class="msg" role="status"></p>
    <div class="salida" hidden><div class="txt"></div><div class="btns"><button type="button" class="btn chico" data-act="usar">Usar esto</button><button type="button" class="btn sec chico" data-act="copiar">Copiar</button></div></div>
    ${campo(cfg.paso + '.ia', 'Apuntes de la IA', { area: true, rows: 3, ph: 'Lo que quieran conservar, revisado por ustedes', max: 4000 })}</section>`;
}
function panelPantalla() {
  const h = S.prototipo.html;
  return `<section class="ia" data-paso="prototipo"><h3>IA como <span>constructora</span>: una pantalla</h3><p>Opcional. Genera UNA pantalla de baja fidelidad (gris, boceto) a partir de su pregunta y su idea. Les sirve para probar, no para entregar.</p>
    <label class="f"><span class="fl">Qué debería mostrar <small>(opcional)</small></span><input type="text" class="extra" maxlength="300" placeholder="Ej.: el momento en que la persona decide si avisa que llegó"></label>
    <div class="btns"><button type="button" class="btn rojo solo-ia" data-act="gen">${h ? 'Generar otra pantalla' : 'Generar una pantalla con IA'}</button><button type="button" class="btn sec" data-act="prompt">Copiar prompt para mi IA</button></div>
    <p class="solo-copia nota">En esta copia no hay IA integrada: copien el prompt y péguenlo en ChatGPT, Claude o Gemini; el HTML que les devuelva se pega abajo.</p>
    <p class="msg" role="status"></p>
    ${h ? `<iframe class="vista" sandbox="allow-scripts" title="Pantalla de baja fidelidad" srcdoc="${esc(h)}"></iframe>
    <div class="btns"><button type="button" class="btn sec chico" data-act="bajar-pantalla">Descargar pantalla</button><button type="button" class="btn sec chico" data-act="quitar-pantalla">Quitar pantalla</button></div>
    <div class="ajuste"><label class="f"><span class="fl">Ajustar <small>(una ronda)</small></span><input type="text" id="ajusteTxt" maxlength="300" placeholder="Ej.: agrega un botón de ayuda y hazlo más simple"></label>
    <div class="btns"><button type="button" class="btn solo-ia" data-act="ajustar"${S.prototipo.ajustado ? ' disabled' : ''}>${S.prototipo.ajustado ? 'Ya usaron su ajuste' : 'Ajustar'}</button><button type="button" class="btn sec" data-act="prompt-ajuste">Copiar prompt de ajuste</button></div></div>` : ''}
    <details class="pegar"><summary>Pegar el HTML que les dio otra IA</summary><textarea id="pegado" rows="4" placeholder="<!DOCTYPE html>…"></textarea><button type="button" class="btn sec chico" data-act="pegar">Mostrar pantalla</button></details></section>`;
}

// ---------- vistas ----------
function htmlInicio() {
  const conEstado = !!S;
  return `<article class="paso inicio"><h1>Del problema público al prototipo</h1>
  <p class="lead">Este es el cuaderno de su equipo. Cada paso del taller tiene pocos campos: llenen los que les sirvan, en el orden que quieran. Al final todo se junta en una ficha para imprimir.</p>
  <form id="entrar" class="entrar"><label class="f"><span class="fl">Nombre de su equipo</span><input type="text" id="nombreEq" maxlength="40" required autocomplete="off" value="${esc(S?.equipo || '')}" placeholder="Ej.: Los de la 7"></label>
  <label class="f solo-codigo"><span class="fl">Código de acceso a la IA</span><small>Lo da quien facilita el taller.</small><input type="text" id="codigoIA" maxlength="60" autocomplete="off" value="${esc(leerLS(LS + 'codigo') || '')}"></label>
  <p class="msg" id="msgInicio" role="status"></p>
  <div class="btns"><button class="btn" type="submit">${conEstado ? 'Entrar' : 'Empezar'}</button><button class="btn sec" type="button" data-act="ejemplo">Ver un equipo de ejemplo</button></div>
  ${conEstado ? '<p class="nota">Si escriben otro nombre se abre otro cuaderno; el anterior queda guardado en este navegador.</p>' : ''}</form>
  <div class="aviso-priv"><b>Antes de escribir.</b> No pongan nombres de personas, teléfonos, cédulas ni datos sensibles: usen casos ficticios. Lo que escriban se guarda solo en este navegador. Cuando le piden algo a la IA, el contenido de su ficha viaja al servidor del taller y al proveedor de IA para generar la respuesta; no se guarda.</div>
  <p class="nota">Todo es opcional. Si algo falla, cada paso tiene «Copiar prompt para mi IA» para usar ChatGPT, Claude o Gemini.</p></article>`;
}

function htmlPaso(p) {
  const i = PASOS.indexOf(p);
  const ant = PASOS[i - 1], sig = PASOS[i + 1];
  return `<article class="paso" data-id="${p.id}"><header><p class="num">Paso ${i + 1} de ${PASOS.length}</p><h1>${p.h}</h1></header>
  <p class="que">${p.que}</p><ol class="como">${p.pasos.map((x) => `<li>${x}</li>`).join('')}</ol>
  ${p.ejemplo ? `<details class="ej"><summary>Ver un ejemplo</summary><div>${p.ejemplo()}</div></details>` : ''}
  <section class="campos">${p.campos()}</section>
  ${p.ia ? panelIA(p.ia) : ''}${p.extra ? p.extra() : ''}${p.id === 'arbol' || p.id === 'redefinir' ? sistemaBloque(S) : ''}
  <nav class="sig">${ant ? `<button type="button" class="btn sec" data-ir="${ant.id}">Anterior: ${ant.t}</button>` : '<span></span>'}${sig ? `<button type="button" class="btn" data-ir="${sig.id}">Siguiente: ${sig.t}</button>` : '<button type="button" class="btn" data-ir="ficha">Ver la ficha final</button>'}</nav></article>`;
}

function fichaHTML(s) {
  const secs = secciones(s);
  const estrella = '<svg class="star" viewBox="0 0 24 24" aria-label="raíz con estrella"><polygon points="12,2 15,9 22,9.5 16.5,14.5 18.5,22 12,18 5.5,22 7.5,14.5 2,9.5 9,9"/></svg>';
  const fecha = new Date().toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });
  if (!secs.length && !s.prototipo.html) return `<h1>Lo que construimos</h1><p class="fe">${esc(s.equipo)} · ${fecha}</p><p class="vacio">Todavía no hay nada que mostrar. Llenen cualquier paso y aparecerá aquí.</p>`;
  const sis = hayDatosSistema(s) ? `<section class="fs fs-sis"><h2>Así se ve su sistema</h2>${sistemaHTML(s)}</section>` : '';
  let puesto = false;
  const vis = () => { if (puesto) return ''; puesto = true; return sis; };
  const grilla = (sec) => `<section class="fs fs-ficha"><h2>${esc(sec.titulo)}</h2><dl class="fr-hoja">${sec.items.map((it) => `<div class="fr-c${/^(1|2|3|10) ·/.test(it.l) ? ' ancha' : ''}"><dt>${esc(it.l)}</dt><dd>${nl(it.t)}</dd></div>`).join('')}</dl></section>`;
  return `<h1>Lo que construimos</h1><p class="fe">${esc(s.equipo)} · ${fecha}</p>` + secs.map((sec) => (sec.id === 'arbol' || sec.id === 'fichareto' ? vis() : '') + (sec.id === 'fichareto' ? grilla(sec) : `<section class="fs"><h2>${esc(sec.titulo)}</h2><dl>${sec.items.map((it) =>
    `<div class="fi${it.estrella ? ' est' : ''}">${it.l ? `<dt>${esc(it.l)}</dt>` : ''}<dd>${it.estrella ? estrella : ''}${nl(it.t)}</dd></div>`).join('')}</dl></section>`)).join('') +
    (s.prototipo.html ? `<section class="fs"><h2>Pantalla de baja fidelidad</h2><iframe class="vista" sandbox="allow-scripts" title="Pantalla" srcdoc="${esc(s.prototipo.html)}"></iframe></section>` : '');
}
function htmlFicha() {
  return `<div class="acciones no-print"><button type="button" class="btn" data-act="imprimir">Imprimir / Guardar PDF</button><button type="button" class="btn sec" data-act="bajar-html">Descargar HTML</button><button type="button" class="btn sec" data-act="copiar-texto">Copiar como texto</button>
  <button type="button" class="btn sec" data-act="exportar">Exportar JSON</button><button type="button" class="btn sec" data-act="importar">Importar JSON</button><button type="button" class="btn borrar" data-act="borrar">Borrar todo</button>
  <input type="file" id="archivo" accept=".json,application/json" hidden></div><article id="ficha" class="ficha">${fichaHTML(S)}</article>`;
}

// ---------- render ----------
function render() {
  const v = S?.vista || 'inicio';
  const p = PASOS.find((x) => x.id === v);
  $('#main').innerHTML = p ? htmlPaso(p) : v === 'ficha' && S ? htmlFicha() : htmlInicio();
  ligados(); navegacion(); scrollTo(0, 0); $('#main').focus({ preventScroll: true });
}
function navegacion() {
  const v = S?.vista || 'inicio';
  const hechos = S ? PASOS.filter((p) => p.tiene()).length : 0;
  $('#equipoTxt').textContent = S?.equipo || '';
  $('#progTxt').textContent = S ? `${hechos} de ${PASOS.length} pasos con contenido` + (sinGuardado ? ' · no se puede guardar en este navegador: exporten el JSON' : '') : '';
  $('#progSeg').innerHTML = S ? PASOS.map((p) => `<i class="${p.tiene() ? 'on' : ''}"></i>`).join('') : '';
  $('#nav').hidden = !S;
  $('#nav').innerHTML = S ? `<button class="ni${v === 'inicio' ? ' act' : ''}" data-ir="inicio"><span class="nn">·</span>Inicio</button>` +
    PASOS.map((p, i) => `<button class="ni${v === p.id ? ' act' : ''}" data-ir="${p.id}"><span class="nn${p.tiene() ? ' on' : ''}">${i + 1}</span>${p.t}</button>`).join('') +
    `<button class="ni fin${v === 'ficha' ? ' act' : ''}" data-ir="ficha"><span class="nn">F</span>Ficha final</button>` : '';
  document.body.classList.toggle('con-ia', api.ok && api.ia);
  document.body.classList.toggle('con-codigo', api.ok && api.codigo);
}
function ir(v) { if (S) { S.vista = v; guardar(); } else if (v !== 'inicio') return; render(); }

// ---------- utilidades ----------
let toastT;
function aviso(txt) { const e = $('#aviso') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'aviso', role: 'status' })); e.textContent = txt; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); }
async function copiar(txt) {
  try { await navigator.clipboard.writeText(txt); return true; } catch {
    const ta = Object.assign(document.createElement('textarea'), { value: txt }); ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch {} ta.remove(); return ok;
  }
}
function descargar(nombre, contenido, tipo) { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([contenido], { type: tipo })), download: nombre }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
const msg = (panel, txt, err = true) => { const m = panel.querySelector('.msg'); m.textContent = txt; m.classList.toggle('err', err && !!txt); };
const estadoPara = (paso) => { const c = structuredClone(S); if (paso !== 'ajuste' && c.prototipo.html) c.prototipo.html = '(hay una pantalla)'; return c; };
function limpiarHTML(t) {
  const a = t.search(/<!doctype html|<html[\s>]/i); if (a < 0) return null;
  const z = t.toLowerCase().lastIndexOf('</html>');
  return t.slice(a, z > a ? z + 7 : undefined).trim();
}

// ---------- llamada a la IA ----------
async function correrIA(paso, extra, enTexto) {
  armar(paso, estadoPara(paso), extra, window.PROMPTS); // valida antes de llamar al servidor
  const h = { 'Content-Type': 'application/json' }; const cod = leerLS(LS + 'codigo'); if (cod) h['X-Taller-Code'] = cod;
  let r;
  try { r = await fetch(API + '/api/ia', { method: 'POST', headers: h, body: JSON.stringify({ paso, estado: estadoPara(paso), extra }) }); }
  catch { throw new Error('No se pudo conectar con la IA. Usen «Copiar prompt para mi IA».'); }
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || `Error ${r.status}. Usen «Copiar prompt para mi IA».`); }
  const rd = r.body.getReader(), dec = new TextDecoder(); let buf = '', texto = '', fin = null;
  for (;;) {
    const { done, value } = await rd.read(); if (done) break;
    buf += dec.decode(value, { stream: true }); let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (!l.startsWith('data:')) continue;
      let o; try { o = JSON.parse(l.slice(5)); } catch { continue; }
      if (o.error) throw new Error(o.error);
      if (o.t) { texto += o.t; enTexto?.(texto); }
      if (o.fin) fin = o;
    }
  }
  if (!texto.trim()) throw new Error('La IA no devolvió texto. Intenten de nuevo o usen «Copiar prompt para mi IA».');
  return { texto, cortado: fin?.fin === 'length' };
}
const fmt = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
let ultimo = '';
async function pedir(panel) {
  if (corriendo) return; const paso = panel.dataset.paso; const extra = panel.querySelector('.extra')?.value || '';
  const sal = panel.querySelector('.salida'), txt = sal?.querySelector('.txt');
  msg(panel, ''); corriendo = true; document.body.classList.add('ocupado');
  try {
    if (sal) { sal.hidden = false; txt.innerHTML = '<span class="pensando">La IA está pensando…</span>'; }
    else msg(panel, 'Generando la pantalla… puede tardar uno o dos minutos.', false);
    let r = await correrIA(paso, extra, (t) => { if (txt) txt.innerHTML = fmt(limpiarTexto(t)); });
    if (!PASOS_IA[paso].html) {
      r.texto = limpiarTexto(r.texto);
      if (pareceIngles(r.texto)) { // se coló inglés: un único reintento automático
        txt.innerHTML = '<span class="pensando">La respuesta salió con palabras en inglés; pidiéndola de nuevo…</span>';
        try { const r2 = await correrIA(paso, extra, (t) => { if (txt) txt.innerHTML = fmt(limpiarTexto(t)); }); r2.texto = limpiarTexto(r2.texto); r = r2; } catch { txt.innerHTML = fmt(r.texto); }
        if (pareceIngles(r.texto)) msg(panel, 'Aún quedan palabras en inglés; revisen antes de usarla.');
      }
    }
    if (paso === 'prototipo') {
      const h = limpiarHTML(r.texto); if (!h) throw new Error('La IA no devolvió una pantalla válida. Intenten de nuevo.');
      S.prototipo.html = h; S.prototipo.ajustado = false; guardar(); render();
      return aviso(r.cortado ? 'La pantalla quedó cortada; pidan otra.' : 'Pantalla lista.');
    }
    ultimo = r.texto; if (r.cortado) msg(panel, 'La respuesta quedó cortada. Pueden usar lo que llegó o intentar de nuevo.');
  } catch (e) { if (sal) sal.hidden = true; msg(panel, e.message); }
  finally { corriendo = false; document.body.classList.remove('ocupado'); }
}
async function ajustar(panel) {
  if (corriendo) return; const instr = $('#ajusteTxt').value; msg(panel, ''); corriendo = true; document.body.classList.add('ocupado');
  try {
    msg(panel, 'Ajustando la pantalla…', false);
    const r = await correrIA('ajuste', instr, null);
    const h = limpiarHTML(r.texto); if (!h) throw new Error('La IA no devolvió una pantalla válida. Intenten de nuevo.');
    S.prototipo.html = h; S.prototipo.ajustado = true; guardar(); render(); aviso('Pantalla ajustada.');
  } catch (e) { msg(panel, e.message); } finally { corriendo = false; document.body.classList.remove('ocupado'); }
}
async function copiarPrompt(panel, paso) {
  try { const m = armar(paso, estadoPara(paso), paso === 'ajuste' ? $('#ajusteTxt')?.value : panel.querySelector('.extra')?.value, window.PROMPTS);
    msg(panel, ''); aviso((await copiar(m.texto)) ? 'Prompt copiado. Péguenlo en su IA.' : 'No se pudo copiar; seleccionen el texto a mano.'); } catch (e) { msg(panel, e.message); }
}

// ---------- ficha: exportar, importar, borrar ----------
async function htmlAutonomo() {
  const css = await fetch('styles.css').then((r) => r.text()).catch(() => '');
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Lo que construimos · ${esc(S.equipo)}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;600;800&family=Caveat:wght@500;700&display=swap"><style>${css}</style></head><body class="solo-ficha"><article id="ficha" class="ficha">${fichaHTML(S)}</article></body></html>`;
}
function importar(texto) {
  let o; try { o = JSON.parse(texto); } catch { return aviso('Ese archivo no es un JSON válido.'); }
  o = o?.estado || o; if (!o || typeof o.equipo !== 'string' || !slug(o.equipo)) return aviso('Ese archivo no es un cuaderno del taller.');
  const id = slug(o.equipo);
  if (cargar(id) && !confirm(`Ya hay datos de «${o.equipo}» en este navegador. ¿Reemplazarlos con los del archivo?`)) return;
  S = mezclar(estadoInicial(o.equipo), o); S.vista = 'ficha'; guardarYa(); render(); aviso('Cuaderno importado.');
}

// Redibuja solo el visual del sistema (no toca los campos, así no se pierde el foco).
function vivo(k) { ligados(); refrescarPrompts(); if (!/^(arbol|redefinir)\./.test(k)) return; const c = $('[data-sistema]'); if (c) c.innerHTML = sistemaHTML(S); }

// Equipo de ejemplo (ficticio), en un cuaderno aparte: no pisa el del equipo.
async function verEjemplo(vista = 'ficha') {
  let o; try { o = await fetch('ejemplo.json').then((r) => r.json()); } catch { return aviso('No se pudo cargar el ejemplo.'); }
  guardarYa();
  const g = cargar(slug(o.equipo));
  S = mezclar(estadoInicial(o.equipo), g || o); S.vista = ['arbol', 'redefinir', 'prototipo', 'ficha'].includes(vista) ? vista : 'ficha';
  guardarYa(); render();
}

// ---------- eventos ----------
document.addEventListener('input', (e) => {
  const k = e.target.dataset?.k; if (!k || !S || e.target.type === 'radio') return;
  set(k, e.target.value); guardar();
  if (k.startsWith('arbol.bucle')) $('#bucle').innerHTML = bucleTxt();
  vivo(k); navegacion();
});
document.addEventListener('change', (e) => {
  const el = e.target, k = el.dataset?.k; if (!k || !S) return;
  if (el.type === 'radio') { set(k, el.dataset.num ? Number(el.value) : el.value); guardar(); vivo(k); navegacion(); }
  else if (el.tagName === 'SELECT') { set(k, el.value); guardar(); vivo(k); }
});
document.addEventListener('change', (e) => { if (e.target.id === 'archivo' && e.target.files[0]) e.target.files[0].text().then(importar); });
document.addEventListener('submit', (e) => {
  if (e.target.id !== 'entrar') return; e.preventDefault();
  const nombre = $('#nombreEq').value.trim(), id = slug(nombre);
  if (!id) return ($('#msgInicio').textContent = 'Escriban el nombre de su equipo.');
  escribirLS(LS + 'codigo', ($('#codigoIA')?.value || '').trim());
  const g = cargar(id);
  if (S && slug(S.equipo) === id) { S.equipo = nombre; } else S = g ? mezclar(estadoInicial(g.equipo || nombre), g) : estadoInicial(nombre);
  if (!g && !(S && S.vista !== 'inicio')) S.vista = 'reto';
  if (S.vista === 'inicio') S.vista = 'reto';
  guardarYa(); render();
});
document.addEventListener('click', (e) => {
  const nav = e.target.closest('[data-ir]'); if (nav) return ir(nav.dataset.ir);
  const b = e.target.closest('[data-act]'); if (!b || (!S && b.dataset.act !== 'ejemplo')) return;
  const a = b.dataset.act, panel = b.closest('.ia');
  if (a === 'reto') { S.reto.id = b.dataset.id === 'otro' ? 'otro' : Number(b.dataset.id); guardar(); const y = scrollY; render(); scrollTo(0, y); }
  else if (a === 'frase') { const p = S.pluma; if (![p.p, p.l, p.m, p.a].some(tiene)) return aviso('Llenen primero P, L, M o A.'); S.pluma.frase = `Nos enfocamos en ${p.p || '[persona]'}, en ${p.l || '[lugar]'}, cuando ${p.m || '[momento]'}${tiene(p.a) ? ' y tienen que ' + p.a : ''}.`; guardar(); const y = scrollY; render(); scrollTo(0, y); }
  else if (a === 'agregar') { const l = S.arbol[b.dataset.lista]; l.push({ t: '', n: b.dataset.lista === 'ramas' ? 'evento' : 'estructura' }); guardar(); const y = scrollY; render(); scrollTo(0, y); }
  else if (a === 'quitar') {
    const l = S.arbol[b.dataset.lista], i = Number(b.dataset.i); if (l.length <= 1) return;
    l.splice(i, 1);
    if (b.dataset.lista === 'raices') { const s = S.arbol.estrella; if (s === i) S.arbol.estrella = null; else if (s > i) S.arbol.estrella = s - 1; }
    guardar(); const y = scrollY; render(); scrollTo(0, y);
  }
  else if (a === 'ejemplo') verEjemplo();
  else if (a === 'copiar-prompt') copiar(promptsPrototipo(S)[b.dataset.v]).then((ok) => aviso(ok ? 'Prompt copiado. Péguenlo en su IA.' : 'No se pudo copiar; seleccionen el texto a mano.'));
  else if (a === 'ia') pedir(panel);
  else if (a === 'gen') pedir(panel);
  else if (a === 'ajustar') ajustar(panel);
  else if (a === 'prompt') copiarPrompt(panel, panel.dataset.paso);
  else if (a === 'prompt-ajuste') copiarPrompt(panel, 'ajuste');
  else if (a === 'usar') { const p = panel.dataset.paso; S[p].ia = (S[p].ia ? S[p].ia + '\n\n' : '') + ultimo; guardar(); const t = panel.querySelector(`[data-k="${p}.ia"]`); t.value = S[p].ia; t.focus(); aviso('Agregado a sus apuntes. Revísenlo antes de usarlo.'); }
  else if (a === 'copiar') copiar(ultimo).then((ok) => aviso(ok ? 'Copiado.' : 'No se pudo copiar.'));
  else if (a === 'pegar') { const h = limpiarHTML($('#pegado').value); if (!h) return msg(panel, 'No encontré una página HTML en lo que pegaron.'); S.prototipo.html = h; S.prototipo.ajustado = false; guardar(); render(); }
  else if (a === 'bajar-pantalla') descargar(`pantalla-${slug(S.equipo)}.html`, S.prototipo.html, 'text/html');
  else if (a === 'quitar-pantalla') { if (confirm('¿Quitar la pantalla generada?')) { S.prototipo.html = ''; S.prototipo.ajustado = false; guardar(); render(); } }
  else if (a === 'imprimir') print();
  else if (a === 'bajar-html') htmlAutonomo().then((h) => descargar(`ficha-${slug(S.equipo)}.html`, h, 'text/html'));
  else if (a === 'copiar-texto') copiar(`LO QUE CONSTRUIMOS · ${S.equipo}\n\n` + (fichaTexto(S) || '(vacío)')).then((ok) => aviso(ok ? 'Ficha copiada como texto.' : 'No se pudo copiar.'));
  else if (a === 'exportar') descargar(`taller-${slug(S.equipo)}.json`, JSON.stringify({ app: 'taller', version: 1, estado: S }, null, 1), 'application/json');
  else if (a === 'importar') $('#archivo').click();
  else if (a === 'borrar') {
    if (!confirm(`¿Borrar TODO lo de «${S.equipo}» en este navegador? No se puede deshacer. Si quieren conservarlo, primero exporten el JSON.`)) return;
    try { localStorage.removeItem(LS + slug(S.equipo)); localStorage.removeItem(LS + 'ultimo'); } catch {}
    S = null; render(); aviso('Todo borrado.');
  }
});

// ---------- arranque ----------
async function sondear() {
  try { const r = await fetch(API + '/api/health', { signal: AbortSignal.timeout(4000) }); const j = await r.json(); if (r.ok && j.ok === true) api = { ok: true, ia: !!j.ia, codigo: !!j.codigo }; } catch {}
  document.body.classList.toggle('con-ia', api.ok && api.ia); document.body.classList.toggle('con-codigo', api.ok && api.codigo);
}
const ult = leerLS(LS + 'ultimo'), g = ult && cargar(ult);
if (g && typeof g.equipo === 'string') S = mezclar(estadoInicial(g.equipo), g);
const ej = /^#ejemplo(?:=(\w+))?$/.exec(location.hash);
if (ej) verEjemplo(ej[1]); else render();
sondear();
