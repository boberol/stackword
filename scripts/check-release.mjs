// Release gate: refuses a Play Store build while anything below would break a Play policy or ship test values.
// Run by `npm run android:bundle`; run it alone with `npm run check:release`.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const problems = [], notes = [];

const cfg = JSON.parse(read('config/monetization.json'));
for (const k of ['admobAppId', 'rewardedAdUnitId', 'interstitialAdUnitId']) {
  if (cfg[k].startsWith('ca-app-pub-3940256099942544')) problems.push(`config/monetization.json: ${k} is still Google's TEST ID. Put your own AdMob ID there.`);
}
if (cfg.interstitial.firstLevel < 3) problems.push('Interstitials must not appear in the first levels (firstLevel should be at least 3).');

if (read('docs/privacy-policy.html').includes('CONTACT_EMAIL_PLACEHOLDER')) problems.push('docs/privacy-policy.html: replace CONTACT_EMAIL_PLACEHOLDER with your contact email (Play requires a working contact).');

const vars = read('android/variables.gradle');
const target = +(vars.match(/targetSdkVersion\s*=\s*(\d+)/) || [])[1];
if (!(target >= 36)) problems.push(`android/variables.gradle: targetSdkVersion is ${target}; Google Play requires 36 or higher for new apps and updates.`);

const gradle = read('android/app/build.gradle');
if (!fs.existsSync(path.join(root, 'android/keystore.properties'))) problems.push('android/keystore.properties is missing, so the bundle would be unsigned. See store/RELEASE.md, step 3.');
notes.push(`versionCode ${(gradle.match(/versionCode\s+(\d+)/) || [])[1]}, versionName ${(gradle.match(/versionName\s+"([^"]+)"/) || [])[1]}. Raise versionCode for every upload.`);

for (const plugin of ['@capgo/native-purchases']) {
  const g = fs.readFileSync(path.join(root, 'node_modules', plugin, 'android/build.gradle'), 'utf8');
  const v = +((g.match(/billing_version\s*=\s*"(\d+)/) || [])[1] || 0);
  if (v < 8) problems.push(`${plugin} uses Play Billing Library ${v}; Google Play requires version 8 or newer.`);
  else notes.push(`Play Billing Library ${v} (required: 8+)`);
}

const listing = JSON.parse(read('store/listing.json'));
for (const [lang, l] of Object.entries(listing)) {
  if (lang.startsWith('_')) continue;
  for (const [field, max] of [['title', 30], ['shortDescription', 80], ['fullDescription', 4000]]) {
    const n = [...l[field]].length;
    if (n > max) problems.push(`store/listing.json ${lang}.${field} is ${n} characters (max ${max}).`);
  }
}

for (const n of notes) console.log('  · ' + n);
if (problems.length) {
  console.error('\nNot ready for the Play Store:\n' + problems.map(p => '  ✗ ' + p).join('\n') + '\n');
  process.exit(1);
}
console.log('\nRelease checks passed.');
