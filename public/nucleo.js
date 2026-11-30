// Lógica compartida entre el navegador y el servidor: datos de los retos, estado, ficha y prompts.
// Es un módulo ES sin dependencias para que funcione igual en GitHub Pages y en Node.

export const NIVELES = { evento: 'Evento', patron: 'Patrón', estructura: 'Estructura', modelo: 'Modelo mental' };

// Los cinco retos del taller (mismos textos de la «Pared de retos» y de las fichas de la presentación).
export const RETOS = [
  { id: 1, titulo: 'Llegar a clase sin miedo', pared: 'Volver a casa de noche sin miedo',
    quien: 'Valentina, 20 años, sale de clase a las 9 p. m. y vuelve a Bosa en TransMilenio. Cambia de ruta según el día y, si algo pasa, probablemente no denuncia.',
    dato: '70,6 %', dtxt: 'sentía inseguridad en el transporte público en 2024; en 2023 era 67,5 %', nota: '',
    fuente: 'Encuesta de Percepción y Victimización, Cámara de Comercio de Bogotá, vía El Espectador (jun. 2025)',
    q: '¿Cómo podríamos lograr que quienes estudian de noche en el centro lleguen a casa sintiéndose seguros y sepan qué hacer si algo pasa?' },
  { id: 2, titulo: 'Bogotá se ahoga en su basura', pared: 'Que la basura termine reciclada, no en la esquina',
    quien: 'Don Hernán recicla en Santa Fe. Cada mañana encuentra bolsas rotas y escombros en la esquina que limpió ayer, y el material mezclado se paga menos.',
    dato: '+18,96 %', dtxt: 'subió el arrojo clandestino diario: de 813 a 968 toneladas por día', nota: 'El dato cambia según cómo se cuente.',
    fuente: 'UAESP, vía Portal Bogotá (7 ene. 2026)',
    q: '¿Cómo podríamos lograr que lo que sale de nuestra casa o de la universidad termine reciclado y no en la esquina?' },
  { id: 3, titulo: 'Hablar de lo que pesa', pared: 'Pedir ayuda sin sentir que no es para tanto',
    quien: 'Camilo, 21 años, trabaja medio tiempo y estudia de noche. Duerme poco, debe plata del semestre y siente que no puede decírselo a nadie. Lo que hace es seguir.',
    dato: '781 → 10.165', dtxt: 'notificaciones de ideación suicida, 18 a 28 años, Bogotá: 2015 → 2025', nota: 'Son notificaciones, no personas. Trabajamos el sistema, no casos personales; no pidan testimonios. Tengan a mano la Línea 106 y el contacto de Bienestar. Cualquier equipo puede cambiar de reto sin dar explicaciones.',
    fuente: 'Conteo propio sobre datos abiertos (Secretaría de Salud)',
    q: '¿Cómo podríamos lograr que un estudiante que la está pasando mal encuentre ayuda a tiempo, sin sentir que «no es para tanto» o que lo van a juzgar?' },
  { id: 4, titulo: 'Respirar de camino a clase', pared: 'Respirar mejor yendo a clase',
    quien: 'Sofía pedalea por la Avenida Primero de Mayo y llega tosiendo y con los ojos irritados. La app dice «moderada» y no sabe si es seguro ni a quién exigirle algo.',
    dato: '33,2 µg/m³', dtxt: 'de PM2.5 en Carvajal–Sevillana en 2024; la norma colombiana es 25', nota: '',
    fuente: 'Informe Anual de Calidad del Aire 2024, RMCAB (Secretaría de Ambiente)',
    q: '¿Cómo podríamos lograr que quienes se mueven por Bogotá respiren mejor y entiendan qué pueden hacer, ellos y la ciudad?' },
  { id: 5, titulo: 'Primer empleo, ¿dónde?', pared: 'Conseguir la primera experiencia laboral',
    quien: 'Daniela, séptimo semestre, mandó 40 hojas de vida. Piden «dos años de experiencia» hasta para prácticas, y su trabajo en un call center no cuenta.',
    dato: '17,4 % vs 9,7 %', dtxt: 'desempleo juvenil frente al total en Bogotá en 2024: casi el doble', nota: 'La nota no precisa el rango de edad.',
    fuente: 'Bogotá en Cifras 2025, vía Portal Bogotá (7 oct. 2025)',
    q: '¿Cómo podríamos lograr que un estudiante de últimos semestres consiga su primera experiencia laboral relevante antes de graduarse?' },
];

