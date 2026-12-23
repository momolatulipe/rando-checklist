// Point d'entrée : crée le magasin de données et affiche la vue qui correspond à l'adresse (#/...).
import { createStore, memoryStorage, STORAGE_KEY } from './store.js';
import { h, toast, fill, icon } from './ui.js';
import { homeView } from './views/home.js';
import { newTripView } from './views/newtrip.js';
import { tripView } from './views/trip.js';
import { listView } from './views/list.js';
import { backupView } from './views/backup.js';

function openStorage() {
  try {
    const t = `${STORAGE_KEY}-test`;
    localStorage.setItem(t, t);
    localStorage.removeItem(t);
    return { storage: localStorage, persistent: true };
  } catch {
    // Stockage plein mais lisible : on garde les vraies données, pour pouvoir les voir et les exporter.
    try {
      if (localStorage.getItem(STORAGE_KEY)) return { storage: localStorage, persistent: true };
    } catch {
      // stockage interdit
    }
    return { storage: memoryStorage(), persistent: false };
  }
}

const opened = openStorage();
let { persistent } = opened;
let store;
try {
  store = createStore(opened.storage);
} catch (e) { // données illisibles et stockage plein : on n'y touche pas
  console.error(e);
  persistent = false;
  store = createStore(memoryStorage());
}
const app = document.getElementById('app');

const routes = [
  [/^\/$/, homeView],
  [/^\/nouvelle$/, newTripView],
  [/^\/sortie\/([\w-]+)$/, tripView],
  [/^\/liste$/, listView],
  [/^\/sauvegarde$/, backupView],
];

const NAV = [
  ['#/', 'Sorties', 'M3 19l6-11 4 7 2-3 6 7z M16 6a1.5 1.5 0 1 0 .01 0'],
  ['#/liste', 'Ma liste', 'M9 6h11 M9 12h11 M9 18h11 M4 6l1 1 2-2 M4 12l1 1 2-2 M4 18l1 1 2-2'],
  ['#/sauvegarde', 'Sauvegarde', 'M12 4v11 M7 10l5 5 5-5 M5 20h14'],
];

function navBar(path) {
  const section = `#/${path.split('/')[1] || ''}`;
  const active = NAV.some(([href]) => href === section) ? section : '#/';
  return h('nav', { class: 'tabbar', 'aria-label': 'Navigation principale' },
    NAV.map(([href, label, d]) => h('a', { href, class: href === active && 'active', 'aria-current': href === active && 'page' },
      icon(d), h('span', {}, label))));
}

function go(hash) {
  if (location.hash === hash) render();
  else location.hash = hash;
}

function render({ keepScroll = false } = {}) {
  const y = window.scrollY;
  const path = location.hash.replace(/^#/, '') || '/';
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
  let content;
  try {
    const route = routes.find(([re]) => re.test(path));
    content = route ? route[1]({ store, go, render }, ...path.match(route[0]).slice(1)) : message('Cette page n\'existe pas.');
  } catch (e) {
    console.error(e);
    content = message(`Erreur : ${e.message}`);
  }
  fill(app, content, navBar(path));
  window.scrollTo(0, keepScroll ? y : 0);
}

function message(text) {
  return h('section', { class: 'page' }, h('p', { class: 'empty' }, text), h('a', { class: 'btn primary block', href: '#/' }, 'Retour à l\'accueil'));
}

window.addEventListener('hashchange', () => render());

// Une autre page de l'app (onglet, app installée) a modifié les données : on se met à jour,
// sauf pendant une saisie. Chaque modification relit de toute façon le stockage avant d'écrire.
window.addEventListener('storage', (e) => {
  if (e.key !== STORAGE_KEY && e.key !== null) return;
  const typing = location.hash.startsWith('#/nouvelle') || document.querySelector('dialog[open]');
  if (store.sync() && !typing) render({ keepScroll: true });
});
render();

if (!persistent) {
  toast('Le navigateur refuse l\'enregistrement : tes listes seront perdues en fermant la page.', 'error');
} else if (store.wasRecovered()) {
  toast('Tes données étaient illisibles : elles ont été mises de côté et l\'app repart de la liste de départ.', 'error');
}

// App installable et hors ligne : le service worker met tous les fichiers en cache.
if ('serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.register('sw.js').then(
    // Cherche une nouvelle version dès l'ouverture : le navigateur, seul, peut attendre longtemps.
    (registration) => registration.update().catch(() => {}), // hors ligne : rien à faire
    (e) => console.warn('Service worker non installé :', e),
  );
}
// Demande au navigateur de ne pas effacer les données de lui-même quand la place manque.
navigator.storage?.persist?.().catch(() => {});
