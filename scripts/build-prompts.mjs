// Genera public/prompts.js a partir de prompts/*.md, para que la copia estática (GitHub Pages)
// pueda armar los prompts sin servidor. Se ejecuta con `npm run prompts` y antes de `npm test`.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

export function construir() {
  const dir = path.join(RAIZ, 'prompts');
  const P = {};
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.md')).sort()) {
    P[f.slice(0, -3)] = fs.readFileSync(path.join(dir, f), 'utf8').trim();
  }
  return '// Generado por scripts/build-prompts.mjs desde prompts/*.md. No editar a mano.\nwindow.PROMPTS = ' + JSON.stringify(P, null, 1) + ';\n';
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  fs.writeFileSync(path.join(RAIZ, 'public', 'prompts.js'), construir());
  console.log('public/prompts.js actualizado');
}