// Pasos con IA: rol que le asigna la presentación a cada actividad. `html` = devuelve una pantalla, no texto.
export const PASOS_IA = {
  pluma: { rol: 'investigadora' },
  arbol: { rol: 'abogada del diablo' },
  redefinir: { rol: 'crítica' },
  crazy8: { rol: 'generadora de ideas' },
  prototipo: { rol: 'constructora', html: true },
  ajuste: { rol: 'constructora', html: true },
  prueba: { rol: 'usuario simulado' },
  pitch: { rol: 'entrenadora de pitch' },
};

export const estadoInicial = (equipo = '') => ({
  v: 1, equipo, vista: 'inicio',
  reto: { id: null, otro: '' },
  pluma: { p: '', l: '', m: '', a: '', frase: '', ia: '' },
  arbol: {
    tronco: '', ramas: [{ t: '', n: 'evento' }, { t: '', n: 'patron' }], raices: [{ t: '', n: 'estructura' }, { t: '', n: 'modelo' }],
    estrella: null, sufren: '', deciden: '', bloquean: '', bucleA: '', bucleB: '', usuario: '', dondeProbar: '', ia: '',
  },
  redefinir: { brecha: '', pregunta: '', ia: '' },
  ficha: { nombre: '', poblacion: '', causasExtra: '', actores: '', datos: '', intentos: '', cambio: '', indicador: '', restricciones: '' },
  pares: { no_ven: '', potente: '', incorporar: '' },
  crazy8: { ideas: Array(8).fill(''), elegida: null, porque: '', ia: '' },
  prototipo: { formato: '', descripcion: '', tarea: '', html: '', ajustado: false, ia: '' },
  prueba: { aprend: ['', '', ''], cambio: '', ia: '' },
  pitch: { gancho: '', problema: '', solucion: '', asi: '', llamado: '', ia: '' },
});

// Mezcla `src` sobre `base` conservando la forma de `base` (sirve para cargar y para importar JSON).
export function mezclar(base, src) {
  if (Array.isArray(base)) {
    if (!Array.isArray(src)) return base;
    const obj = base[0] && typeof base[0] === 'object';
    const out = src.slice(0, 12).map((x) => (obj ? mezclar(base[0], x) : String(x ?? '')));
    while (!obj && out.length < base.length) out.push('');
    return out;
  }
  if (base && typeof base === 'object') {
    const o = {};
    for (const k of Object.keys(base)) o[k] = mezclar(base[k], src && typeof src === 'object' ? src[k] : undefined);
    return o;
  }
  return src === undefined || src === null ? base : (typeof base === 'number' || typeof base === 'boolean' || base === null ? src : String(src));
}

export const slug = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const t = (x) => String(x ?? '').trim();

// Resúmenes que se arman con lo que el equipo ya escribió en pasos anteriores.
export function causasAuto(s) {
  const a = s.arbol;
  return a.raices.map((r, i) => ({ t: t(r.t), n: r.n, star: a.estrella === i })).filter((c) => c.t)
    .sort((x, y) => Number(y.star) - Number(x.star))
    .map((c) => (c.star ? '★ ' : '') + c.t + ' (' + NIVELES[c.n].toLowerCase() + ')').join('\n');
}
export function actoresAuto(s) {
  const a = s.arbol;
  return [t(a.deciden) && 'Deciden: ' + t(a.deciden), t(a.bloquean) && 'Bloquean: ' + t(a.bloquean)].filter(Boolean).join('\n');
}
const unir = (...xs) => xs.map(t).filter(Boolean).join('\n');

// Los 10 campos de la «Ficha de reto» (fuente: material/ficha-reto-y-prompts.md).
export function fichaReto(s) {
  const f = s.ficha || {};
  const cambio = unir(f.cambio, t(f.indicador) && 'Indicador: ' + t(f.indicador));
  return [
    ['Nombre del reto', f.nombre], ['Pregunta reto', s.redefinir.pregunta], ['Problemática', s.redefinir.brecha],
    ['Usuario y población', unir(s.arbol.usuario, f.poblacion)], ['Causas', unir(causasAuto(s), f.causasExtra)],
    ['Actores', unir(actoresAuto(s), f.actores)], ['Datos y recursos', f.datos], ['Intentos previos', f.intentos],
    ['Cambio esperado', cambio], ['Restricciones', f.restricciones],
  ].map(([campo, x], i) => ({ n: i + 1, campo, t: t(x) })).filter((c) => c.t);
}

