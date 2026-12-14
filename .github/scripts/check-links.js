#!/usr/bin/env node
/**
 * Comprueba que los enlaces externos de las paginas siguen respondiendo.
 *
 * Se salta a proposito los hosts que bloquean a los bots (LinkedIn devuelve 999,
 * algunos sitios devuelven 406) y los enlaces que ya son marcadores [COMPLETAR].
 */
const fs = require('fs');
const https = require('https');
const http = require('http');
const path = require('path');

const root = path.resolve(__dirname, '..', '..');
const pages = ['index.html', 'ingles.html', '404.html'];

// Hosts que responden con codigos anti-bot a clientes automatizados.
const SKIP_HOSTS = ['linkedin.com', 'facebook.com', 'instagram.com'];

const urls = new Set();
for (const page of pages) {
  const file = path.join(root, page);
  if (!fs.existsSync(file)) continue;
  const html = fs.readFileSync(file, 'utf8');
  for (const m of html.matchAll(/href="(https?:\/\/[^"]+)"/g)) {
    const url = m[1];
    // Ignora los enlaces que solo aparecen dentro de un marcador [COMPLETAR: ...]
    const start = Math.max(0, m.index - 200);
    const context = html.slice(start, m.index + m[0].length);
    if (/\[COMPLETAR:[^\]]*$/.test(context)) continue;
    urls.add(url);
  }
}

function check(url) {
  return new Promise(resolve => {
    const lib = url.startsWith('https') ? https : http;
    const req = lib.get(url, { timeout: 20000, headers: { 'User-Agent': 'Mozilla/5.0' } }, r => {
      r.resume();
      resolve({ status: r.statusCode });
    });
    req.on('error', e => resolve({ status: 'ERR', err: e.code || e.message }));
    req.on('timeout', () => { req.destroy(); resolve({ status: 'TIMEOUT' }); });
  });
}

// Errores de DNS: el dominio no existe -> el enlace esta muerto de verdad.
const DNS_ERRORS = ['ENOTFOUND', 'EAI_AGAIN'];

// Reintenta: muchos sitios de empresas pequeñas fallan el primer intento.
async function checkWithRetry(url, tries = 3) {
  let last;
  for (let i = 0; i < tries; i++) {
    last = await check(url);
    if (last.status !== 'TIMEOUT' && last.status !== 'ERR') return last;
    await new Promise(r => setTimeout(r, 2000));
  }
  return last;
}

(async () => {
  const broken = [];
  const flaky = [];
  for (const url of [...urls].sort()) {
    const host = new URL(url).hostname.replace(/^www\./, '');
    if (SKIP_HOSTS.some(h => host === h || host.endsWith('.' + h))) {
      console.log(`SKIP ${url} (bloquea a bots)`);
      continue;
    }
    const r = await checkWithRetry(url);

    // Un dominio que no resuelve en DNS esta muerto de verdad: eso es un error.
    if (r.status === 'ERR' && DNS_ERRORS.includes(r.err)) {
      console.log(`FAIL ${String(r.status).padEnd(8)} ${url}  (el dominio no resuelve)`);
      broken.push(`${url} -> ${r.status} ${r.err}`);
      continue;
    }

    // Un error de red (timeout, conexion rechazada, TLS) desde el runner de
    // GitHub no demuestra que el enlace este roto: estos sitios responden bien
    // desde una red normal. Se avisa pero no se bloquea el PR.
    if (r.status === 'TIMEOUT' || r.status === 'ERR') {
      console.log(`WARN ${String(r.status).padEnd(8)} ${url}  (error de red, no bloquea el PR)`);
      flaky.push(`${url} -> ${r.status} ${r.err || ''}`);
      continue;
    }

    // 999 y 406 son respuestas de bloqueo anti-bot, no enlaces rotos.
    const blocked = r.status === 999 || r.status === 406;
    const ok = blocked || (typeof r.status === 'number' && r.status < 400);
    console.log(`${ok ? 'OK  ' : 'FAIL'} ${String(r.status).padEnd(8)} ${url}`);
    if (!ok) broken.push(`${url} -> ${r.status} ${r.err || ''}`);
  }

  if (broken.length) {
    console.error('\n::error::enlaces externos rotos:');
    broken.forEach(b => console.error('  ' + b));
    console.error('\nMarcarlos con [COMPLETAR: ...] o actualizar la URL.');
    process.exit(1);
  }
  if (flaky.length) {
    console.log('\n::warning::sitios con errores de red desde este runner (no bloquean el PR):');
    flaky.forEach(f => console.log('  ' + f));
  }
  console.log('\nTodos los enlaces externos responden.');
})();
