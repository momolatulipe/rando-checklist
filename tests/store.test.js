import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore, memoryStorage, progress, groupByCategory, isDate, STORAGE_KEY } from '../js/store.js';

function setup() {
  const storage = memoryStorage();
  let t = Date.UTC(2026, 11, 23);
  const store = createStore(storage, () => t);
  return { storage, store, reopen: () => createStore(storage, () => t), tick: (ms = 1000) => { t += ms; } };
}
const itemNamed = (list, name) => list.find((i) => i.name === name);

test('premier lancement : liste de départ, aucune écriture', () => {
  const { store, storage } = setup();
  assert.equal(store.items().length, 75);
  assert.equal(store.trips().length, 0);
  assert.deepEqual(storage.keys(), []);
});

test('une sortie ne contient que les affaires de son type, décochées', () => {
  const { store } = setup();
  const rando = store.createTrip({ name: 'Vercors', kind: 'rando', date: '2027-06-12' });
  const velo = store.createTrip({ name: 'Loire', kind: 'velo' });
  assert.equal(rando.items.length, 61);
  assert.equal(velo.items.length, 73);
  assert.ok(!itemNamed(rando.items, 'Casque'));
  assert.ok(!itemNamed(velo.items, 'Sac'));
  assert.deepEqual(progress(rando.items), { done: 0, total: 61 });
  assert.equal(velo.date, null);
});

test('nom, type ou date invalide : refusé, rien n\'est enregistré', () => {
  const { store, storage } = setup();
  assert.throws(() => store.createTrip({ name: '  ', kind: 'rando' }), /vide/);
  assert.throws(() => store.createTrip({ name: 'x'.repeat(61), kind: 'rando' }), /trop long/);
  assert.throws(() => store.createTrip({ name: 'A', kind: 'ski' }), /rando ou vélo/);
  assert.throws(() => store.createTrip({ name: 'A', kind: 'rando', date: '2027-02-30' }), /date/);
  assert.equal(store.trips().length, 0);
  assert.deepEqual(storage.keys(), []);
  assert.equal(isDate('2028-02-29'), true);
});

test('cocher et mettre de côté : avancement et conservation', () => {
  const { store, reopen } = setup();
  const trip = store.createTrip({ name: 'Vercors', kind: 'rando' });
  const tente = itemNamed(trip.items, 'Tente');
  store.setChecked(trip.id, tente.id, true);
  store.setAside(trip.id, itemNamed(trip.items, 'Matelas').id, true);
  const saved = reopen().trip(trip.id);
  assert.deepEqual(progress(saved.items), { done: 1, total: 60 });
  const main = groupByCategory(saved.items)[0];
  assert.equal(main.name, 'Main stuff');
  assert.deepEqual(progress(main.items), { done: 1, total: 14 });
  store.setAside(trip.id, tente.id, true);
  store.setAside(trip.id, tente.id, false);
  assert.equal(itemNamed(store.trip(trip.id).items, 'Tente').checked, false);
});

test('quantités : base, copie dans la sortie, modification séparée', () => {
  const { store } = setup();
  const c = itemNamed(store.items(), 'Chaussettes');
  store.updateItem(c.id, { ...c, qty: '3' });
  const trip = store.createTrip({ name: 'Vercors', kind: 'rando' });
  const inTrip = itemNamed(trip.items, 'Chaussettes');
  assert.equal(inTrip.qty, 3);
  store.setTripQty(trip.id, inTrip.id, 5);
  assert.equal(itemNamed(store.items(), 'Chaussettes').qty, 3);
  for (const bad of [0, 100, 1.5, 'abc', -1]) assert.throws(() => store.setTripQty(trip.id, inTrip.id, bad), /quantité/);
  store.setTripQty(trip.id, inTrip.id, '');
  assert.equal(itemNamed(store.trip(trip.id).items, 'Chaussettes').qty, null);
});

test('modifier la base ne change pas une sortie déjà créée', () => {
  const { store } = setup();
  const trip = store.createTrip({ name: 'Vercors', kind: 'rando' });
  const before = JSON.stringify(trip.items);
  const [a, b] = store.items();
  store.updateItem(a.id, { ...a, name: 'Tarp' });
  store.deleteItem(b.id);
  store.renameCategory(store.categories()[0].id, 'Principal');
  store.addItem({ name: 'Répulsif', categoryId: store.categories()[3].id });
  assert.equal(JSON.stringify(store.trip(trip.id).items), before);
});

