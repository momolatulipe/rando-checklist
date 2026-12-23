// Petits outils d'affichage. Les éléments sont créés sans innerHTML, car les noms
// sont saisis par l'utilisateur ou viennent d'un fichier importé.

const HTML_NS = 'http://www.w3.org/1999/xhtml';
const SVG_NS = 'http://www.w3.org/2000/svg';
const SVG_TAGS = new Set(['svg', 'path']);

/**
 * h('button', { class: 'btn', onclick: fn }, 'Texte', autreElement)
 * Les attributs on* deviennent des écouteurs ; `false`/`null` sont ignorés.
 */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElementNS(SVG_TAGS.has(tag) ? SVG_NS : HTML_NS, tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'value' && 'value' in el) el.value = v;
    else if (k === 'checked' && 'checked' in el) el.checked = !!v;
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  append(el, children);
  return el;
}

function append(el, children) {
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}

/** Remplace le contenu d'un élément (ignore false/null comme h()). */
export function fill(el, ...children) {
  el.replaceChildren();
  append(el, children);
  return el;
}

export const icon = (d) => h('svg', { viewBox: '0 0 24 24', class: 'icon', 'aria-hidden': 'true' }, h('path', { d }));
export const ICONS = {
  trash: 'M5 7h14 M10 7V4h4v3 M7 7l1 13h8l1-13 M10 11v5 M14 11v5',
  aside: 'M12 4a8 8 0 1 0 .01 0 M8 12h8',
};

export const KIND_LABEL = { rando: 'Rando', velo: 'Vélo', both: 'Les deux' };
export const plural = (n, one, many = `${one}s`) => `${n} ${n > 1 ? many : one}`;

/** « 12 juin 2027 » à partir de « 2027-06-12 ». */
export function fmtDate(date) {
  return new Date(`${date}T00:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
}

/** En-tête de page avec bouton retour facultatif. */
export function header(title, { back, action } = {}) {
  return h('header', { class: 'topbar' },
    back ? h('a', { class: 'icon-btn back', href: back, 'aria-label': 'Retour' }, '‹') : h('span', { class: 'icon-spacer' }),
    h('h1', {}, title),
    action || h('span', { class: 'icon-spacer' }));
}

export function progressBar({ done, total }, label) {
  return h('div', {
    class: `bar${total > 0 && done === total ? ' full' : ''}`, role: 'progressbar', 'aria-label': label,
    'aria-valuemin': 0, 'aria-valuemax': total, 'aria-valuenow': done, 'aria-valuetext': `${done} sur ${total}`,
  }, h('span', { style: `width:${total ? (100 * done) / total : 0}%` }));
}

/** Message bref en bas de l'écran. */
export function toast(message, kind = 'info') {
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  const el = h('div', { class: `toast ${kind}`, role: kind === 'error' ? 'alert' : 'status' }, message);
  document.body.append(el);
  setTimeout(() => el.classList.add('show'), 10);
  setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 300); }, 3500);
}

/** Lance une action et affiche son erreur éventuelle. Renvoie true si elle a réussi. */
export function attempt(fn) {
  try {
    fn();
    return true;
  } catch (e) {
    toast(e.message, 'error');
    return false;
  }
}

/** Redonne le focus à un élément réaffiché, une fois la boîte de dialogue fermée. */
export const focusLater = (id) => setTimeout(() => document.getElementById(id)?.focus({ preventScroll: true }));

function openDialog(dlg) {
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
}

/** Confirmation. Renvoie une promesse booléenne. */
export function confirmDialog(message, { ok = 'Confirmer', danger = false } = {}) {
  return new Promise((resolve) => {
    const dlg = h('dialog', { class: 'dialog', 'aria-label': 'Confirmation' },
      h('p', {}, message),
      h('div', { class: 'row end' },
        h('button', { class: 'btn ghost', type: 'button', onclick: () => dlg.close('no') }, 'Annuler'),
        h('button', { class: `btn ${danger ? 'danger' : 'primary'}`, type: 'button', onclick: () => dlg.close('yes') }, ok)));
    dlg.addEventListener('close', () => resolve(dlg.returnValue === 'yes'));
    openDialog(dlg);
  });
}

/**
 * Formulaire dans une boîte de dialogue. onSubmit reçoit les champs ; s'il lève une erreur,
 * elle s'affiche et la boîte reste ouverte. extra(fermer) ajoute des boutons sous le formulaire.
 */
export function formDialog(title, fields, { ok = 'Enregistrer', onSubmit, extra }) {
  const error = h('p', { class: 'error', role: 'alert' });
  const dlg = h('dialog', { class: 'dialog', 'aria-label': title },
    h('form', {
      onsubmit: (e) => {
        e.preventDefault();
        try {
          onSubmit(Object.fromEntries(new FormData(e.target)));
          dlg.close();
        } catch (err) {
          error.textContent = err.message;
        }
      },
    },
    h('h2', {}, title), fields, error,
    h('div', { class: 'row end' },
      h('button', { class: 'btn ghost', type: 'button', onclick: () => dlg.close() }, 'Annuler'),
      h('button', { class: 'btn primary', type: 'submit' }, ok))),
    extra && extra(() => dlg.close()));
  openDialog(dlg);
}

// Champs de formulaire

export const textField = (label, name, attrs = {}) => h('label', { class: 'field' },
  h('span', { class: 'label' }, label),
  h('input', { type: 'text', name, maxlength: 60, autocomplete: 'off', ...attrs }));

export const qtyField = (qty) => textField('Quantité (facultatif)', 'qty', {
  type: 'number', min: 1, max: 99, step: 1, inputmode: 'numeric', maxlength: null, value: qty ?? '',
});

/** options : [[valeur, texte], ...] */
export const selectField = (label, name, options, selected, attrs = {}) => h('label', { class: 'field' },
  h('span', { class: 'label' }, label),
  h('select', { name, ...attrs }, options.map(([v, text]) => h('option', { value: v, selected: v === selected }, text))));

export const radioField = (label, name, options, selected, onchange) => h('fieldset', { class: 'field' },
  h('legend', { class: 'label' }, label),
  h('div', { class: 'seg' }, options.map(([v, text]) => h('label', {},
    h('input', { type: 'radio', name, value: v, checked: v === selected, required: true, onchange: onchange && (() => onchange(v)) }),
    h('span', {}, text)))));

export const checkField = (label, attrs) => h('label', { class: 'check-line' },
  h('input', { type: 'checkbox', ...attrs }), h('span', {}, label));
