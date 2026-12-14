#!/usr/bin/env node
/**
 * Test de regresion del portfolio.
 *
 * Comprueba, en las dos paginas (index.html e ingles.html):
 *  1. Que no haya overflow horizontal en 375px, 768px y 1440px.
 *  2. Que cada categoria del filtro dejas visibles exactamente las tarjetas
 *     que le corresponden.
 *  3. Que no haya errores de consola ni excepciones de JavaScript.
 *
 * Usa Chrome DevTools Protocol por CDP (sin dependencias externas).
 *
 *   node .github/scripts/check-layout.js
 *
 * Salida: codigo 0 si todo pasa, 1 si algo falla.
 */
const { spawn } = require('child_process');
const fs = require('fs');
const net = require('net');
const crypto = require('crypto');
const os = require('os');
const path = require('path');

const BASE = process.env.PORTFOLIO_URL || 'http://localhost:8899';
const WIDTHS = [375, 768, 1440];

// ---------------------------------------------------------------- CDP client
class WS {
  constructor(url) {
    const u = new URL(url);
    this.sock = net.connect(parseInt(u.port, 10), u.hostname);
    this.key = crypto.randomBytes(16).toString('base64');
    this.buf = Buffer.alloc(0);
    this.handlers = [];
    this.ready = new Promise((res, rej) => {
      this.sock.on('error', rej);
      this.sock.on('connect', () => {
        this.sock.write(
          `GET ${u.pathname}${u.search} HTTP/1.1\r\nHost: ${u.host}\r\n` +
          'Upgrade: websocket\r\nConnection: Upgrade\r\n' +
          `Sec-WebSocket-Key: ${this.key}\r\nSec-WebSocket-Version: 13\r\n\r\n`
        );
        const onData = d => {
          if (d.toString('binary').includes('\r\n\r\n')) {
            this.sock.removeListener('data', onData);
            this.sock.on('data', d => { this.buf = Buffer.concat([this.buf, d]); this._parse(); });
            res();
          }
        };
        this.sock.on('data', onData);
      });
    });
  }
  _parse() {
    while (this.buf.length >= 2) {
      const b1 = this.buf[1];
      let len = b1 & 0x7f;
      let off = 2;
      if (len === 126) { if (this.buf.length < 4) return; len = this.buf.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (this.buf.length < 10) return; len = Number(this.buf.readBigUInt64BE(2)); off = 10; }
      if (this.buf.length < off + len) return;
      const payload = this.buf.slice(off, off + len).toString('utf8');
      this.buf = this.buf.slice(off + len);
      try { const msg = JSON.parse(payload); this.handlers.forEach(h => h(msg)); } catch (e) { /* ignore */ }
    }
  }
  send(obj) {
    const data = Buffer.from(JSON.stringify(obj));
    const mask = crypto.randomBytes(4);
    let header;
    if (data.length < 126) header = Buffer.from([0x81, 0x80 | data.length]);
    else if (data.length < 65536) { header = Buffer.alloc(4); header[0] = 0x81; header[1] = 0x80 | 126; header.writeUInt16BE(data.length, 2); }
    else { header = Buffer.alloc(10); header[0] = 0x81; header[1] = 0x80 | 127; header.writeBigUInt64BE(BigInt(data.length), 2); }
    const masked = Buffer.alloc(data.length);
    for (let i = 0; i < data.length; i++) masked[i] = data[i] ^ mask[i % 4];
    this.sock.write(Buffer.concat([header, mask, masked]));
  }
  onMessage(fn) { this.handlers.push(fn); }
  close() { try { this.sock.destroy(); } catch (e) { /* ignore */ } }
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

function findChrome() {
  const candidates = [
    // Windows
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    // Linux
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/snap/bin/chromium',
    // macOS
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
  ];
  for (const c of candidates) if (fs.existsSync(c)) return c;

  // En Linux, Chrome suele estar en el PATH.
  if (process.platform !== 'win32') {
    const { execFileSync } = require('child_process');
    for (const bin of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']) {
      try {
        const p = execFileSync('which', [bin], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
        if (p) return p;
      } catch (e) { /* no está en el PATH */ }
    }
  }
  return null;
}

// ------------------------------------------------------------- expectations
/**
 * Categorias del portafolio. El orden importa: es el orden del nav.
 * Cada categoria debe dejar visibles exactamente las tarjetas indicadas.
 */
const CATEGORIES = [
  { filter: 'all', label: 'Todas / All', expect: 8 },
  { filter: '1', label: 'Sistemas de gestion', expect: 4 },
  { filter: '2', label: 'E-commerce', expect: 2 },
  { filter: '3', label: 'Web institucional', expect: 2 },
];

const PAGES = ['index.html', 'ingles.html'];

(async () => {
  const chrome = findChrome();
  if (!chrome) {
    console.error('::error::no se encontro Chrome ni Edge');
    process.exit(1);
  }

  const userDir = path.join(os.tmpdir(), 'portfolio-ci-chrome-' + Date.now());
  const proc = spawn(chrome, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars',
    '--remote-debugging-port=0', '--no-first-run', '--no-default-browser-check',
    '--disable-dev-shm-usage',
    `--user-data-dir=${userDir}`, '--window-size=1280,900', 'about:blank',
  ], { stdio: ['ignore', 'pipe', 'pipe'] });

  const wsUrl = await new Promise((resolve, reject) => {
    let buf = '';
    const t = setTimeout(() => reject(new Error('timeout esperando el websocket de Chrome')), 30000);
    proc.stderr.on('data', d => {
      buf += d.toString();
      const m = buf.match(/ws:\/\/[^\s]+/);
      if (m) { clearTimeout(t); resolve(m[0]); }
    });
  });

  const ws = new WS(wsUrl);
  await ws.ready;

  let msgId = 0;
  const pending = new Map();
  let consoleErrors = [];
  let exceptions = [];

  ws.onMessage(m => {
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
    if (m.method === 'Runtime.exceptionThrown') {
      exceptions.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    }
    if (m.method === 'Runtime.consoleAPICalled' && (m.params.type === 'error' || m.params.type === 'warning')) {
      consoleErrors.push(m.params.args.map(a => a.value || a.description || '').join(' '));
    }
  });

  const send = (method, params = {}, sessionId) => new Promise(res => {
    const myId = ++msgId;
    pending.set(myId, res);
    ws.send({ id: myId, method, params, sessionId });
  });

  let failed = false;

  for (const page of PAGES) {
    console.log(`\n===== ${page} =====`);

    const t = await send('Target.createTarget', { url: 'about:blank' });
    const at = await send('Target.attachToTarget', { targetId: t.result.targetId, flatten: true });
    const s = at.result.sessionId;
    await send('Page.enable', {}, s);
    await send('Runtime.enable', {}, s);

    const evaluate = async expr => {
      const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }, s);
      if (r.result.exceptionDetails) {
        return 'EVAL_ERROR: ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text);
      }
      return r.result.result.value;
    };

    // ------------------------------------------------ 1. overflow horizontal
    for (const width of WIDTHS) {
      await send('Emulation.setDeviceMetricsOverride',
        { width, height: 900, deviceScaleFactor: 1, mobile: width < 768 }, s);
      await send('Page.navigate', { url: `${BASE}/${page}` }, s);
      await sleep(7000);

      const m = await evaluate(`JSON.stringify({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        bodyScrollWidth: document.body.scrollWidth,
        widest: (function(){
          var max = 0, sel = '';
          var all = document.querySelectorAll('body *');
          for (var i = 0; i < all.length; i++) {
            var r = all[i].getBoundingClientRect();
            if (r.right > max) { max = r.right; sel = all[i].tagName + '.' + (all[i].className || '').toString().split(' ')[0]; }
          }
          return { right: Math.round(max), sel: sel };
        })()
      })`);

      const info = JSON.parse(m);
      const overflow = info.scrollWidth - info.clientWidth;
      const ok = overflow <= 0;
      if (!ok) failed = true;
      console.log(
        `  [${ok ? 'PASS' : 'FAIL'}] overflow @${width}px: scrollWidth=${info.scrollWidth} clientWidth=${info.clientWidth}` +
        ` (delta ${overflow}px)` + (ok ? '' : `  culpable: ${info.widest.sel} right=${info.widest.right}`)
      );
    }

    // ------------------------------------------------ 2. filtro por categoria
    await send('Emulation.setDeviceMetricsOverride',
      { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }, s);
    await send('Page.navigate', { url: `${BASE}/${page}` }, s);
    await sleep(7000);

    const navCount = await evaluate(`document.querySelectorAll('.portfolio-nav li[data-filter]').length`);
    if (navCount !== CATEGORIES.length) {
      failed = true;
      console.log(`  [FAIL] el nav tiene ${navCount} filtros y se esperaban ${CATEGORIES.length}`);
    }

    for (const cat of CATEGORIES) {
      const exists = await evaluate(
        `!!document.querySelector('.portfolio-nav li[data-filter="${cat.filter}"]')`
      );
      if (!exists) {
        failed = true;
        console.log(`  [FAIL] falta el filtro data-filter="${cat.filter}" (${cat.label})`);
        continue;
      }
      await evaluate(`document.querySelector('.portfolio-nav li[data-filter="${cat.filter}"]').click(); 'ok'`);
      await sleep(1600);

      const visible = JSON.parse(await evaluate(`(function(){
        return JSON.stringify(Array.from(document.querySelectorAll('.showcase-item'))
          .filter(function(e){
            var s = getComputedStyle(e);
            var hidden = e.classList.contains('filteredOut') || s.display === 'none'
              || s.visibility === 'hidden' || parseFloat(s.opacity) < 0.05;
            return !hidden && e.offsetParent !== null;
          })
          .map(function(e){ var h = e.querySelector('h4'); return h ? h.textContent.trim() : '?'; }));
      })()`));

      const ok = visible.length === cat.expect;
      if (!ok) failed = true;
      console.log(
        `  [${ok ? 'PASS' : 'FAIL'}] filtro "${cat.filter}" (${cat.label}): ${visible.length} visibles, esperados ${cat.expect}`
      );
      if (!ok) console.log(`         visibles: ${visible.join(', ')}`);
    }

    // ------------------------------------------------ 3. errores de consola
    const realErrors = consoleErrors.filter(e => !/Failed to load resource|net::ERR/i.test(e));
    const realExceptions = exceptions.filter(e => !/Failed to load resource|net::ERR/i.test(e));
    if (realErrors.length || realExceptions.length) {
      failed = true;
      console.log(`  [FAIL] errores de consola: ${realErrors.length}, excepciones: ${realExceptions.length}`);
      realErrors.concat(realExceptions).slice(0, 5).forEach(e => console.log('         ' + e));
    } else {
      console.log('  [PASS] 0 errores de consola y 0 excepciones');
    }
    consoleErrors = [];
    exceptions = [];
  }

  ws.close();
  try { proc.kill(); } catch (e) { /* ignore */ }
  try { fs.rmSync(userDir, { recursive: true, force: true }); } catch (e) { /* ignore */ }

  console.log('\n' + (failed ? '::error::HAY FALLOS' : 'Todo correcto: overflow, filtro y consola.'));
  process.exit(failed ? 1 : 0);
})().catch(e => {
  console.error('::error::' + (e && e.stack ? e.stack : e));
  process.exit(1);
});
