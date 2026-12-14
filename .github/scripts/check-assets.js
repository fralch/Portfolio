#!/usr/bin/env node
/**
 * Comprueba que todos los assets locales referenciados por las paginas
 * (img, css, js, href) existen en el repositorio.
 *
 * Ignora las URLs externas (http/https) y las rutas con ancla.
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..', '..');
const pages = ['index.html', 'ingles.html', '404.html'];
let failed = false;

function fail(msg) {
  console.error('::error::' + msg);
  failed = true;
}

const seen = new Set();

for (const page of pages) {
  const file = path.join(root, page);
  if (!fs.existsSync(file)) {
    fail(`${page} no existe`);
    continue;
  }
  const html = fs.readFileSync(file, 'utf8');

  // src="..." y href="..."
  const refs = [...html.matchAll(/\s(?:src|href)="([^"]+)"/g)].map(m => m[1]);

  for (const ref of refs) {
    if (!ref || ref.startsWith('#')) continue;
    if (/^(https?:)?\/\//i.test(ref)) continue;      // URL externa
    if (/^(mailto:|tel:|data:)/i.test(ref)) continue; // esquema especial

    const clean = ref.split('#')[0].split('?')[0];
    if (!clean) continue;

    // Rutas absolutas se resuelven desde la raiz del sitio.
    const target = clean.startsWith('/')
      ? path.join(root, clean)
      : path.join(path.dirname(file), clean);

    const key = path.relative(root, target);
    if (seen.has(key)) continue;
    seen.add(key);

    if (!fs.existsSync(target)) {
      fail(`${page}: referencia a asset inexistente -> ${ref}  (${key})`);
    }
  }
}

console.log(`OK: ${seen.size} assets locales referenciados, todos existen.`);

if (failed) process.exit(1);
console.log('Todas las comprobaciones pasaron.');
