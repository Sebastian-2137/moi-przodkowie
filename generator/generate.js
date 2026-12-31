#!/usr/bin/env node
// node generator/generate.js <folder> [html|pwa|artifact|all]
// Reads <folder>/tree.json and <folder>/scans/, writes the finished tree to <folder>/output/. No libraries needed.
// The older Polish names (drzewo.json, skany/, -strona.jpg, artefakt, wszystko) still work.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const treeDir = path.resolve(process.argv[2] || '.');
const OLD_FORMATS = { artefakt: 'artifact', wszystko: 'all' };
const requestedFormat = process.argv[3] || 'all';
const format = OLD_FORMATS[requestedFormat] || requestedFormat;
const outDir = path.join(treeDir, 'output');

// The new name, unless only the old one exists
const pickName = (name, oldName) =>
  !fs.existsSync(path.join(treeDir, name)) && fs.existsSync(path.join(treeDir, oldName)) ? oldName : name;
const treeFile = pickName('tree.json', 'drzewo.json');
const scansFolder = pickName('scans', 'skany');

const fail = messages => {
  console.error('NOT BUILT:\n- ' + [...new Set(messages)].join('\n- '));
  process.exit(1);
};

if (!['html', 'pwa', 'artifact', 'all'].includes(format)) {
  fail(['format must be: html, pwa, artifact or all']);
}

let tree;
try {
  tree = JSON.parse(fs.readFileSync(path.join(treeDir, treeFile), 'utf8'));
} catch (e) {
  fail([treeFile + ': ' + e.message]);
}
if (![undefined, 'pl', 'en'].includes(tree.jezyk)) {
  fail(['"jezyk" (language) must be pl or en']);
}

const isEnglish = tree.jezyk === 'en';
const errors = [];
const notes = [];
const has = (object, key) => Object.hasOwn(object, key);

// All text is plain text: HTML tags are shown, not run.
const HTML_ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const escapeHtml = value => {
  if (typeof value == 'string') return value.replace(/[&<>"]/g, char => HTML_ENTITIES[char]);
  if (Array.isArray(value)) return value.map(escapeHtml);
  if (value && typeof value == 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, escapeHtml(item)]));
  }
  return value;
};

// Values in tree.json -> one-letter codes used by template.html
const CERTAINTY_CODES = { skan: 's', indeks: 'i', prawdopodobne: 'b', rodzina: 'r' };
const RECORD_TYPE_CODES = { chrzest: 'U', slub: 'M', zgon: 'Z', inne: 'I' };

// CFG, P, A, RZEKI, WSIE, OS, HI and SKANY are the constants that template.html reads. Their names and keys must match it.

// ---------- people ----------
const sourcePeople = tree.osoby || {};
const living = new Set();
const inTree = new Set();

const visitPerson = (id, generation, descendants) => {
  if (!has(sourcePeople, id)) return errors.push(`person "${id}" is missing`);
  if (descendants.includes(id)) return errors.push(`"${id}" is their own ancestor`);
  if (!/^[a-z0-9]+$/.test(id)) return errors.push(`id "${id}": only a-z and digits`);
  inTree.add(id);

  const person = sourcePeople[id];
  if (!person.imie && !person.nazwisko) errors.push(`"${id}" has no first name or surname`);

  if (person.zyje === true) {
    living.add(id);
  } else if (person.zyje !== false && generation <= 4) {
    living.add(id);
    notes.push(`${id}: not stated whether living, so details are hidden (set "zyje": false if they have certainly died)`);
  }

  if (!has(CERTAINTY_CODES, person.pewnosc || 'rodzina')) {
    errors.push(`"${id}": unknown "pewnosc" value "${person.pewnosc}"`);
  }
  for (const parentId of [person.ojciec, person.matka]) {
    if (parentId) visitPerson(parentId, generation + 1, [...descendants, id]);
  }
};

if (!tree.start) errors.push('the "start" field is missing');
else visitPerson(tree.start, 1, []);

for (const id in sourcePeople) {
  if (!inTree.has(id)) notes.push(`${id}: not connected to the tree, skipped`);
}
if (errors.length) fail(errors);

