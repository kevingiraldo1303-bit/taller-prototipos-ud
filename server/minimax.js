// Cliente de MiniMax (compatible con OpenAI) con streaming.
// M3.1-Flash siempre piensa: el pensamiento llega en delta.reasoning_content y cuenta dentro de
// max_completion_tokens (si el tope es muy bajo, content llega vacío con finish_reason "length").
const BASE = () => (process.env.MINIMAX_BASE_URL || 'https://api.minimax.io/v1').replace(/\/$/, '');
const MODELO = () => process.env.MINIMAX_MODEL || 'MiniMax-M3.1-Flash';

// effort: profundidad de razonamiento; max: tope de tokens (pensamiento incluido); seg: tiempo máximo.
const TEXTO = { effort: 'medium', max: 16000, seg: 150 };
const PANTALLA = { effort: 'low', max: 24000, seg: 300 };
export const confDe = (html) => (html ? PANTALLA : TEXTO);

export async function generar({ mensajes, html, signal, onTexto, onPensando }) {
  const clave = process.env.MINIMAX_API_KEY;
  if (!clave) throw new Error('SIN_CLAVE');
  const c = confDe(html);
  const cuerpo = JSON.stringify({
    model: MODELO(), messages: mensajes, stream: true,
    max_completion_tokens: c.max, reasoning_effort: process.env.MINIMAX_EFFORT || c.effort,
  });

  let r;
  for (let intento = 0; intento < 2; intento++) {
    r = await fetch(BASE() + '/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${clave}`, 'Content-Type': 'application/json' },
      body: cuerpo,
      signal: AbortSignal.any([signal, AbortSignal.timeout(c.seg * 1000)]),
    });
    if (r.ok || !(r.status === 429 || r.status >= 500) || intento === 1) break;
    await new Promise((s) => setTimeout(s, 2000));
  }
  if (!r.ok) {
    const e = new Error('HTTP_' + r.status);
    e.detalle = (await r.text().catch(() => '')).slice(0, 300);
    throw e;
  }
  if (!(r.headers.get('content-type') || '').includes('event-stream')) {
    // MiniMax a veces responde 200 con un JSON de error (base_resp).
    const j = await r.json().catch(() => ({}));
    const texto = j.choices?.[0]?.message?.content;
    if (texto) { onTexto(texto); return { finish: j.choices[0].finish_reason || 'stop' }; }
    const e = new Error('MINIMAX_' + (j.base_resp?.status_code ?? 'RESPUESTA'));
    e.detalle = JSON.stringify(j).slice(0, 300);
    throw e;
  }

  const dec = new TextDecoder();
  let buf = '', finish = null, caracteres = 0, ultimoAviso = 0;
  for await (const trozo of r.body) {
    buf += dec.decode(trozo, { stream: true });
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const linea = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (!linea.startsWith('data:')) continue;
      const dato = linea.slice(5).trim();
      if (!dato || dato === '[DONE]') continue;
      let o; try { o = JSON.parse(dato); } catch { continue; }
      if (o.base_resp?.status_code) { const e = new Error('MINIMAX_' + o.base_resp.status_code); e.detalle = o.base_resp.status_msg; throw e; }
      const ch = o.choices?.[0]; if (!ch) continue;
      if (ch.delta?.content) { caracteres += ch.delta.content.length; onTexto(ch.delta.content); }
      else if (ch.delta?.reasoning_content && Date.now() - ultimoAviso > 2000) { ultimoAviso = Date.now(); onPensando(); }
      if (ch.finish_reason) finish = ch.finish_reason;
    }
  }
  return { finish: finish || 'stop', vacio: caracteres === 0 };
}
