// Ma liste : la liste de base, qui sert de modèle aux nouvelles sorties.
import {
  h, header, fill, KIND_LABEL, formDialog, confirmDialog, textField, qtyField, selectField, radioField, attempt, toast, plural, focusLater,
} from '../ui.js';

export function listView({ store }) {
  const root = h('section', { class: 'page' });

  function redraw() {
    const y = window.scrollY;
    draw();
    window.scrollTo(0, y);
  }

  const itemFields = (item) => [
    textField('Nom', 'name', { value: item.name ?? '', required: true }),
    selectField('Catégorie', 'categoryId', store.categories().map((c) => [c.id, c.name]), item.categoryId),
    radioField('Pour', 'kind', Object.entries(KIND_LABEL), item.kind ?? 'both'),
    qtyField(item.qty),
  ];

  function addItem(categoryId) {
    formDialog('Ajouter une affaire', itemFields({ categoryId }), {
      ok: 'Ajouter',
      onSubmit: (data) => { const item = store.addItem(data); redraw(); toast(`« ${item.name} » ajouté à ta liste.`); },
    });
  }

  function editItem(item) {
    formDialog('Modifier l\'affaire', itemFields(item), {
      onSubmit: (data) => { store.updateItem(item.id, data); redraw(); focusLater(`i-${item.id}`); },
      extra: (close) => h('button', {
        class: 'btn ghost block danger-text', type: 'button',
        onclick: async () => {
          close();
          if (await confirmDialog(`Supprimer « ${item.name} » de ta liste ? Les sorties déjà créées ne changent pas.`, { ok: 'Supprimer', danger: true })) {
            attempt(() => store.deleteItem(item.id));
            redraw();
          }
        },
      }, 'Supprimer de ma liste'),
    });
  }

  function addCategory() {
    formDialog('Ajouter une catégorie', textField('Nom', 'name', { required: true }), {
      ok: 'Ajouter',
      onSubmit: ({ name }) => { store.addCategory(name); redraw(); },
    });
  }

  function editCategory(category, empty) {
    formDialog('Modifier la catégorie', [
      textField('Nom', 'name', { value: category.name, required: true }),
      !empty && h('p', { class: 'hint' }, 'Pour supprimer cette catégorie, déplace ou supprime d\'abord ses affaires.'),
    ], {
      onSubmit: ({ name }) => { store.renameCategory(category.id, name); redraw(); focusLater(`cat-${category.id}`); },
      extra: empty && ((close) => h('button', {
        class: 'btn ghost block danger-text', type: 'button',
        onclick: () => { close(); attempt(() => store.deleteCategory(category.id)); redraw(); },
      }, 'Supprimer la catégorie')),
    });
  }

  const itemRow = (item) => h('li', {},
    h('button', { class: 'item list-button', id: `i-${item.id}`, type: 'button', onclick: () => editItem(item) },
      h('span', { class: 'grow item-name' }, item.name),
      item.qty && h('span', { class: 'muted' }, `× ${item.qty}`),
      item.kind !== 'both' && h('span', { class: `badge ${item.kind}` }, KIND_LABEL[item.kind]),
      h('span', { class: 'sr-only' }, ' : modifier')));

  function draw() {
    const categories = store.categories();
    fill(root,
      header('Ma liste'),
      h('p', { class: 'hint' }, `${plural(store.items().length, 'affaire')}. C'est le modèle de tes nouvelles sorties : la modifier ne change pas celles déjà créées. Touche une affaire pour la modifier.`),
      categories.map((c) => {
        const items = store.itemsOf(c.id);
        return h('section', {},
          h('div', { class: 'section-head' },
            h('h2', {}, c.name),
            h('div', { class: 'row' },
              h('button', { class: 'btn ghost small', id: `cat-${c.id}`, type: 'button', 'aria-label': `Modifier la catégorie ${c.name}`, onclick: () => editCategory(c, !items.length) }, 'Modifier'),
              h('button', { class: 'btn small', type: 'button', 'aria-label': `Ajouter une affaire dans ${c.name}`, onclick: () => addItem(c.id) }, 'Ajouter'))),
          items.length
            ? h('ul', { class: 'list box' }, items.map(itemRow))
            : h('p', { class: 'hint' }, 'Aucune affaire.'));
      }),
      h('button', { class: 'btn block', type: 'button', onclick: addCategory }, 'Ajouter une catégorie'));
  }

  draw();
  return root;
}
