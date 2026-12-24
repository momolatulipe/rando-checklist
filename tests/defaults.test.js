import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultBase } from '../js/defaults.js';

const forKind = (kind) => defaultBase().items.filter((i) => i.kind === 'both' || i.kind === kind);

test('75 affaires de départ : 61 en rando, 73 en vélo', () => {
  assert.equal(defaultBase().items.length, 75);
  assert.equal(forKind('rando').length, 61);
  assert.equal(forKind('velo').length, 73);
});

test('identifiants et noms uniques, catégories existantes', () => {
  const { categories, items } = defaultBase();
  assert.equal(new Set(items.map((i) => i.id)).size, items.length);
  assert.equal(new Set(items.map((i) => i.name.toLocaleLowerCase('fr'))).size, items.length);
  assert.equal(new Set(categories.map((c) => c.id)).size, 9);
  for (const i of items) assert.ok(categories.some((c) => c.id === i.categoryId), i.name);
});

test('sac et bâtons seulement en rando, catégorie Vélo seulement en vélo', () => {
  const { items } = defaultBase();
  assert.deepEqual(items.filter((i) => i.kind === 'rando').map((i) => i.name), ['Sac', 'Bâtons + Embouts']);
  assert.ok(items.filter((i) => i.categoryId === 'cat-velo').every((i) => i.kind === 'velo'));
});

test('chaque appel donne une copie indépendante', () => {
  defaultBase().items[0].name = 'modifié';
  assert.equal(defaultBase().items[0].name, 'Tente');
});
