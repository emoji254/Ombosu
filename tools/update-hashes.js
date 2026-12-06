/* Run this after every change to index.html, sw.js, the manifest or the icons:
     node tools/update-hashes.js           updates them
     node tools/update-hashes.js --check   only checks (GitHub runs this on every push); exits with 1 when something is off
   It keeps three things right that the browser enforces (the same rules build-site.ps1 follows when it makes the site):
   - The Content-Security-Policy in index.html holds a hash of the app's script. An edited script with an old hash is
     refused by the browser and the app does not start at all.
   - The cache name in sw.js is made from the page, the manifest and the icons. A change without a new name never
     reaches phones that have the app installed (they keep the old copy).
   - The export libraries (PDF / Excel) load only when an export needs them: every URL in the app's LIB_URLS has its
     integrity hash from lib-hashes.json in LIB_SRI, and sw.js caches the same list (LIBS). */
const fs = require('fs'), path = require('path'), crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..'), check = process.argv.includes('--check');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const sha = (alg, data, enc) => crypto.createHash(alg).update(data).digest(enc);
const problems = [], changed = [];

// Browsers hash the script with LF line endings, and build-site.ps1 makes the cache name from the page with LF too.
let html = read('index.html').replace(/\r\n/g, '\n'), sw = read('sw.js');

// ---- the script hash in the Content-Security-Policy
const script = html.match(/<script>([\s\S]*?)<\/script>/);
if (!script) problems.push('index.html: the app script (<script> with no attributes) was not found');
else {
  const want = 'sha256-' + sha('sha256', script[1], 'base64');
  const csp = html.match(/script-src '(sha256-[^']+)'/);
  if (!csp) problems.push("index.html: no script-src 'sha256-…' in the Content-Security-Policy");
  else if (csp[1] !== want) {
    if (check) problems.push('index.html: the Content-Security-Policy has an old script hash, so the browser would refuse the app');
    else { html = html.replace(csp[0], `script-src '${want}'`); changed.push('index.html (script hash)'); }
  }
}

// ---- the export libraries: LIB_URLS in the app, their hashes in LIB_SRI, the same list in sw.js
const known = JSON.parse(read('lib-hashes.json').replace(/^﻿/, ''));
const urlsBlock = html.match(/const LIB_URLS = \{([\s\S]*?)\};/);
const sriLine = html.match(/const LIB_SRI = (\{.*\});/);
const urls = urlsBlock ? [...new Set([...urlsBlock[1].matchAll(/'(https:\/\/[^']+)'/g)].map(m => m[1]))] : [];
if (!urlsBlock || !urls.length) problems.push('index.html: the export library list (const LIB_URLS = {…}) was not found');
if (!sriLine) problems.push('index.html: const LIB_SRI = {…}; was not found (build the site with build-site.ps1)');
else {
  const sri = JSON.parse(sriLine[1]);
  for (const url of urls) {
    if (!known[url]) problems.push(`lib-hashes.json has no hash for ${url}`);
    else if (sri[url] !== known[url]) problems.push(`index.html: the integrity hash of ${url} in LIB_SRI is not the one in lib-hashes.json`);
  }
  const extra = Object.keys(sri).filter(u => !urls.includes(u));
  if (extra.length) problems.push('index.html: LIB_SRI has libraries the app does not load: ' + extra.join(', '));
}
const libsLine = sw.match(/const LIBS = (\[.*\]);/);
const libs = libsLine ? JSON.parse(libsLine[1]) : null;
if (!libs) problems.push('sw.js: the LIBS list was not found');
else if (JSON.stringify(libs.slice().sort()) !== JSON.stringify(urls.slice().sort())) problems.push('sw.js: LIBS is not the same list as the export libraries in index.html (LIB_URLS)');

// ---- the files the service worker caches exist, and the cache name follows the page, the manifest and the icons
const shellLine = sw.match(/const SHELL = (\[.*\]);/);
const shell = shellLine ? JSON.parse(shellLine[1].replace(/'/g, '"')) : null;
if (!shell) problems.push('sw.js: the SHELL list was not found');
else {
  const files = shell.filter(f => f !== './'), missing = files.filter(f => !fs.existsSync(path.join(ROOT, f)));
  if (missing.length) problems.push('sw.js caches files that do not exist: ' + missing.join(', '));
  else {
    // As build-site.ps1: the page (after the script hash above), then the other cached files as they are on disk.
    const parts = files.map(f => f === 'index.html' ? Buffer.from(html, 'utf8') : fs.readFileSync(path.join(ROOT, f)));
    const version = 'nyaega-' + sha('sha256', Buffer.concat(parts), 'hex').slice(0, 12);
    const cache = sw.match(/const CACHE = '([^']+)'/);
    if (!cache) problems.push("sw.js: const CACHE = '…' was not found");
    else if (cache[1] !== version) {
      if (check) problems.push('sw.js: the cache name is out of date, so installed copies of the app would not update');
      else { sw = sw.replace(cache[0], `const CACHE = '${version}'`); changed.push('sw.js (cache name)'); }
    }
  }
}

if (!check) {
  if (changed.some(c => c.startsWith('index.html'))) fs.writeFileSync(path.join(ROOT, 'index.html'), html);
  if (changed.some(c => c.startsWith('sw.js'))) fs.writeFileSync(path.join(ROOT, 'sw.js'), sw);
}
if (problems.length) { problems.forEach(p => console.error('PROBLEM: ' + p)); process.exit(1); }
console.log(check ? 'OK: hashes and cache name are up to date' : changed.length ? 'Updated: ' + changed.join(', ') : 'Nothing to update');
