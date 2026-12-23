// Accueil : les sorties, avec leur avancement.
import { h, header, fill, icon, ICONS, KIND_LABEL, fmtDate, progressBar, confirmDialog, attempt } from '../ui.js';
import { progress } from '../store.js';

export function homeView({ store }) {
  const root = h('section', { class: 'page' });

  async function remove(trip) {
    if (await confirmDialog(`Supprimer la sortie « ${trip.name} » ? Ta liste de base ne change pas.`, { ok: 'Supprimer', danger: true })) {
      attempt(() => store.deleteTrip(trip.id));
      draw();
    }
  }

  function tripCard(trip) {
    const p = progress(trip.items);
    return h('li', { class: 'card trip' },
      h('a', { class: 'grow', href: `#/sortie/${trip.id}` },
        h('span', { class: 'item-title' }, trip.name),
        h('span', { class: 'trip-info' },
          h('span', { class: `badge ${trip.kind}` }, KIND_LABEL[trip.kind]),
          trip.date && h('span', {}, fmtDate(trip.date)),
          h('span', { class: 'count' }, `${p.done}/${p.total}`)),
        progressBar(p, `Avancement de ${trip.name}`)),
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': `Supprimer ${trip.name}`, onclick: () => remove(trip) }, icon(ICONS.trash)));
  }

  function draw() {
    const trips = store.trips();
    fill(root,
      header('Mes sorties'),
      store.needsExport() && h('div', { class: 'card reminder' },
        h('p', { class: 'item-title' }, 'Pense à sauvegarder'),
        h('p', {}, 'Tes derniers changements ne sont que sur ce téléphone, depuis plus de 30 jours.'),
        h('div', { class: 'row end' },
          h('button', { class: 'btn ghost', type: 'button', onclick: () => { attempt(() => store.snoozeExport()); draw(); } }, 'Plus tard'),
          h('a', { class: 'btn', href: '#/sauvegarde' }, 'Sauvegarder'))),
      h('a', { class: 'btn primary block big', href: '#/nouvelle' }, 'Nouvelle sortie'),
      trips.length
        ? h('ul', { class: 'list' }, trips.map(tripCard))
        : h('p', { class: 'empty' }, 'Aucune sortie pour l\'instant. Crée la première : elle reprendra les affaires de ta liste.'));
  }

  draw();
  return root;
}