// Prompt maestro para prototipar sin saber programar (fuente: material/ficha-reto-y-prompts.md).
export function contextoPrototipo(s) {
  const a = s.arbol, c = s.crazy8, r = a.estrella !== null ? a.raices[a.estrella] : null;
  const v = (x, ph) => t(x) || '[' + ph + ']';
  return [
    '- Nuestro usuario: ' + v(a.usuario, 'escriban su usuario'),
    '- Pregunta reto: ' + v(s.redefinir.pregunta, 'escriban su pregunta reto'),
    '- Causa raíz que atacamos: ' + v(r?.t, 'marquen su raíz con estrella'),
    '- Idea elegida: ' + v(c.elegida !== null ? c.ideas[c.elegida] : '', 'elijan una idea del Crazy 8'),
    '- Lo que debe poder hacer el usuario en la prueba: ' + v(s.prototipo.tarea, 'una tarea, p. ej. «reportar lo que pasó y saber qué sigue»'),
  ].join('\n');
}
export function promptsPrototipo(s) {
  const ctx = contextoPrototipo(s), u = s.prueba;
  const maestro = `Actúa como diseñador de producto. Quiero un prototipo de BAJA FIDELIDAD, digital y clicable, para probarlo hoy con una persona real.

Contexto (lo escribimos nosotros):
${ctx}

Hazlo así:
1. Un solo archivo HTML con CSS y JavaScript dentro, sin librerías externas, que funcione al abrirlo en el navegador del celular.
2. Entre 3 y 5 pantallas, en escala de grises, estilo boceto (wireframe), letra grande, botones claros. Nada de colores de marca ni logos.
3. Todo en español de Colombia, sin palabras en inglés. Datos de ejemplo inventados, sin datos personales reales.
4. Que se pueda recorrer de principio a fin con clics (botón «Atrás» incluido) y una pantalla final que diga qué pasa después.
5. No pongas funciones que no estén en la idea. Si algo no está claro, toma la opción más simple y dímelo al final en 3 viñetas.

Al final, explícame en 3 pasos cómo abrirlo en el celular para probarlo.`;
  const aprend = u.aprend.map(t).filter(Boolean).join('; ') || '[3 aprendizajes]';
  return {
    maestro,
    storyboard: `Con este contexto:\n${ctx}\nEscribe un storyboard de 6 viñetas: qué ve, qué hace y qué siente el usuario en cada una. Una línea por viñeta, todo en español de Colombia, sin inventar cifras ni fuentes.`,
    guion: `Con este contexto:\n${ctx}\nEscribe un guion de 3 frases para la persona que atiende y 3 respuestas posibles del usuario, para actuarlo en 2 minutos. Todo en español de Colombia.`,
    ajuste: `Probamos el prototipo con una persona. Lo que pasó: ${aprend}. Cambia solo esto: ${t(u.cambio) || '[un cambio]'}. Devuélveme el archivo completo.`,
  };
}

