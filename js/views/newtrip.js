// Nouvelle sortie : depuis la liste de base, ou en repartant d'une ancienne sortie.
import { h, header, fill, KIND_LABEL, textField, selectField, radioField, checkField, toast, plural } from '../ui.js';

export function newTripView({ store, go }) {
  const trips = store.trips();
  const choices = h('div');

  /** Partie du formulaire qui dépend du point de départ. */
  function drawChoices(fromId) {
    if (!fromId) {
      fill(choices, radioField('Type', 'kind', [['rando', 'Rando'], ['velo', 'Vélo']], 'rando'));
      return;
    }
    const from = store.trip(fromId);
    const missing = store.missingFrom(fromId);
    fill(choices,
      h('p', { class: 'hint' }, `${KIND_LABEL[from.kind]} : mêmes affaires, quantités et mises de côté, tout décoché.`),
      missing.length > 0 && h('fieldset', { class: 'field card' },
        h('legend', { class: 'sr-only' }, 'Affaires absentes de cette sortie'),
        h('p', { class: 'item-title' }, `${plural(missing.length, 'affaire')} de ta liste ${missing.length > 1 ? 'ne sont' : 'n\'est'} pas dans cette sortie. À ajouter ?`),
        missing.map((i) => checkField(i.name, { name: 'missing', value: i.id, checked: true }))));
  }
  drawChoices('');

  function submit(e) {
    e.preventDefault();
    const data = new FormData(e.target);
    const from = data.get('from');
    const input = { name: data.get('name'), date: data.get('date') };
    try {
      const trip = from
        ? store.copyTrip(from, { ...input, addMissing: data.getAll('missing') })
        : store.createTrip({ ...input, kind: data.get('kind') });
      go(`#/sortie/${trip.id}`);
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  return h('section', { class: 'page' },
    header('Nouvelle sortie', { back: '#/' }),
    h('form', { onsubmit: submit },
      textField('Nom', 'name', { placeholder: 'Ex. Vercors en juin', required: true }),
      textField('Date de départ (facultatif)', 'date', { type: 'date', maxlength: null }),
      trips.length > 0 && selectField('Partir de', 'from',
        [['', 'Ma liste de base'], ...trips.map((t) => [t.id, `${t.name} (${KIND_LABEL[t.kind].toLowerCase()})`])], '',
        { onchange: (e) => {
          if (e.target.value && !store.trip(e.target.value)) { // supprimée depuis une autre page
            toast('Cette sortie n\'existe plus.', 'error');
            e.target.selectedOptions[0].remove();
            e.target.value = '';
          }
          drawChoices(e.target.value);
        } }),
      choices,
      h('button', { class: 'btn primary block big', type: 'submit' }, 'Créer la sortie')));
}
