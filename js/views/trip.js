// Écran d'une sortie : cocher, mettre de côté, quantités, ajouter une affaire.
import {
  h, header, fill, icon, ICONS, KIND_LABEL, fmtDate, progressBar, formDialog, textField, qtyField, selectField, checkField,
  attempt, toast, focusLater,
} from '../ui.js';
import { progress, groupByCategory, sameName } from '../store.js';

export function tripView({ store }, id) {
  const root = h('section', { class: 'page' });
  let asideOpen = false;

  const isReady = () => {
    const p = progress(store.trip(id)?.items ?? []);
    return p.total > 0 && p.done === p.total;
  };

  /** Applique une modification, réaffiche, et garde la position et l'élément actif. */
  function update(fn, focusId) {
    const ok = attempt(fn);
    const y = window.scrollY;
    draw();
    window.scrollTo(0, y);
    if (focusId) document.getElementById(focusId)?.focus({ preventScroll: true });
    return ok;
  }

  function editTrip(trip) {
    formDialog('Modifier la sortie', [
      textField('Nom', 'name', { value: trip.name, required: true }),
      textField('Date de départ (facultatif)', 'date', { type: 'date', maxlength: null, value: trip.date ?? '' }),
    ], { onSubmit: (data) => { store.updateTrip(id, data); draw(); } });
  }

  function editQty(item) {
    formDialog(item.name, qtyField(item.qty), {
      onSubmit: ({ qty }) => { store.setTripQty(id, item.id, qty); update(() => {}); focusLater(`q-${item.id}`); },
    });
  }

  function addItem(trip) {
    const names = [];
    for (const name of [...trip.items.map((i) => i.category), ...store.categories().map((c) => c.name)]) {
      if (!names.some((n) => sameName(n, name))) names.push(name);
    }
    if (!names.length) names.push('Divers');
    formDialog('Ajouter une affaire', [
      textField('Nom', 'name', { required: true }),
      selectField('Catégorie', 'category', names.map((n) => [n, n]), names[0]),
      qtyField(null),
      checkField('Garder aussi pour les prochaines sorties', { name: 'keep' }),
    ], {
      ok: 'Ajouter',
      onSubmit: (data) => {
        const item = store.addTripItem(id, { ...data, keep: !!data.keep });
        update(() => {});
        toast(`« ${item.name} » ajouté dans ${item.category}.`);
      },
    });
  }

  function row(item) {
    const boxId = `c-${item.id}`;
    return h('li', { class: `item${item.checked ? ' done' : ''}` },
      h('label', { class: 'check-line grow' },
        h('input', {
          type: 'checkbox', id: boxId, checked: item.checked,
          onchange: (e) => {
            const { checked } = e.target;
            // Le message du haut peut être hors de l'écran : on le répète en bas.
            if (update(() => store.setChecked(id, item.id, checked), boxId) && checked && isReady()) toast('Tout est prêt. Bonne route !');
          },
        }),
        h('span', {}, item.name)),
      h('button', { class: 'qty', id: `q-${item.id}`, type: 'button', 'aria-label': `Quantité de ${item.name} : ${item.qty ?? 'aucune'}`, onclick: () => editQty(item) },
        item.qty ? `× ${item.qty}` : 'Qté'),
      h('button', {
        class: 'icon-btn', type: 'button', 'aria-label': `Pas cette fois : ${item.name}`, title: 'Pas cette fois',
        onclick: () => { if (update(() => store.setAside(id, item.id, true))) toast(`« ${item.name} » : pas cette fois.`); },
      }, icon(ICONS.aside)));
  }

  function asideRow(item) {
    return h('li', { class: 'item' },
      h('span', { class: 'grow item-name' }, item.name),
      !item.baseId && h('button', {
        class: 'btn ghost small danger-text', type: 'button', 'aria-label': `Retirer ${item.name} de la sortie`,
        onclick: () => update(() => store.removeTripItem(id, item.id)),
      }, 'Retirer'),
      h('button', {
        class: 'btn small', type: 'button', 'aria-label': `Remettre ${item.name}`,
        onclick: () => update(() => store.setAside(id, item.id, false)),
      }, 'Remettre'));
  }

  function draw() {
    const trip = store.trip(id);
    if (!trip) {
      fill(root, header('Sortie', { back: '#/' }), h('p', { class: 'empty' }, 'Cette sortie n\'existe plus.'));
      return;
    }
    const p = progress(trip.items);
    const aside = trip.items.filter((i) => i.aside);
    fill(root,
      header(trip.name, { back: '#/', action: h('button', { class: 'btn ghost small', type: 'button', onclick: () => editTrip(trip) }, 'Modifier') }),
      h('div', { class: 'summary' },
        h('div', { class: 'trip-info' },
          h('span', { class: `badge ${trip.kind}` }, KIND_LABEL[trip.kind]),
          trip.date && h('span', {}, fmtDate(trip.date)),
          h('span', { class: 'count' }, `${p.done}/${p.total}`)),
        progressBar(p, 'Avancement de la sortie')),
      isReady() && h('p', { class: 'ready' }, 'Tout est prêt. Bonne route !'),
      groupByCategory(trip.items).map((g) => {
        const gp = progress(g.items);
        return h('section', {},
          h('div', { class: 'section-head' },
            h('h2', {}, g.name),
            h('span', { class: `count${gp.done === gp.total ? ' ok' : ''}` }, `${gp.done}/${gp.total}`)),
          h('ul', { class: 'list box' }, g.items.map(row)));
      }),
      h('button', { class: 'btn block', type: 'button', onclick: () => addItem(trip) }, 'Ajouter une affaire'),
      aside.length > 0 && h('details', { class: 'aside', open: asideOpen, ontoggle: (e) => { asideOpen = e.target.open; } },
        h('summary', {}, `Pas cette fois (${aside.length})`),
        h('ul', { class: 'list box' }, aside.map(asideRow))));
  }

  draw();
  return root;
}