// La ficha como lista de secciones; de aquí salen la vista, el texto y el contexto que ve la IA.
export function secciones(s, { completo = false } = {}) {
  const out = [];
  const add = (id, titulo, items) => { items = items.filter((i) => t(i.t)); if (items.length) out.push({ id, titulo, items }); };

  const reto = RETOS.find((r) => r.id === s.reto?.id);
  if (reto) add('reto', 'El reto', [{ t: reto.titulo }, { l: 'La persona', t: reto.quien }, { l: 'Pregunta detonante de la ficha', t: reto.q }]);
  else add('reto', 'El reto', [{ t: s.reto?.otro }]);

  const p = s.pluma;
  add('pluma', 'Nuestro enfoque (PLUMA)', [{ l: 'Frase', t: p.frase }, { l: 'Personas', t: p.p }, { l: 'Lugares', t: p.l }, { l: 'Momentos', t: p.m }, { l: 'Actividades', t: p.a }]);

  const a = s.arbol;
  const it = [{ l: 'Tronco', t: a.tronco }];
  a.ramas.forEach((r) => it.push({ l: 'Rama · ' + NIVELES[r.n], t: r.t }));
  a.raices.forEach((r, i) => it.push({ l: 'Raíz · ' + NIVELES[r.n], t: r.t, estrella: a.estrella === i && !!t(r.t) }));
  it.push({ l: 'Sufren', t: a.sufren }, { l: 'Deciden', t: a.deciden }, { l: 'Bloquean', t: a.bloquean });
  if (t(a.bucleA) || t(a.bucleB)) it.push({ l: 'Bucle', t: [t(a.bucleA), t(a.bucleB), t(a.bucleA)].filter(Boolean).join(' → ') });
  add('arbol', 'El sistema', it);
  add('usuario', 'Nuestro usuario', [{ l: 'Usuario', t: a.usuario }, { l: 'Dónde lo encontramos para probar', t: a.dondeProbar }]);

  add('fichareto', 'Ficha de reto', fichaReto(s).map((c) => ({ l: c.n + ' · ' + c.campo, t: c.t, estrella: false })));
  add('pares', 'Lo que dijeron los pares', [{ l: '¿Qué no estamos viendo?', t: s.pares.no_ven }, { l: 'Lo más potente es…', t: s.pares.potente }, { l: 'Comentario que incorporamos', t: s.pares.incorporar }]);

  const c = s.crazy8; const ideas = c.ideas.map(t);
  const items = [];
  if (completo) ideas.forEach((x, i) => items.push({ l: 'Idea ' + (i + 1), t: x }));
  if (c.elegida !== null && t(ideas[c.elegida])) items.push({ l: 'Idea elegida', t: ideas[c.elegida] });
  items.push({ l: 'Por qué esta idea', t: c.porque });
  add('crazy8', 'La idea elegida', items);

  const pr = s.prototipo;
  add('prototipo', 'El prototipo', [{ l: 'Formato', t: pr.formato }, { l: 'Qué es y cómo se usa', t: pr.descripcion }, { l: 'Lo que debe poder hacer el usuario en la prueba', t: pr.tarea }, { l: 'Pantalla', t: pr.html ? 'Hay una pantalla de baja fidelidad generada con IA.' : '' }]);

  const u = s.prueba;
  add('prueba', 'Lo que aprendimos de la prueba', [...u.aprend.map((x, i) => ({ l: 'Aprendizaje ' + (i + 1), t: x })), { l: 'El cambio que haríamos', t: u.cambio }]);

  const g = s.pitch;
  add('pitch', 'Nuestro pitch (5 casillas)', [{ l: '1 · Gancho', t: g.gancho }, { l: '2 · Problema', t: g.problema }, { l: '3 · Solución', t: g.solucion }, { l: '4 · Así funciona', t: g.asi }, { l: '5 · Llamado a la acción', t: g.llamado }]);
  return out;
}

export function fichaTexto(s, opc) {
  return secciones(s, opc).map((sec) => sec.titulo.toUpperCase() + '\n' + sec.items.map((i) => (i.l ? i.l + ': ' : '') + t(i.t) + (i.estrella ? ' [raíz con estrella]' : '')).join('\n')).join('\n\n');
}

// Qué necesita cada paso para poder pedirle algo a la IA.
export function requiere(paso, s, extra = '') {
  const hay = (x) => t(x);
  const reto = RETOS.some((r) => r.id === s.reto?.id) || hay(s.reto?.otro);
  const pregunta = hay(s.redefinir?.pregunta);
  const idea = s.crazy8.elegida !== null && hay(s.crazy8.ideas[s.crazy8.elegida]);
  const proto = hay(s.prototipo.descripcion) || s.prototipo.html;
  switch (paso) {
    case 'pluma': return reto ? null : 'Primero elijan un reto (o escriban el suyo) en el paso «El reto».';
    case 'arbol': return hay(s.arbol.tronco) ? null : 'Escriban al menos el tronco del árbol.';
    case 'redefinir': return pregunta || hay(s.redefinir.brecha) ? null : 'Escriban la brecha o una primera versión de su pregunta.';
    case 'crazy8': return pregunta ? null : 'Primero escriban su pregunta «¿Cómo podríamos…?» en el paso «Redefinir».';
    case 'prototipo': return pregunta || idea || hay(s.prototipo.descripcion) ? null : 'Escriban su pregunta, elijan una idea o cuenten qué quieren mostrar.';
    case 'ajuste': return !s.prototipo.html ? 'Primero generen una pantalla.' : hay(extra) ? null : 'Escriban qué quieren cambiar.';
    case 'prueba': return proto ? null : 'Describan primero su prototipo.';
    case 'pitch': return pregunta || proto ? null : 'Escriban al menos su pregunta o describan su prototipo.';
    default: return 'Paso desconocido.';
  }
}

