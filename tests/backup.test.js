import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore, memoryStorage, parseBackup, STORAGE_KEY } from '../js/store.js';

const DAY = 24 * 3600 * 1000;
function phone(start = Date.UTC(2026, 11, 23)) {
  const storage = memoryStorage();
  let t = start;
  return { storage, store: createStore(storage, () => t), tick: (ms) => { t += ms; } };
}
/** Un téléphone avec une base personnalisée et une sortie. */
function customised() {
  const p = phone();
  const [tente, footprint] = p.store.items();
  p.store.updateItem(tente.id, { ...tente, name: 'Tarp', qty: 1 });
  p.store.deleteItem(footprint.id);
  const divers = p.store.addCategory('Divers');
  p.store.addItem({ name: 'Répulsif', categoryId: divers.id });
  p.trip = p.store.createTrip({ name: 'Vercors', kind: 'rando' });
  p.store.setChecked(p.trip.id, p.trip.items[0].id, true);
  return p;
}

test('téléphone neuf, « Remplacer » : même base et mêmes sorties', () => {
  const a = customised();
  const b = phone();
  const r = b.store.importData(a.store.exportData(), 'replace');
  assert.deepEqual(r, { itemsAdded: 59, tripsAdded: 1, tripsSkipped: 0 });
  assert.deepEqual(b.store.items(), a.store.items());
  assert.deepEqual(b.store.categories(), a.store.categories());
  assert.deepEqual(b.store.trips(), a.store.trips());
});

test('« Ajouter » : complète la base sans doublon, garde les sorties déjà là', () => {
  const a = customised();
  const file = a.store.exportData();
  const b = phone();
  const mine = b.store.createTrip({ name: 'À moi', kind: 'velo' });
  const r = b.store.importData(file, 'add');
  assert.deepEqual(r, { itemsAdded: 1, tripsAdded: 1, tripsSkipped: 0 });
  assert.equal(b.store.items().length, 60);
  assert.equal(b.store.items()[0].name, 'Tente');
  assert.equal(b.store.categories().at(-1).name, 'Divers');
  assert.ok(b.store.trip(mine.id));
  b.store.updateTrip(a.trip.id, { name: 'Renommée ici', date: null });
  assert.deepEqual(b.store.importData(file, 'add'), { itemsAdded: 0, tripsAdded: 0, tripsSkipped: 1 });
  assert.equal(b.store.trip(a.trip.id).name, 'Renommée ici');
});

test('« Remplacer » garde les sorties du téléphone', () => {
  const b = phone();
  const mine = b.store.createTrip({ name: 'À moi', kind: 'velo' });
  b.store.importData(customised().store.exportData(), 'replace');
  assert.equal(b.store.trips().length, 2);
  assert.equal(b.store.trip(mine.id).items.length, 57);
});

test('fichier invalide : message clair, rien ne change', () => {
  const { store, storage } = phone();
  store.createTrip({ name: 'A', kind: 'rando' });
  const before = storage.getItem(STORAGE_KEY);
  const good = JSON.parse(customised().store.exportData());
  const broken = (fn) => { const d = structuredClone(good); fn(d); return JSON.stringify(d); };
  const cases = [
    ['pas du json', /illisible/],
    ['null', /pas une sauvegarde/],
    ['{"app":"compteur-tarot","version":1}', /pas une sauvegarde/],
    [broken((d) => { d.version = 99; }), /plus récente/],
    [broken((d) => { delete d.trips; }), /absentes/],
    [broken((d) => { d.items[0].categoryId = 'inconnue'; }), /affaire mal formée/],
    [broken((d) => { d.items[1].id = d.items[0].id; }), /affaire mal formée/],
    [broken((d) => { d.categories[0].name = ''; }), /catégorie mal formée/],
    [broken((d) => { d.trips[0].id = '../x'; }), /sortie mal formée/],
    [broken((d) => { d.trips[0].items[0].qty = 1000; }), /sortie mal formée/],
    [broken((d) => { d.trips[0].items[0].checked = 'oui'; }), /sortie mal formée/],
  ];
  for (const [text, message] of cases) assert.throws(() => store.importData(text, 'replace'), message);
  assert.throws(() => store.importData(JSON.stringify(good)), /Remplacer/);
  assert.equal(storage.getItem(STORAGE_KEY), before);
});

test('champs inconnus du fichier ignorés', () => {
  const d = JSON.parse(customised().store.exportData());
  d.trips[0].intrus = 1;
  d.items[0].intrus = 1;
  const parsed = parseBackup(JSON.stringify(d));
  assert.ok(!('intrus' in parsed.trips[0]) && !('intrus' in parsed.items[0]));
});

test('rappel d\'export : après 30 jours de changements non sauvegardés, reporté d\'une semaine', () => {
  const { store, tick } = phone();
  tick(60 * DAY);
  assert.equal(store.needsExport(), false);
  store.createTrip({ name: 'A', kind: 'rando' });
  tick(30 * DAY);
  assert.equal(store.needsExport(), false);
  store.createTrip({ name: 'B', kind: 'rando' }); // un nouveau changement ne repousse pas le rappel
  tick(DAY);
  assert.equal(store.needsExport(), true);
  store.snoozeExport();
  assert.equal(store.needsExport(), false);
  tick(7 * DAY);
  assert.equal(store.needsExport(), true);
  store.markExported();
  tick(100 * DAY);
  assert.equal(store.needsExport(), false);
});
