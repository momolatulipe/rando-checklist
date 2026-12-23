import { test } from 'node:test';
import assert from 'node:assert/strict';
import { backupFileName, resultMessage } from '../js/views/backup.js';
import { plural } from '../js/ui.js';

test('nom du fichier de sauvegarde daté', () => {
  assert.equal(backupFileName(new Date(2026, 11, 9)), 'checklist-rando-sauvegarde-2026-12-09.json');
});

test('compte rendu d\'import', () => {
  assert.deepEqual(resultMessage({ itemsAdded: 1, tripsAdded: 2, tripsSkipped: 0 }, 'add'),
    ['1 affaire ajoutée à ta liste.', '2 sorties ajoutées.']);
  assert.deepEqual(resultMessage({ itemsAdded: 59, tripsAdded: 0, tripsSkipped: 1 }, 'replace'),
    ['Ta liste est remplacée : 59 affaires.', '1 sortie déjà présente, gardée telle quelle.']);
});

test('pluriels', () => {
  assert.equal(plural(0, 'sortie'), '0 sortie');
  assert.equal(plural(2, 'sortie'), '2 sorties');
});