const P = {};
for (const id of inTree) {
  const person = sourcePeople[id];
  const hidden = living.has(id);
  P[id] = {
    i: person.imie || '',
    n: person.nazwisko || '',
    d: hidden ? '' : person.daty || '',
    o: hidden ? '' : person.opis || '',
    c: CERTAINTY_CODES[person.pewnosc || 'rodzina'],
    ...(!hidden && person.skad
      ? { w: person.skad, b: person.brakuje || (isEnglish ? 'Nothing noted.' : 'Nic nie zapisano.') }
      : {}),
    ...(person.ojciec ? { f: person.ojciec } : {}),
    ...(person.matka ? { m: person.matka } : {}),
  };
}

// People named in records and on the timeline
const checkPeople = (ids, where) => (ids || []).map(id => {
  if (!inTree.has(id)) errors.push(`${where}: person "${id}" does not exist`);
  else if (living.has(id)) errors.push(`${where}: "${id}" is living or unknown, remove this entry`);
  return id;
});

// ---------- records and scans ----------
const scanFiles = {}; // scan id -> path of the .jpg
const scanPath = id => path.join(treeDir, scansFolder, id + '.jpg');

const A = (tree.akty || []).map(record => {
  const where = `record "${record.id}"`;

  if (!/^[a-z0-9-]+$/.test(record.id || '')) errors.push(`${where}: id can use only a-z, digits and hyphens`);
  if (!has(RECORD_TYPE_CODES, record.rodzaj)) errors.push(`${where}: "rodzaj" must be chrzest, slub, zgon or inne`);
  if (!record.rok || !record.tytul || !record.opis) errors.push(`${where}: "rok", "tytul" and "opis" are required`);

  let scanState = 0; // 0: no scan, 1: record and whole page, 2: record only
  if (record.skan === true) {
    if (!record.tlumaczenie) errors.push(`${where}: scan without "tlumaczenie" (translation)`);
    if (!fs.existsSync(scanPath(record.id))) {
      errors.push(`${where}: missing file ${scansFolder}/${record.id}.jpg`);
    } else {
      scanFiles[record.id] = scanPath(record.id);
      scanState = 2;
      const pageFile = [record.id + '-page', record.id + '-strona'].map(scanPath).find(file => fs.existsSync(file));
      if (pageFile) {
        scanFiles[record.id + '-strona'] = pageFile; // template.html looks for this key
        scanState = 1;
      }
    }
  }

  return {
    id: record.id,
    t: RECORD_TYPE_CODES[record.rodzaj],
    y: +record.rok,
    h: record.tytul,
    d: record.opis,
    o: record.oryginal || '',
    pl: record.tlumaczenie || '',
    p: checkPeople(record.osoby, where),
    m: [].concat(record.miejsce || []),
    ...(scanState ? { s: scanState } : {}),
    ...(record.brak ? { brak: record.brak } : {}),
  };
}).sort((a, b) => a.y - b.y);

if (new Set(A.map(record => record.id)).size != A.length) errors.push('two records have the same id');

const checkScan = (id, where) => {
  if (id && !has(scanFiles, id)) errors.push(`${where}: record "${id}" has no scan`);
  return id || null;
};

// ---------- timeline and story ----------
const OS = (tree.os || []).map(event => [
  String(event.rok),
  event.tytul,
  event.tekst,
  checkScan(event.akt, 'timeline ' + event.rok),
  checkPeople(event.osoby, 'timeline ' + event.rok),
  event.tlo ? 'w' : '',
]);

const storyBlock = block => {
  if (typeof block == 'string') return block;
  if (block.akt) return { a: checkScan(block.akt, 'story'), c: block.podpis || '' };
  if (block.podtytul) return { h: block.podtytul };
  if (block.lista) return { l: block.lista };
  if (block.tabela) return { t: block.tabela };
  return { q: block.ciekawostka || '' };
};
const HI = (tree.historia || []).map(chapter => ({
  n: chapter.lata || '',
  t: chapter.tytul,
  b: (chapter.tekst || []).map(storyBlock),
}));

