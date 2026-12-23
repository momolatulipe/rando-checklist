import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

test('le service worker n\'efface que ses propres anciennes copies', async () => {
  const names = new Set(['rando-checklist-v0', 'rando-checklist-v1', 'compteur-tarot-v1', 'autre']);
  const handlers = {};
  const self = { addEventListener: (type, fn) => { handlers[type] = fn; }, clients: { claim() {} }, skipWaiting() {} };
  const caches = { keys: async () => [...names], delete: async (k) => names.delete(k) };
  vm.runInNewContext(readFileSync('sw.js', 'utf8'), { self, caches, URL, setTimeout });
  let done;
  handlers.activate({ waitUntil: (p) => { done = p; } });
  await done;
  assert.deepEqual([...names], ['rando-checklist-v1', 'compteur-tarot-v1', 'autre']);
});

test('l\'app a sa propre identité', () => {
  assert.equal(JSON.parse(readFileSync('manifest.webmanifest', 'utf8')).id, '/rando-checklist/');
});