const RECORDATORIO = '\n\nRECORDATORIO FINAL: responde solo en español de Colombia, sin palabras en inglés ni en otro idioma. No uses caracteres chinos, japoneses ni coreanos. No uses marcado wiki ni HTML en el texto (nada de [[ ]] ni de etiquetas). No inventes fuentes, cifras, documentos, nombres de archivo ni enlaces. Entrega solo la respuesta final.';
const RECORDATORIO_HTML = '\n\nRECORDATORIO FINAL: todos los textos visibles de la pantalla van en español de Colombia, sin palabras en inglés. Sin caracteres chinos, japoneses ni coreanos. No inventes cifras, fuentes ni enlaces. Entrega solo el HTML.';

// ---------- red de seguridad para lo que devuelve la IA ----------
// Deja solo el texto visible: quita razonamiento (<think>), marcado wiki ([[File:x|y]] -> y), enlaces y etiquetas HTML.
// Es idempotente y sirve sobre texto parcial (streaming): se puede llamar con el acumulado cada vez.
export function limpiarTexto(x) {
  let s = String(x ?? '');
  s = s.replace(/<think(?:ing)?>[\s\S]*?<\/think(?:ing)?>/gi, '');   // bloque completo
  s = s.replace(/<think(?:ing)?>[\s\S]*$/i, '');                      // abierto, aún sin cerrar
  s = s.replace(/^[\s\S]*?<\/think(?:ing)?>/i, '');                   // cierre suelto: lo anterior era razonamiento
  s = s.replace(/\[\[(?:file|archivo|image|imagen|category|categoría):[^\]\n|]*\]\]/gi, '');   // [[File:x]] sin texto visible
  s = s.replace(/\[\[(?:[^\]|\[]*\|)?([^\]|\[]*)\]\]/g, (m, vis) => vis);   // [[x|y]] -> y, [[x]] -> x
  s = s.replace(/\[\[|\]\]/g, '');                                      // restos sueltos
  s = s.replace(/\[([^\]\n]+)\]\((?:https?:\/\/|www\.)[^)\s]*\)/g, '$1');     // [texto](url) -> texto
  s = s.replace(/\bhttps?:\/\/[^\s)>\]]+/gi, '');                         // enlaces sueltos (no se confía en ellos)
  s = s.replace(/<br\s*\/?>/gi, '\n');
  s = s.replace(/<\/?[a-z][a-z0-9-]*(?:\s[^<>]*)?\/?>/gi, '').replace(/<!--[\s\S]*?-->/g, '');
  return s.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').replace(/ {2,}/g, ' ').trim();
}

// ¿La respuesta se coló al inglés? Cuenta palabras funcionales que en español no existen.
const INGLES = new Set(['the', 'and', 'or', 'with', 'of', 'for', 'is', 'are', 'that', 'this', 'which', 'from', 'have', 'should', 'would', 'could', 'but', 'into', 'not', 'was', 'were', 'will', 'between', 'within', 'through', 'about', 'because', 'their', 'they', 'where', 'when', 'what', 'how', 'who', 'each', 'other', 'such', 'only', 'also', 'more', 'less', 'using', 'based', 'need', 'needs', 'users', 'people', 'access', 'process', 'improve', 'intervene', 'ensure', 'allow', 'help', 'blocked', 'accidents', 'conflicts', 'passages']);
export function pareceIngles(x) {
  const palabras = String(x ?? '').toLowerCase().match(/\p{L}+/gu) || [];
  return palabras.filter((w) => INGLES.has(w)).length >= 2;
}

// Arma el prompt de un paso. `P` = objeto { sistema, pluma, arbol, ... } (md en el servidor, window.PROMPTS en el navegador).
export function armar(paso, s, extra, P) {
  if (!PASOS_IA[paso] || !P?.[paso]) throw new Error('Paso desconocido.');
  const falta = requiere(paso, s, extra);
  if (falta) throw new Error(falta);
  const ficha = fichaTexto(s, { completo: true }) || '(el equipo aún no ha llenado nada)';
  const ex = t(extra) ? 'INSTRUCCIÓN DEL EQUIPO\n' + t(extra) : '';
  const user = P[paso].replace('{{FICHA}}', () => ficha).replace('{{EXTRA}}', () => ex).replace('{{HTML}}', () => s.prototipo.html || '') + (PASOS_IA[paso].html ? RECORDATORIO_HTML : RECORDATORIO);
  const system = P.sistema;
  return { system, user, texto: system + '\n\n---\n\n' + user };
}
