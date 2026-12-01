// Renders real Stackword screens at 1080x1920 with headless Chrome (CDP over WebSocket, no extra packages).
// Usage: npm run screenshots  (or: node scripts/store-screenshots.mjs [wwwDir] [outDir] [onlyShotName])
// Needs Google Chrome installed. Builds nothing itself: run `node scripts/build-web.mjs` first (npm run screenshots does).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import os from 'node:os';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const [wwwArg, outArg, only] = process.argv.slice(2);
const www = path.resolve(wwwArg || path.join(root, 'www')), out = path.resolve(outArg || path.join(root, 'store/screenshots'));
fs.mkdirSync(out, {recursive: true});
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));

// Static server for www/
const types = {'.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.css': 'text/css', '.png': 'image/png'};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(www, p);
  if (!f.startsWith(path.resolve(www)) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, {'content-type': types[path.extname(f)] || 'application/octet-stream'}); fs.createReadStream(f).pipe(res);
}).listen(8731);

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'stackword-shots-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=9333', `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', '--mute-audio', 'about:blank'], {stdio: 'ignore'});

async function cdpConnect() {
  for (let i = 0; i < 150; i++) {
    try { const list = await (await fetch('http://127.0.0.1:9333/json')).json(); const pg = list.find(t => t.type === 'page'); if (pg) return pg.webSocketDebuggerUrl; } catch {}
    await sleep(200);
  }
  throw new Error('Chrome did not start');
}
const ws = new WebSocket(await cdpConnect());
await new Promise(r => ws.addEventListener('open', r));
let id = 0; const pending = new Map();
ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, m => m.error ? rej(new Error(method + ': ' + m.error.message)) : res(m.result)); ws.send(JSON.stringify({id: i, method, params})); });
const evaluate = async expr => { const r = await send('Runtime.evaluate', {expression: expr, awaitPromise: true, returnByValue: true}); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };

await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', {width: 360, height: 720, deviceScaleFactor: 3, mobile: true});
await send('Emulation.setScrollbarsHidden', {hidden: true});

// Progress that looks like a few weeks of play: a 12-day daily streak (not yet solved today), level 24 reached.
const FAKE = new Date(2026, 11, 15, 10, 30).getTime();
function storeFor({lang = 'en', theme = 'light', level = 23}) {
  const daily = {};
  const d = new Date(FAKE); d.setDate(d.getDate() - 1);
  for (let k = 0; k < 12; k++) { const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; daily[key] = {moves: 12 + (k % 5), hints: 0}; d.setDate(d.getDate() - 1); }
  const stars = {}; for (let i = 0; i < level; i++) stars[i] = i % 7 === 4 ? 2 : 3;
  return {level, daily, muted: true, haptics: false, hints: 5, stars, best: {}, mode: 'lock', lang, theme, freezes: 1};
}

async function load(storeObj) {
  // Look like the Android app: Capacitor present (hides the claude.ai-only leaderboard), no ad/billing plugins.
  const init = `localStorage.setItem('stackword.v1', ${JSON.stringify(JSON.stringify(storeObj))});
    window.Capacitor = {isNativePlatform: () => true, Plugins: {}};
    (() => { const OFF = ${FAKE} - Date.now(), R = Date;
      class D extends R { constructor(...a){ super(...(a.length ? a : [R.now() + OFF])); } static now(){ return R.now() + OFF; } }
      window.Date = D; })();`;
  const {identifier} = await send('Page.addScriptToEvaluateOnNewDocument', {source: init});
  await send('Page.navigate', {url: 'http://127.0.0.1:8731/?' + Math.random()});
  for (let i = 0; i < 100; i++) { await sleep(150); try { if (await evaluate(`document.readyState === 'complete' && !!document.getElementById('btnPlay') && !document.getElementById('home').hidden`)) break; } catch {} }
  await sleep(500);
  await send('Page.removeScriptToEvaluateOnNewDocument', {identifier});
  await evaluate('document.fonts.ready.then(() => true)');
}

// Solve the current level with a beam search (same rules as the game) and return the move list.
const SOLVER = `window.__solve = (p, mode) => {
  const lockRule = mode === 'lock';
  const score = st => { let c = st.rem.size; st.tubes.forEach((t, i) => { if (st.locked && st.locked.has(i)) return; let best = 0;
    for (const w of st.rem){ let k = 0; while (k < t.length && k < w.length && t[k] === w[k]) k++; if (k > best) best = k; } c += (t.length - best) * 2; }); return c; };
  const key = st => st.tubes.map(t => t.join('')).join('|') + '#' + (st.locked ? [...st.locked].sort().join(',') : '');
  let beam = [{tubes: p.tubes.map(t => t.slice()), rem: new Set(p.words), locked: lockRule ? new Set() : null, path: []}];
  const seen = new Set([key(beam[0])]);
  for (let depth = 0; depth < 150; depth++){
    const next = [];
    for (const st of beam){ const T = st.tubes.length;
      for (let a = 0; a < T; a++){ if ((st.locked && st.locked.has(a)) || !st.tubes[a].length) continue;
        for (let b = 0; b < T; b++){ if (b === a || (st.locked && st.locked.has(b)) || st.tubes[b].length >= p.cap) continue;
          const r = applyMove(st.tubes, st.rem, a, b, st.locked); const path = st.path.concat([[a, b]]);
          if (!r.remaining.size) return path;
          const n = {tubes: r.tubes, rem: r.remaining, locked: r.locked, path}; const k = key(n);
          if (seen.has(k)) continue; seen.add(k); n.s = score(n); next.push(n); } } }
    next.sort((x, y) => x.s - y.s); beam = next.slice(0, 200);
  }
  return null;
};`;

const tap = i => evaluate(`document.querySelector('#shelf [data-i="${i}"]').click(), true`);
const isBusy = () => evaluate(`!!document.querySelector('#intro:not([hidden])') `);

// 'all' plays the whole solution; 'half' stops once at least one word is locked past the halfway point, then lifts the next tile.
async function playMoves(level, lang, mode) {
  await evaluate(SOLVER);
  const moves = await evaluate(`__solve(levelPuzzle(${level}, 'lock', '${lang}'), 'lock')`);
  if (!moves) throw new Error('no solution');
  for (let k = 0; k < moves.length; k++) {
    const [a, b] = moves[k];
    const before = await evaluate(`document.querySelectorAll('#shelf .tube.locked').length`);
    await tap(a); await sleep(120); await tap(b); await sleep(700);
    const after = await evaluate(`document.querySelectorAll('#shelf .tube.locked').length`);
    if (after > before && k < moves.length - 1) await sleep(2200);
    if ((mode === 'half' || mode === 'calm') && k < moves.length - 1) {
      const locked = await evaluate(`document.querySelectorAll('#shelf .tube.locked').length`);
      if (locked >= 1 && k >= Math.floor(moves.length / 2) - 1) { if (mode === 'half') { await tap(moves[k + 1][0]); await sleep(350); } return; }
    }
  }
}

async function startLevel() {
  await evaluate(`document.getElementById('btnPlay').click(), true`);
  await sleep(3200); // theme reveal + deal-in animation
}

async function shot(name) {
  const {data} = await send('Page.captureScreenshot', {format: 'png', captureBeyondViewport: false});
  fs.writeFileSync(path.join(out, name + '.png'), Buffer.from(data, 'base64'));
  console.log('saved', name);
}

const plans = {
  // 1. A level in progress: one word locked, a tile lifted.
  async '01-level-in-progress'() {
    await load(storeFor({level: 23})); await startLevel();
    const rest = await playMoves(23, 'en', 'half');
    await sleep(400);
  },
  // 2. The theme reveal at the start of a level.
  async '02-theme-reveal'() {
    await load(storeFor({level: 23}));
    await evaluate(`document.getElementById('btnPlay').click(), true`);
    await sleep(700);
  },
  // 3. A finished level: every tube locked, result sheet.
  async '03-level-complete'() {
    await load(storeFor({level: 23})); await startLevel();
    await playMoves(23, 'en', 'all');
    await sleep(2600);
  },
  // 4. Home screen with the daily streak.
  async '04-home-streak'() { await load(storeFor({level: 23})); await sleep(600); },
  // 5. Dark mode, level in progress.
  async '05-dark-mode'() {
    await load(storeFor({level: 17, theme: 'dark'})); await startLevel();
    await playMoves(17, 'en', 'calm');
    await sleep(400);
  },
  // 6. Polish.
  async '06-polish'() {
    await load(storeFor({level: 20, lang: 'pl'})); await startLevel();
    await playMoves(20, 'pl', 'half');
    await sleep(400);
  },
};

for (const [name, run] of Object.entries(plans)) {
  if (only && name !== only) continue;
  await run(); await shot(name);
}
ws.close(); chrome.kill(); server.close();
