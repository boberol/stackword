// Builds www/ for the Android app from the single-file game (stackword.html):
// adds a full HTML document head, swaps Google Fonts for bundled font files (no network font requests),
// injects the monetization config and src/native.js, and copies the AdMob App ID into the Android project.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const out = path.join(root, 'www');
const cfg = JSON.parse(fs.readFileSync(path.join(root, 'config/monetization.json'), 'utf8'));
// Only `--release` builds (npm run android:bundle) use your real ad units. Every other build shows Google's test ads,
// so you can play your own debug APK without ever tapping a live ad (AdMob suspends accounts for that).
const release = process.argv.includes('--release');
if (!release) {
  cfg.rewardedAdUnitId = 'ca-app-pub-3940256099942544/5224354917';
  cfg.interstitialAdUnitId = 'ca-app-pub-3940256099942544/1033173712';
}
for (const k of Object.keys(cfg)) if (k.startsWith('_')) delete cfg[k];
console.log(release ? 'Release build: real ad units.' : 'Debug build: Google test ads.');

fs.rmSync(out, {recursive: true, force: true});
fs.mkdirSync(path.join(out, 'fonts'), {recursive: true});

// Fonts: Bricolage Grotesque 600/800 and DM Sans 400/500/700, Latin + Latin Extended (Polish, Spanish)
const faces = [];
for (const [pkg, family, weights] of [['bricolage-grotesque', 'Bricolage Grotesque', [600, 800]], ['dm-sans', 'DM Sans', [400, 500, 700]]]) {
  for (const w of weights) for (const subset of ['latin', 'latin-ext']) {
    const file = `${pkg}-${subset}-${w}-normal.woff2`;
    fs.copyFileSync(path.join(root, 'node_modules/@fontsource', pkg, 'files', file), path.join(out, 'fonts', file));
    const range = subset === 'latin'
      ? 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'
      : 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF';
    faces.push(`@font-face{font-family:"${family}";font-style:normal;font-weight:${w};font-display:swap;src:url(fonts/${file}) format("woff2");unicode-range:${range}}`);
  }
}

let page = fs.readFileSync(path.join(root, 'stackword.html'), 'utf8');
page = page.replace(/<link rel="preconnect"[^>]*>\s*/g, '').replace(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^>]*>\s*/g, '');
page = page.replace(/<meta name="claude:viewport-fit-sides"[^>]*>\s*/, '');

const head = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'self' https://localhost capacitor: data: blob:; script-src 'self' 'unsafe-inline' https://localhost capacitor:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' https://localhost capacitor:">
<style>${faces.join('')}
:root{color-scheme:light;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}body{margin:0;font:14px system-ui,sans-serif}img{max-width:100%}[hidden]{display:none!important}
html,body{overscroll-behavior:none}</style>
<script>window.STACKWORD_CONFIG=${JSON.stringify(cfg).replace(/</g, '\\u003c')};</script>
<script src="native.js"></script>
</head><body>`;
fs.writeFileSync(path.join(out, 'index.html'), head + page + '</body></html>');
fs.copyFileSync(path.join(root, 'src/native.js'), path.join(out, 'native.js'));

// AdMob App ID goes into the Android manifest through a string resource.
const strings = path.join(root, 'android/app/src/main/res/values/strings.xml');
if (fs.existsSync(strings)) {
  let xml = fs.readFileSync(strings, 'utf8');
  const tag = `<string name="admob_app_id">${cfg.admobAppId}</string>`;
  xml = /<string name="admob_app_id">[^<]*<\/string>/.test(xml) ? xml.replace(/<string name="admob_app_id">[^<]*<\/string>/, tag) : xml.replace('</resources>', `    ${tag}\n</resources>`);
  fs.writeFileSync(strings, xml);
}

const test = cfg.admobAppId.startsWith('ca-app-pub-3940256099942544');
console.log(`www/ built (${(fs.statSync(path.join(out, 'index.html')).size / 1024).toFixed(0)} KB)${test ? ' - using Google TEST ad IDs' : ''}`);
