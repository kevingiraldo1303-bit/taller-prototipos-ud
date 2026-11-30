// «Así se ve su sistema»: iceberg → árbol → raíz con estrella → brecha → pregunta, hecho con los datos del equipo.
import { NIVELES, esc } from './nucleo.js';

const T = (x) => String(x ?? '').trim();
const ESTRELLA = '<polygon points="12,2 15,9 22,9.5 16.5,14.5 18.5,22 12,18 5.5,22 7.5,14.5 2,9.5 9,9"/>';
const estrella = (cls) => `<svg class="${cls}" viewBox="0 0 24 24" aria-label="raíz con estrella" role="img">${ESTRELLA}</svg>`;
const NIVEL_ORDEN = Object.keys(NIVELES);

export function hayDatosSistema(s) {
  const a = s.arbol, r = s.redefinir;
  return !!(T(a.tronco) || a.ramas.some((x) => T(x.t)) || a.raices.some((x) => T(x.t)) || T(r.brecha) || T(r.pregunta));
}

function iceberg(a) {
  const causas = [
    ...a.ramas.map((r) => ({ t: T(r.t), n: r.n, star: false })),
    ...a.raices.map((r, i) => ({ t: T(r.t), n: r.n, star: a.estrella === i && !!T(r.t) })),
  ].filter((c) => c.t);
  const banda = (n) => {
    const xs = causas.filter((c) => c.n === n);
    const cuerpo = xs.length
      ? xs.map((c) => `<p class="ice-c"><span class="ice-n">${esc(NIVELES[n])}</span><b title="${esc(c.t)}">${c.star ? estrella('star') : ''}${esc(c.t)}</b></p>`).join('')
      : `<p class="ice-c faint"><span class="ice-n">${esc(NIVELES[n])}</span></p>`;
    return `<div class="ice-b ice-${n}${xs.length > 1 ? ' multi' : ''}">${cuerpo}</div>`;
  };
  return `<div class="ice">
    <svg viewBox="0 0 300 520" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <rect x="0" y="200" width="300" height="320" fill="#e6e6e3"/>
      <polygon points="150,14 118,40 100,34 70,90 48,150 30,200 14,260 24,340 60,420 120,480 190,500 250,460 285,380 296,300 284,230 270,200 258,140 232,95 205,50 178,30" fill="#fff" stroke="#111" stroke-width="4" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
      <line x1="0" y1="200" x2="300" y2="200" stroke="#111" stroke-width="5" vector-effect="non-scaling-stroke"/>
    </svg>
    <span class="ice-lado arriba">Lo que vemos</span><span class="ice-lado abajo">Lo que no vemos</span>
    ${NIVEL_ORDEN.map(banda).join('')}</div>`;
}

function caja(txt, cls, ph, star) {
  const t = T(txt);
  return t ? `<div class="${cls}" title="${esc(t)}">${star ? estrella('star') : ''}<span>${esc(t)}</span></div>` : `<div class="${cls} faint">${esc(ph)}</div>`;
}

function arbol(a) {
  const ramas = a.ramas.map((r) => `<div class="arb-r">${caja(r.t, 'arb-caja rama', 'una rama')}${T(r.t) ? `<small>${esc(NIVELES[r.n])}</small>` : ''}</div>`).join('');
  const raices = a.raices.map((r, i) => `<div class="arb-r">${caja(r.t, 'arb-caja raiz', 'una raíz', a.estrella === i && !!T(r.t))}${T(r.t) ? `<small>${esc(NIVELES[r.n])}</small>` : ''}</div>`).join('');
  const act = [['Sufren', a.sufren], ['Deciden', a.deciden], ['Bloquean', a.bloquean]].filter(([, v]) => T(v));
  const bucle = T(a.bucleA) || T(a.bucleB) ? `${esc(T(a.bucleA) || 'A')} → ${esc(T(a.bucleB) || 'B')} → ${esc(T(a.bucleA) || 'A')}` : '';
  return `<div class="arb">
    <div class="arb-fila">${ramas}</div><i class="arb-lin"></i>
    ${caja(a.tronco, 'arb-caja tronco', 'su tronco')}<i class="arb-lin"></i>
    <div class="arb-suelo"><span>suelo</span></div>
    <div class="arb-fila">${raices}</div></div>
    <p class="arb-act">${act.length ? act.map(([l, v]) => `<span title="${esc(T(v))}"><b>${l}</b> ${esc(T(v))}</span>`).join('') : '<span class="faint">sufren · deciden · bloquean</span>'}</p>
    ${bucle ? `<p class="arb-bucle"><b>Bucle</b> ${bucle}</p>` : ''}`;
}

function pregunta(s) {
  const a = s.arbol, r = a.estrella !== null ? a.raices[a.estrella] : null, usu = T(a.usuario);
  const raiz = r && T(r.t) ? T(r.t) : '', brecha = T(s.redefinir.brecha), preg = T(s.redefinir.pregunta);
  if (!raiz && !brecha && !preg && !usu) return '<p class="faint sis-vacio">Cuando marquen una raíz con estrella y escriban su brecha y su pregunta, aparecerán aquí.</p>';
  const flecha = '<svg class="flecha-v" viewBox="0 0 20 28" aria-hidden="true"><path d="M10 1v22M3 16l7 9 7-9" fill="none" stroke="#111" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const paso = (cls, rot, txt) => `<div class="${cls}">${rot ? `<small>${rot}</small>` : ''}<p title="${esc(txt)}">${esc(txt)}</p></div>`;
  const partes = [];
  if (raiz) partes.push(`<div class="p3-raiz">${estrella('star amarilla')}<div><small>La raíz con estrella</small><p title="${esc(raiz)}">${esc(raiz)}</p></div></div>`);
  if (brecha) partes.push(paso('p3-brecha', 'La brecha', brecha));
  if (preg) partes.push(paso('p3-preg', 'Nuestra pregunta', preg));
  const u = usu ? `<p class="p3-usu" title="${esc(usu)}"><b>Usuario:</b> ${esc(usu)}</p>` : '';
  return `<div class="p3">${partes.join(flecha)}${u}</div>`;
}

function flecha(txt) {
  return `<div class="sis-flecha" aria-hidden="true"><span>${esc(txt)}</span><svg viewBox="0 0 60 24"><path d="M2 12h52M44 3l11 9-11 9" fill="none" stroke="#111" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>`;
}

export function sistemaHTML(s) {
  const a = s.arbol;
  const panel = (n, t, sub, cuerpo, cls = '') => `<div class="sis-p ${cls}"><h3><span>${n}</span>${t}</h3><p class="sis-sub">${sub}</p>${cuerpo}</div>`;
  return `<div class="sis">
    ${panel(1, 'El iceberg', 'lo que se ve y lo que no', iceberg(a), 'p-ice')}${flecha('mismas causas, en árbol')}
    ${panel(2, 'El árbol', 'tronco, ramas y raíces', arbol(a), 'p-arb')}${flecha('la raíz con estrella')}
    ${panel(3, 'De la raíz a la pregunta', 'lo que vamos a atacar', pregunta(s), 'p-preg')}</div>`;
}

// Bloque para los pasos (se actualiza en vivo sin tocar los campos).
export const sistemaBloque = (s) => `<section class="sis-wrap"><h2>Así se ve su sistema</h2><p class="nota">Se arma solo con lo que escriben. Si algo se ve raro, vuelvan a los campos de arriba.</p><div data-sistema>${sistemaHTML(s)}</div></section>`;
