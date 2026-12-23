// Vérifie la cohérence des fichiers statiques de l'app (sans dépendance).
// - chaque fichier local référencé par index.html existe ;
// - chaque import relatif des modules js/ existe ;
// - le manifeste est un JSON valide et ses icônes existent ;
// - la liste du cache hors ligne (sw.js) correspond exactement aux fichiers de l'app ;
// - VERSION dans sw.js est l'empreinte de ces fichiers (« --fix » la met à jour).
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, normalize, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const rel = (p) => relative(root, p).split('\\').join('/');
const isLocal = (u) => u && !/^([a-z]+:|\/\/|#|data:)/i.test(u);

function listFiles(dir) {
  const abs = join(root, dir);
  if (!existsSync(abs)) return [];
  return readdirSync(abs).flatMap((name) => {
    const p = join(abs, name);
    return statSync(p).isDirectory() ? listFiles(rel(p)) : [rel(p)];
  });
}

// 1. index.html
const indexPath = join(root, 'index.html');
if (!existsSync(indexPath)) {
  errors.push('index.html manquant');
} else {
  const html = readFileSync(indexPath, 'utf8');
  for (const m of html.matchAll(/\b(?:src|href)="([^"]+)"/g)) {
    const url = m[1].split(/[?#]/)[0];
    if (isLocal(url) && url !== './' && !existsSync(join(root, url))) {
      errors.push(`index.html référence un fichier absent : ${url}`);
    }
  }
}

// 2. imports des modules JS
for (const file of listFiles('js').filter((f) => f.endsWith('.js'))) {
  const src = readFileSync(join(root, file), 'utf8');
  for (const m of src.matchAll(/(?:import|export)[^'"]*?from\s*['"](\.[^'"]+)['"]|import\(\s*['"](\.[^'"]+)['"]\s*\)/g)) {
    const target = normalize(join(root, dirname(file), m[1] || m[2]));
    if (!existsSync(target)) errors.push(`${file} importe un fichier absent : ${m[1] || m[2]}`);
  }
}

// 3. manifeste
const manifestPath = join(root, 'manifest.webmanifest');
if (existsSync(manifestPath)) {
  try {
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    for (const key of ['name', 'short_name', 'start_url', 'display', 'icons']) {
      if (!manifest[key]) errors.push(`manifeste : champ « ${key} » manquant`);
    }
    for (const icon of manifest.icons || []) {
      if (!existsSync(join(root, icon.src))) errors.push(`manifeste : icône absente ${icon.src}`);
    }
  } catch (e) {
    errors.push(`manifeste : JSON invalide (${e.message})`);
  }
}

// 4. cache hors ligne
const swPath = join(root, 'sw.js');
if (existsSync(swPath)) {
  const sw = readFileSync(swPath, 'utf8');
  const block = sw.match(/const ASSETS = \[([\s\S]*?)\];/);
  if (!block) {
    errors.push('sw.js : tableau « const ASSETS = [...] » introuvable');
  } else {
    const assets = [...block[1].matchAll(/['"]([^'"]+)['"]/g)].map((m) => m[1].replace(/^\.\//, ''));
    const expected = ['', 'index.html', 'manifest.webmanifest',
      ...listFiles('css'), ...listFiles('js'), ...listFiles('icons')].sort();
    const got = [...new Set(assets)].sort();
    for (const f of expected) if (!got.includes(f)) errors.push(`sw.js : fichier non mis en cache : ${f || './'}`);
    for (const f of got) if (f && !existsSync(join(root, f))) errors.push(`sw.js : fichier en cache absent : ${f}`);

    // 5. version du cache : sans elle, une mise à jour publiée n'arriverait jamais sur le téléphone
    const hash = createHash('sha256');
    for (const f of expected.filter((x) => x && existsSync(join(root, x)))) hash.update(f).update(readFileSync(join(root, f)));
    const version = hash.digest('hex').slice(0, 12);
    const line = /const VERSION = '([^']*)';/;
    if (sw.match(line)?.[1] !== version) {
      if (process.argv.includes('--fix')) writeFileSync(swPath, sw.replace(line, `const VERSION = '${version}';`));
      else errors.push('sw.js : VERSION n\'est pas à jour, lancer « node scripts/check.mjs --fix »');
    }
  }
}

if (errors.length) {
  console.error('check : ' + errors.length + ' problème(s)');
  for (const e of errors) console.error(' - ' + e);
  process.exit(1);
}
console.log('check : OK');