// ---------- map: drawn from latitude and longitude, nothing is downloaded ----------
const places = Object.entries(tree.miejsca || {});
for (const [name, place] of places) {
  if (!Number.isFinite(place.szer) || !Number.isFinite(place.dl)) {
    errors.push(`place "${name}": "szer" (latitude) and "dl" (longitude) must be numbers`);
  }
}
for (const record of A) {
  for (const name of record.m) {
    if (!has(tree.miejsca || {}, name)) errors.push(`record "${record.id}": place "${name}" does not exist`);
  }
}
if (errors.length) fail(errors);

const WSIE = {};
const RZEKI = {};
const riverStyles = {};
let mapBox = [0, 0, 1000, 700]; // x, y, width, height

if (places.length) {
  const latitudes = places.map(([, place]) => place.szer);
  const longitudes = places.map(([, place]) => place.dl);
  const north = Math.max(...latitudes);
  const south = Math.min(...latitudes);
  const west = Math.min(...longitudes);
  const east = Math.max(...longitudes);

  // A degree of longitude gets shorter away from the equator.
  const longitudeRatio = Math.cos((south + north) / 2 * Math.PI / 180);
  const scale = 800 / Math.max((east - west) * longitudeRatio, north - south, .02);
  const project = ([latitude, longitude]) => [
    ((longitude - west) * longitudeRatio * scale).toFixed(1),
    ((north - latitude) * scale).toFixed(1),
  ];

  for (const [name, place] of places) WSIE[name] = project([place.szer, place.dl]).map(Number);

  for (const [name, river] of Object.entries(tree.rzeki || {})) {
    RZEKI[name] = (river.linie || [])
      .map(line => 'M' + line.map(point => project(point).join(' ')).join('L'))
      .join('');
    riverStyles[name] = [river.grubosc || 5, ...(river.podpis ? project(river.podpis).map(Number) : [])];
  }

  const points = Object.values(WSIE);
  mapBox = [
    -130,
    -90,
    Math.max(...points.map(([x]) => x)) + 330,
    Math.max(...points.map(([, y]) => y)) + 180,
  ];
}

// ---------- page ----------
const title = tree.tytul || (isEnglish ? 'Our family tree' : 'Nasze drzewo');
const CFG = {
  tytul: title,
  logo: tree.logo || title,
  lead: tree.wstep || '',
  start: tree.start,
  srodek: tree.srodek || (isEnglish ? 'You' : 'Ty'),
  przed: tree.przed || (isEnglish ? 'you' : 'Tobą'),
  droga: tree.droga || (isEnglish ? 'Path to you' : 'Droga do Ciebie'),
  galezie: tree.galezie || [],
  tropy: (tree.akty || []).filter(record => record.trop).map(record => record.id),
  wsie: Object.fromEntries(places.map(([name, place]) => [name, place.opis || ''])),
  rzeki: riverStyles,
  wlewo: places.filter(([, place]) => place.podpis == 'lewo').map(([name]) => name),
  mapa: mapBox,
  mapaTel: mapBox,
};

const toJs = value => JSON.stringify(escapeHtml(value))
  .replace(/</g, '\\u003c')
  .replace(/\u2028|\u2029/g, ' ');

const renderPage = (scanSources, headExtra) => {
  const constants = { CFG, P, A, RZEKI, WSIE, OS, HI, SKANY: scanSources };
  const placeholders = {
    TYTUL: escapeHtml(title),
    LOGO: escapeHtml(CFG.logo),
    GLOWA: headExtra,
    DANE: 'const ' + Object.entries(constants).map(([name, value]) => `${name}=${toJs(value)}`).join(',') + ';',
  };

  let template = fs.readFileSync(path.join(__dirname, 'template.html'), 'utf8');
  if (isEnglish) {
    for (const [polish, english] of require('./en.js')) {
      if (!template.includes(polish)) fail([`en.js: phrase not found in template.html: ${polish}`]);
      template = template.split(polish).join(english);
    }
  }
  return template.replace(/\{\{(\w+)\}\}/g, (_, name) => placeholders[name]);
};

