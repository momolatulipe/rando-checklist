import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const ORIGIN = 'https://exemple.test';
const url = (x) => new URL(typeof x === 'string' ? x : x.url, `${ORIGIN}/rando-checklist/`).href.split('?')[0];

/** Exécute sw.js avec de faux caches et un faux réseau. */
function worker(fetch) {
  const stores = new Map();
  const handlers = {};
  const caches = {
    keys: async () => [...stores.keys()],
    delete: async (k) => stores.delete(k),
    open: async (k) => {
      if (!stores.has(k)) stores.set(k, new Map());
      const s = stores.get(k);
      return {
        match: async (r) => s.get(url(r)),
        addAll: async (list) => {
          const all = await Promise.all(list.map(async (r) => [url(r), await fetch(r)]));
          for (const [u, res] of all) s.set(u, res);
        },
      };
    },
  };
  const self = {
    location: new URL(`${ORIGIN}/rando-checklist/sw.js`),
    addEventListener: (type, fn) => { handlers[type] = fn; },
    clients: { claim() {} },
  };
  class Request { constructor(u) { this.url = url(u); } }
  vm.runInNewContext(readFileSync('sw.js', 'utf8'), { self, caches, URL, Request, fetch });
  const wait = async (type) => { let p; handlers[type]({ waitUntil: (x) => { p = x; } }); await p; };
  const get = (path, mode = 'cors') => {
    let p;
    handlers.fetch({ request: { method: 'GET', url: url(path), mode }, respondWith: (x) => { p = x; } });
    return p;
  };
  return { stores, wait, get };
}

test('activation : n\'efface que ses propres anciennes copies', async () => {
  const w = worker(async () => 'ok');
  for (const k of ['rando-checklist-ancienne', 'compteur-tarot-v1', 'autre']) w.stores.set(k, new Map());
  await w.wait('install');
  await w.wait('activate');
  const keys = [...w.stores.keys()];
  assert.equal(keys.length, 3);
  assert.ok(keys.includes('compteur-tarot-v1') && keys.includes('autre') && !keys.includes('rando-checklist-ancienne'));
});

test('après installation, les fichiers viennent tous de la même version, même si le réseau a changé', async () => {
  let version = 'v1';
  const w = worker(async () => version);
  await w.wait('install');
  version = 'v2';
  assert.equal(await w.get('./', 'navigate'), 'v1');
  assert.equal(await w.get('./js/app.js'), 'v1');
  assert.equal(await w.get('./css/app.css'), 'v1');
});

test('hors ligne : page inconnue vers l\'accueil, fichier inconnu en erreur', async () => {
  let online = true;
  const w = worker(async () => { if (!online) throw new Error('hors ligne'); return 'accueil'; });
  await w.wait('install');
  online = false;
  assert.equal(await w.get('./autre', 'navigate'), 'accueil');
  await assert.rejects(w.get('./inconnu.js'), /hors ligne/);
});

test('installation coupée : rien n\'est servi à moitié', async () => {
  let n = 0;
  const w = worker(async () => { if (++n > 5) throw new Error('coupé'); return 'v'; });
  await assert.rejects(w.wait('install'), /coupé/);
  assert.ok([...w.stores.values()].every((s) => s.size === 0));
});

test('l\'app a sa propre identité', () => {
  assert.equal(JSON.parse(readFileSync('manifest.webmanifest', 'utf8')).id, '/rando-checklist/');
});
