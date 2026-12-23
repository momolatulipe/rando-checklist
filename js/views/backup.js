// Sauvegarde : exporter toutes les données dans un fichier, et les réimporter.
import { h, header, fill, toast, plural, confirmDialog } from '../ui.js';
import { parseBackup } from '../store.js';

export function backupFileName(date = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `checklist-rando-sauvegarde-${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}.json`;
}

export function resultMessage({ itemsAdded, tripsAdded, tripsSkipped }, mode) {
  return [
    mode === 'replace'
      ? `Ta liste est remplacée : ${plural(itemsAdded, 'affaire')}.`
      : `${plural(itemsAdded, 'affaire ajoutée', 'affaires ajoutées')} à ta liste.`,
    tripsAdded > 0 && `${plural(tripsAdded, 'sortie ajoutée', 'sorties ajoutées')}.`,
    tripsSkipped > 0 && `${plural(tripsSkipped, 'sortie déjà présente, gardée telle quelle', 'sorties déjà présentes, gardées telles quelles')}.`,
  ].filter(Boolean);
}

export function backupView({ store }) {
  const root = h('section', { class: 'page' });
  const result = h('div', { 'aria-live': 'polite' });

  function exportFile() {
    try {
      const url = URL.createObjectURL(new Blob([store.exportData()], { type: 'application/json' }));
      const a = h('a', { href: url, download: backupFileName() });
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      store.markExported();
      toast('Fichier de sauvegarde créé (dossier Téléchargements).');
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  const failure = (message) => fill(result, h('div', { class: 'card' },
    h('p', { class: 'error' }, message), h('p', { class: 'hint' }, 'Rien n\'a été modifié.')));

  async function run(text, mode) {
    if (mode === 'replace' && !await confirmDialog(
      'Remplacer ta liste de base par celle du fichier ? Ta liste actuelle sera perdue. Tes sorties restent.',
      { ok: 'Remplacer', danger: true },
    )) return;
    try {
      const r = store.importData(text, mode);
      draw();
      fill(result, h('div', { class: 'card' }, h('p', { class: 'item-title' }, 'Import terminé.'), resultMessage(r, mode).map((m) => h('p', {}, m))));
    } catch (e) {
      failure(e.message);
    }
  }

  async function chooseFile(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const data = parseBackup(text);
      fill(result, h('div', { class: 'card' },
        h('p', { class: 'item-title' }, `Ce fichier contient ${plural(data.items.length, 'affaire')} et ${plural(data.trips.length, 'sortie')}.`),
        h('p', {}, 'Que faire de ta liste de base ? Dans les deux cas, les sorties du fichier s\'ajoutent aux tiennes.'),
        h('button', { class: 'btn block', type: 'button', onclick: () => run(text, 'add') }, 'Ajouter ce qui manque'),
        h('p', { class: 'hint' }, 'Garde ta liste et la complète.'),
        h('button', { class: 'btn block', type: 'button', onclick: () => run(text, 'replace') }, 'Remplacer ma liste'),
        h('p', { class: 'hint' }, 'Conseillé sur un nouveau téléphone : tu retrouves exactement ta liste.'),
        h('button', { class: 'btn ghost block', type: 'button', onclick: () => fill(result) }, 'Annuler')));
      result.scrollIntoView({ block: 'nearest' });
    } catch (err) {
      failure(err.message);
    }
  }

  function draw() {
    fill(root,
      header('Sauvegarde'),
      h('p', {}, `Sur cet appareil : ${plural(store.items().length, 'affaire')} dans ta liste, ${plural(store.trips().length, 'sortie')}.`),
      h('p', { class: 'hint' }, 'Tes listes sont gardées uniquement dans ce navigateur. Effacer ses données, désinstaller l\'app ou changer de téléphone peut les faire disparaître : exporte un fichier de temps en temps et garde-le en lieu sûr (Drive, mail…).'),
      h('div', { class: 'section-head' }, h('h2', {}, 'Exporter')),
      h('button', { class: 'btn primary block big', type: 'button', onclick: exportFile }, 'Exporter mes données'),
      h('div', { class: 'section-head' }, h('h2', {}, 'Importer')),
      h('input', { id: 'import-file', class: 'sr-only file-input', type: 'file', accept: '.json,application/json', onchange: chooseFile }),
      h('label', { class: 'btn block big', for: 'import-file' }, 'Choisir un fichier de sauvegarde'),
      result);
  }

  draw();
  return root;
}