// One file with the scans inside
const renderSingleFile = () => renderPage(
  Object.fromEntries(Object.entries(scanFiles).map(([id, file]) => [
    id,
    'data:image/jpeg;base64,' + fs.readFileSync(file).toString('base64'),
  ])),
  '',
);

const writeOutput = (name, text) => {
  const file = path.join(outDir, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
  console.log(`${path.relative(process.cwd(), file)}  ${(Buffer.byteLength(text) / 1048576).toFixed(2)} MB`);
};
const wants = name => format == name || format == 'all';

// ---------- html ----------
if (wants('html')) writeOutput('tree.html', renderSingleFile());

// ---------- artifact ----------
if (wants('artifact')) {
  const page = renderSingleFile();
  const scanCount = Object.keys(scanFiles).length;
  if (Buffer.byteLength(page) > 16 * 1048576) {
    fail(['an artifact can be at most 16 MB. Make the scans smaller or choose html or pwa.']);
  }
  if (scanCount > 200) {
    notes.push(`the artifact has ${scanCount} scans in one file and may not be shareable outside your account`);
  }
  writeOutput('artifact.html', page);
}

// ---------- pwa ----------
if (wants('pwa')) {
  const pwaDir = path.join(outDir, 'pwa');
  const icons = ['icon.svg', 'icon-192.png', 'icon-512.png'];
  const scanUrls = Object.fromEntries(
    Object.keys(scanFiles).map(id => [id, `scans/${id.replace(/-strona$/, '-page')}.jpg`]),
  );
  fs.rmSync(pwaDir, { recursive: true, force: true });

  const headExtra = '\n<link rel="manifest" href="manifest.webmanifest">'
    + '<link rel="icon" href="icon.svg">'
    + '<link rel="apple-touch-icon" href="icon-192.png">'
    + '<meta name="theme-color" content="#f8f7f2">';
  const registerWorker = '<script>if("serviceWorker"in navigator&&location.protocol.startsWith("http"))'
    + 'navigator.serviceWorker.register("sw.js").catch(()=>{})</script>';
  const page = renderPage(scanUrls, headExtra).replace('</body>', registerWorker + '</body>');
  writeOutput('pwa/index.html', page);

  writeOutput('pwa/manifest.webmanifest', JSON.stringify({
    name: title,
    short_name: CFG.logo.slice(0, 20),
    lang: isEnglish ? 'en' : 'pl',
    start_url: './',
    scope: './',
    display: 'standalone',
    background_color: '#f8f7f2',
    theme_color: '#f8f7f2',
    icons: [192, 512].map(size => ({ src: `icon-${size}.png`, sizes: `${size}x${size}`, type: 'image/png' })),
  }));

  for (const icon of icons) fs.copyFileSync(path.join(__dirname, icon), path.join(pwaDir, icon));
  fs.mkdirSync(path.join(pwaDir, 'scans'), { recursive: true });
  for (const id in scanFiles) fs.copyFileSync(scanFiles[id], path.join(pwaDir, scanUrls[id]));

  // The cache name changes whenever the page or a scan changes.
  const hash = crypto.createHash('sha256').update(page);
  for (const id in scanFiles) hash.update(fs.readFileSync(scanFiles[id]));
  const cacheName = 'drzewo-' + hash.digest('hex').slice(0, 10);
  const cachedFiles = ['./', 'manifest.webmanifest', ...icons, ...Object.values(scanUrls)];

  writeOutput('pwa/sw.js', `const C='${cacheName}',L=${JSON.stringify(cachedFiles)};
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(L)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('drzewo-')&&x!=C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method=='GET'&&new URL(e.request.url).origin==location.origin)e.respondWith(fetch(e.request).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||Response.error())))});
`);
}

console.log(`People: ${inTree.size}, living with details hidden: ${living.size}, records: ${A.length}, scans: ${A.filter(record => record.s).length}`);
if (notes.length) console.log('Notes:\n- ' + notes.join('\n- '));