test('repartir d\'une ancienne sortie : décochée, mises de côté gardées, nouveautés proposées', () => {
  const { store, tick } = setup();
  const old = store.createTrip({ name: 'Été', kind: 'rando' });
  store.setChecked(old.id, itemNamed(old.items, 'Tente').id, true);
  store.setAside(old.id, itemNamed(old.items, 'Gaz').id, true);
  store.setTripQty(old.id, itemNamed(old.items, 'T-shirts').id, 2);
  assert.deepEqual(store.missingFrom(old.id), []);
  const hygiene = store.categories()[3].id;
  const rep = store.addItem({ name: 'Répulsif', categoryId: hygiene });
  store.addItem({ name: 'Baume', categoryId: hygiene, kind: 'rando' });
  store.addItem({ name: 'Garde-boue', categoryId: hygiene, kind: 'velo' });
  assert.deepEqual(store.missingFrom(old.id).map((i) => i.name), ['Répulsif', 'Baume']);
  tick();
  const copy = store.copyTrip(old.id, { name: 'Automne', addMissing: [rep.id] });
  assert.equal(copy.kind, 'rando');
  assert.equal(copy.items.length, 62);
  assert.ok(copy.items.every((i) => !i.checked));
  assert.equal(itemNamed(copy.items, 'Gaz').aside, true);
  assert.equal(itemNamed(copy.items, 'T-shirts').qty, 2);
  assert.ok(itemNamed(copy.items, 'Répulsif'));
  assert.equal(itemNamed(store.trip(old.id).items, 'Tente').checked, true);
  assert.equal(store.trips()[0].id, copy.id);
});

test('ajouter à une sortie, avec ou sans la garder dans la base', () => {
  const { store } = setup();
  const trip = store.createTrip({ name: 'Vercors', kind: 'rando' });
  const once = store.addTripItem(trip.id, { name: 'Jeu de cartes', category: 'Divers' });
  assert.equal(store.items().length, 75);
  store.addTripItem(trip.id, { name: 'Répulsif', category: 'Hygiène', keep: true });
  const base = itemNamed(store.items(), 'Répulsif');
  assert.equal(base.kind, 'both');
  assert.equal(base.categoryId, 'cat-hygiene');
  // affaire de vélo gardée depuis une rando : elle sert ensuite aux deux
  store.addTripItem(trip.id, { name: 'gants', category: 'Vêtements', keep: true });
  assert.equal(itemNamed(store.items(), 'Gants').kind, 'both');
  assert.equal(store.items().length, 76);
  assert.throws(() => store.addTripItem(trip.id, { name: 'TENTE', category: 'Divers' }), /déjà dans cette sortie/);
  store.setAside(trip.id, itemNamed(trip.items, 'Popote').id, true);
  assert.throws(() => store.addTripItem(trip.id, { name: 'Popote', category: 'Divers' }), /Pas cette fois/);
  store.removeTripItem(trip.id, once.id);
  assert.ok(!itemNamed(store.trip(trip.id).items, 'Jeu de cartes'));
  const tente = itemNamed(store.trip(trip.id).items, 'Tente');
  assert.throws(() => store.removeTripItem(trip.id, tente.id), /de côté/);
});

test('catégories : ajouter, renommer, supprimer seulement si vide', () => {
  const { store } = setup();
  const c = store.addCategory('Divers');
  assert.throws(() => store.addCategory('divers'), /déjà/);
  assert.throws(() => store.deleteCategory('cat-velo'), /contient encore/);
  store.renameCategory(c.id, 'Loisirs');
  const tente = store.items()[0];
  store.updateItem(tente.id, { ...tente, categoryId: c.id, kind: 'velo' });
  assert.deepEqual(store.itemsOf(c.id).map((i) => i.name), ['Tente']);
  assert.throws(() => store.updateItem(tente.id, { ...tente, name: 'Footprint' }), /déjà/);
  store.deleteItem(tente.id);
  store.deleteCategory(c.id);
  assert.equal(store.categories().length, 9);
});

test('deux pages ouvertes ne s\'écrasent pas', () => {
  const { store, reopen } = setup();
  const other = reopen();
  store.createTrip({ name: 'A', kind: 'rando' });
  other.createTrip({ name: 'B', kind: 'velo' });
  assert.equal(store.sync(), true);
  assert.equal(store.trips().length, 2);
  assert.equal(store.sync(), false);
});

test('données illisibles : mises de côté une seule fois, jamais effacées', () => {
  for (const raw of ['{cassé', '{"version":1}', 'null']) {
    const storage = memoryStorage({ [STORAGE_KEY]: raw });
    const store = createStore(storage, () => 5);
    assert.equal(store.wasRecovered(), true);
    assert.equal(store.items().length, 75);
    assert.equal(storage.getItem(`${STORAGE_KEY}-illisible-5`), raw);
    assert.equal(createStore(storage).wasRecovered(), false);
  }
});

test('stockage plein : erreur, et l\'état affiché reste celui enregistré', () => {
  const { store, storage } = setup();
  store.createTrip({ name: 'A', kind: 'rando' });
  storage.setItem = () => { throw new Error('plein'); };
  assert.throws(() => store.createTrip({ name: 'B', kind: 'rando' }), /plein/);
  assert.equal(store.trips().length, 1);
});
