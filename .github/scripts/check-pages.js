#!/usr/bin/env node
/**
 * Comprueba que:
 *  - index.html e ingles.html existen.
 *  - No hay ids duplicados en ninguna pagina.
 *  - Las dos paginas tienen la misma estructura de etiquetas (paridad ES/EN).
 *  - Los marcadores [COMPLETAR: ...] estan presentes en ambas, para que el
 *    owner no se losinga ninguno al traducir.
 *
 * Sale con codigo 1 si algo falla.
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..', '..');
const pages = ['index.html', 'ingles.html'];
let failed = false;

function fail(msg) {
  console.error('::error::' + msg);
  failed = true;
}

const contents = {};
for (const page of pages) {
  const file = path.join(root, page);
  if (!fs.existsSync(file)) {
    fail(`${page} no existe`);
    continue;
  }
  contents[page] = fs.readFileSync(file, 'utf8');
}

if (Object.keys(contents).length !== pages.length) process.exit(1);

// --- ids unicos ---
for (const [page, html] of Object.entries(contents)) {
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  const seen = new Set();
  const dup = new Set();
  for (const id of ids) {
    if (seen.has(id)) dup.add(id);
    seen.add(id);
  }
  if (dup.size) fail(`${page}: ids duplicados -> ${[...dup].join(', ')}`);
  else console.log(`OK ${page}: ${ids.length} ids, sin duplicados`);
}

// --- paridad de estructura ---
function skeleton(html) {
  const body = html.replace(/<!--[\s\S]*?-->/g, '');
  return [...body.matchAll(/<\/?([a-zA-Z][a-zA-Z0-9]*)/g)].map(m => m[1].toLowerCase());
}
const a = skeleton(contents['index.html'] || '');
const b = skeleton(contents['ingles.html'] || '');
if (a.length !== b.length) {
  fail(`paridad ES/EN: distinto numero de etiquetas (ES ${a.length}, EN ${b.length})`);
} else {
  const mismatch = a.findIndex((tag, i) => tag !== b[i]);
  if (mismatch !== -1) {
    fail(`paridad ES/EN: difieren en la etiqueta #${mismatch} ("${a[mismatch]}" vs "${b[mismatch]}")`);
  } else {
    console.log(`OK paridad ES/EN: ${a.length} etiquetas identicas`);
  }
}

// --- marcadores COMPLETAR ---
for (const [page, html] of Object.entries(contents)) {
  const markers = [...html.matchAll(/\[COMPLETAR:[^\]]*\]/g)].map(m => m[0]);
  console.log(`${page}: ${markers.length} marcadores [COMPLETAR]`);
}
const ma = (contents['index.html'] || '').match(/\[COMPLETAR:/g) || [];
const mb = (contents['ingles.html'] || '').match(/\[COMPLETAR:/g) || [];
if (ma.length !== mb.length) {
  fail(`paridad de marcadores: ES ${ma.length} vs EN ${mb.length}`);
}

if (failed) process.exit(1);
console.log('Todas las comprobaciones pasaron.');
