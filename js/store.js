// Données de l'app : liste de base (catégories, affaires) et sorties. Gardées dans le stockage
// du navigateur (localStorage) sous forme de JSON versionné. Rien n'est envoyé ailleurs.
import { defaultBase } from './defaults.js';

export const STORAGE_KEY = 'rando-checklist';
export const DATA_VERSION = 1;
export const KINDS = ['rando', 'velo'];
export const MAX_NAME = 60;
export const MAX_QTY = 99;
export const EXPORT_APP = 'rando-checklist';

const DAY = 24 * 3600 * 1000;
export const REMINDER_AFTER = 30 * DAY;
export const SNOOZE = 7 * DAY;

const ITEM_KINDS = [...KINDS, 'both'];

const clone = (x) => JSON.parse(JSON.stringify(x));
const cleanName = (s) => String(s ?? '').trim().replace(/\s+/g, ' ');
const key = (s) => cleanName(s).toLocaleLowerCase('fr');
export const sameName = (a, b) => key(a) === key(b);
const matchesKind = (item, kind) => item.kind === 'both' || item.kind === kind;

const initialState = () => ({
  version: DATA_VERSION,
  ...defaultBase(),
  trips: [],
  unsavedSince: null, // date du premier changement depuis le dernier export
  snoozedUntil: null, // rappel d'export masqué jusqu'à cette date
});

export function newId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

/** Avancement d'une liste d'affaires, sans celles mises de côté. */
export function progress(items) {
  const kept = items.filter((i) => !i.aside);
  return { done: kept.filter((i) => i.checked).length, total: kept.length };
}

/** Affaires d'une sortie (hors mises de côté) groupées par catégorie, dans leur ordre d'arrivée. */
export function groupByCategory(items) {
  const groups = new Map();
  for (const item of items) {
    if (item.aside) continue;
    const k = key(item.category);
    if (!groups.has(k)) groups.set(k, { name: item.category, items: [] });
    groups.get(k).items.push(item);
  }
  return [...groups.values()];
}

// Contrôles de forme

/** Identifiant utilisable dans les adresses de l'app (#/sortie/<id>). */
const isId = (id) => typeof id === 'string' && /^[\w-]{1,64}$/.test(id);
const isName = (s) => typeof s === 'string' && cleanName(s) === s && s.length > 0 && s.length <= MAX_NAME;
const isQty = (q) => q === null || (Number.isInteger(q) && q >= 1 && q <= MAX_QTY);
const isTime = (t) => Number.isFinite(t) && t >= 0;
const isObject = (o) => !!o && typeof o === 'object';
const unique = (list, fn) => new Set(list.map(fn)).size === list.length;

export function isDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

/** Vérifie que des données ont la forme attendue. Renvoie un message d'erreur, ou null. */
export function checkShape(data) {
  if (!isObject(data)) return 'aucune donnée.';
  if (!Number.isInteger(data.version) || data.version < 1) return 'version absente.';
  if (data.version > DATA_VERSION) return 'elle vient d\'une version plus récente de l\'app.';
  const { categories, items, trips } = data;
  if (![categories, items, trips].every(Array.isArray)) return 'liste ou sorties absentes.';
  if (!categories.every((c) => isObject(c) && isId(c.id) && isName(c.name))
    || !unique(categories, (c) => c.id) || !unique(categories, (c) => key(c.name))) return 'catégorie mal formée.';
  const catIds = new Set(categories.map((c) => c.id));
  if (!items.every((i) => isObject(i) && isId(i.id) && isName(i.name) && catIds.has(i.categoryId)
    && ITEM_KINDS.includes(i.kind) && isQty(i.qty))
    || !unique(items, (i) => i.id) || !unique(items, (i) => key(i.name))) return 'affaire mal formée.';
  if (!trips.every((t) => isObject(t) && isId(t.id) && isName(t.name) && KINDS.includes(t.kind)
    && (t.date === null || isDate(t.date)) && isTime(t.createdAt) && Array.isArray(t.items)
    && t.items.every((i) => isObject(i) && isId(i.id) && (i.baseId === null || isId(i.baseId)) && isName(i.name)
      && isName(i.category) && isQty(i.qty) && typeof i.checked === 'boolean' && typeof i.aside === 'boolean')
    && unique(t.items, (i) => i.id) && unique(t.items, (i) => key(i.name)))
    || !unique(trips, (t) => t.id)) return 'sortie mal formée.';
  if (![data.unsavedSince, data.snoozedUntil].every((t) => t == null || isTime(t))) return 'date mal formée.';
  return null;
}

/** Lit un fichier de sauvegarde. Lève une erreur claire s'il n'est pas utilisable. */
export function parseBackup(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Ce fichier n\'est pas une sauvegarde de la checklist (format illisible).');
  }
  if (data?.app !== EXPORT_APP) throw new Error('Ce fichier n\'est pas une sauvegarde de la checklist.');
  const problem = checkShape(data);
  if (problem) throw new Error(`Sauvegarde refusée : ${problem}`);
  // Seuls les champs connus sont repris.
  return {
    categories: data.categories.map(({ id, name }) => ({ id, name })),
    items: data.items.map(({ id, name, categoryId, kind, qty }) => ({ id, name, categoryId, kind, qty })),
    trips: data.trips.map(({ id, name, kind, date, createdAt, items }) => ({
      id, name, kind, date, createdAt,
      items: items.map((i) => ({
        id: i.id, baseId: i.baseId, name: i.name, category: i.category, qty: i.qty, checked: i.checked, aside: i.aside,
      })),
    })),
  };
}

/**
 * Crée le magasin de données.
 * @param {Storage} storage un objet avec getItem/setItem/removeItem (localStorage par défaut)
 * @param {() => number} now horloge (injectable pour les tests)
 */
export function createStore(storage = globalThis.localStorage, now = () => Date.now()) {
  let lastRaw = null;
  let recovered = false; // des données illisibles ont été mises de côté
  let state = load();

  function load() {
    const raw = storage.getItem(STORAGE_KEY);
    lastRaw = raw;
    if (!raw) return initialState();
    try {
      const data = JSON.parse(raw);
      const problem = checkShape(data);
      if (problem) throw new Error(problem);
      return { ...initialState(), ...data };
    } catch {
      // Données illisibles : on les met de côté au lieu de les écraser.
      storage.setItem(`${STORAGE_KEY}-illisible-${now()}`, raw);
      storage.removeItem(STORAGE_KEY);
      lastRaw = null;
      recovered = true;
      return initialState();
    }
  }

  function save() {
    const raw = JSON.stringify(state);
    storage.setItem(STORAGE_KEY, raw);
    lastRaw = raw;
  }

  /**
   * Relit le stockage si une autre page de l'app (onglet, app installée) l'a modifié.
   * Renvoie true si l'état a changé.
   */
  function sync() {
    if (storage.getItem(STORAGE_KEY) === lastRaw) return false;
    state = load();
    return true;
  }

  /**
   * Toute modification passe par ici : elle repart des données à jour du stockage,
   * et ne laisse aucune trace si elle échoue (saisie refusée, stockage plein).
   */
  function change(fn) {
    sync();
    const before = clone(state);
    try {
      const result = fn();
      state.unsavedSince ??= now();
      save();
      return result;
    } catch (e) {
      state = before;
      throw e;
    }
  }

  const find = (list, id, message) => {
    const found = list.find((x) => x.id === id);
    if (!found) throw new Error(message);
    return found;
  };
  const findItem = (id) => find(state.items, id, 'Affaire introuvable.');
  const findCategory = (id) => find(state.categories, id, 'Catégorie introuvable.');
  const findTrip = (id) => find(state.trips, id, 'Sortie introuvable.');

  function validName(name) {
    const n = cleanName(name);
    if (!n) throw new Error('Le nom ne peut pas être vide.');
    if (n.length > MAX_NAME) throw new Error(`Le nom est trop long (${MAX_NAME} caractères au plus).`);
    return n;
  }

  function uniqueName(list, name, exceptId, where) {
    const n = validName(name);
    if (list.some((x) => x.id !== exceptId && sameName(x.name, n))) throw new Error(`« ${n} » est déjà dans ${where}.`);
    return n;
  }

  function validQty(qty) {
    if (qty == null || qty === '') return null;
    const n = Number(qty);
    if (!isQty(n)) throw new Error(`La quantité va de 1 à ${MAX_QTY}.`);
    return n;
  }

  function validKind(kind, allowed) {
    if (!allowed.includes(kind)) throw new Error('Choisis rando ou vélo.');
    return kind;
  }

  function validDate(date) {
    if (!date) return null;
    if (!isDate(date)) throw new Error('Cette date n\'existe pas.');
    return date;
  }

  const toTripItem = (item) => ({
    id: newId(), baseId: item.id, name: item.name, category: findCategory(item.categoryId).name,
    qty: item.qty, checked: false, aside: false,
  });

  /** Affaires de la base, dans l'ordre des catégories. */
  const orderedBase = () => state.categories.flatMap((c) => state.items.filter((i) => i.categoryId === c.id));

  function missingFrom(trip) {
    return orderedBase().filter((i) => matchesKind(i, trip.kind)
      && !trip.items.some((t) => t.baseId === i.id || sameName(t.name, i.name)));
  }

  function pushTrip(name, kind, date, items) {
    const trip = { id: newId(), name: validName(name), kind, date: validDate(date), createdAt: now(), items };
    state.trips.push(trip);
    return trip;
  }

  function changeTripItem(tripId, itemId, fn) {
    return change(() => fn(find(findTrip(tripId).items, itemId, 'Affaire introuvable.')));
  }

  return {
    sync,
    wasRecovered: () => recovered,

    // Lecture
    categories: () => state.categories,
    items: () => state.items,
    itemsOf: (categoryId) => state.items.filter((i) => i.categoryId === categoryId),
    /** Sorties : les plus récentes d'abord (date de départ, sinon date de création). */
    trips() {
      const when = (t) => (t.date ? new Date(`${t.date}T00:00:00`).getTime() : t.createdAt);
      return [...state.trips].sort((a, b) => when(b) - when(a) || b.createdAt - a.createdAt);
    },
    trip: (id) => state.trips.find((t) => t.id === id) ?? null,
    /** Affaires de la base absentes d'une sortie (ajoutées depuis), pour les proposer en la copiant. */
    missingFrom: (tripId) => missingFrom(findTrip(tripId)),

    // Liste de base
    addCategory: (name) => change(() => {
      const category = { id: newId(), name: uniqueName(state.categories, name, null, 'tes catégories') };
      state.categories.push(category);
      return category;
    }),
    renameCategory: (id, name) => change(() => {
      findCategory(id).name = uniqueName(state.categories, name, id, 'tes catégories');
    }),
    deleteCategory: (id) => change(() => {
      findCategory(id);
      if (state.items.some((i) => i.categoryId === id)) throw new Error('Cette catégorie contient encore des affaires.');
      state.categories = state.categories.filter((c) => c.id !== id);
    }),
    addItem: ({ name, categoryId, kind = 'both', qty = null }) => change(() => {
      const item = {
        id: newId(), name: uniqueName(state.items, name, null, 'ta liste'), categoryId: findCategory(categoryId).id,
        kind: validKind(kind, ITEM_KINDS), qty: validQty(qty),
      };
      state.items.push(item);
      return item;
    }),
    updateItem: (id, { name, categoryId, kind, qty }) => change(() => {
      const item = findItem(id);
      const next = {
        id, name: uniqueName(state.items, name, id, 'ta liste'), categoryId: findCategory(categoryId).id,
        kind: validKind(kind, ITEM_KINDS), qty: validQty(qty),
      };
      if (next.categoryId === item.categoryId) Object.assign(item, next);
      else state.items = [...state.items.filter((i) => i.id !== id), next]; // en fin de sa nouvelle catégorie
    }),
    deleteItem: (id) => change(() => {
      findItem(id);
      state.items = state.items.filter((i) => i.id !== id);
    }),

    // Sorties
    createTrip: ({ name, kind, date = null }) => change(() => {
      validKind(kind, KINDS);
      return pushTrip(name, kind, date, orderedBase().filter((i) => matchesKind(i, kind)).map(toTripItem));
    }),
    /** Repart d'une ancienne sortie : mêmes affaires, quantités et mises de côté, tout décoché. */
    copyTrip: (fromId, { name, date = null, addMissing = [] }) => change(() => {
      const from = findTrip(fromId);
      const added = missingFrom(from).filter((i) => addMissing.includes(i.id)).map(toTripItem);
      return pushTrip(name, from.kind, date, [...from.items.map((i) => ({ ...i, id: newId(), checked: false })), ...added]);
    }),
    updateTrip: (id, { name, date }) => change(() => {
      Object.assign(findTrip(id), { name: validName(name), date: validDate(date) });
    }),
    deleteTrip: (id) => change(() => {
      findTrip(id);
      state.trips = state.trips.filter((t) => t.id !== id);
    }),

    // Affaires d'une sortie
    setChecked: (tripId, itemId, checked) => changeTripItem(tripId, itemId, (i) => { i.checked = !!checked; }),
    setAside: (tripId, itemId, aside) => changeTripItem(tripId, itemId, (i) => { i.aside = !!aside; i.checked = false; }),
    setTripQty: (tripId, itemId, qty) => changeTripItem(tripId, itemId, (i) => { i.qty = validQty(qty); }),
    /** Ajoute une affaire à une sortie et, si keep, à la liste de base (pour la rando et le vélo). */
    addTripItem: (tripId, { name, category, qty = null, keep = false }) => change(() => {
      const trip = findTrip(tripId);
      const n = validName(name);
      const existing = trip.items.find((i) => sameName(i.name, n));
      if (existing) {
        throw new Error(existing.aside ? `« ${n} » est dans « Pas cette fois ».` : `« ${n} » est déjà dans cette sortie.`);
      }
      const cat = validName(category);
      const q = validQty(qty);
      let base = state.items.find((i) => sameName(i.name, n));
      if (keep && base) {
        if (!matchesKind(base, trip.kind)) base.kind = 'both';
      } else if (keep) {
        let c = state.categories.find((x) => sameName(x.name, cat));
        if (!c) { c = { id: newId(), name: cat }; state.categories.push(c); }
        base = { id: newId(), name: n, categoryId: c.id, kind: 'both', qty: q };
        state.items.push(base);
      }
      const item = { id: newId(), baseId: base?.id ?? null, name: n, category: cat, qty: q, checked: false, aside: false };
      trip.items.push(item);
      return item;
    }),
    /** Retire une affaire ajoutée à la main. Celles de la base se mettent de côté. */
    removeTripItem: (tripId, itemId) => change(() => {
      const trip = findTrip(tripId);
      const item = find(trip.items, itemId, 'Affaire introuvable.');
      if (item.baseId) throw new Error('Cette affaire vient de ta liste : mets-la de côté.');
      trip.items = trip.items.filter((i) => i.id !== itemId);
    }),

    // Sauvegarde
    exportData() {
      sync();
      const { version, categories, items, trips } = state;
      return JSON.stringify({
        app: EXPORT_APP, exportedAt: new Date(now()).toISOString(), version, categories, items, trips,
      }, null, 2);
    },
    /** À appeler une fois le fichier créé : le rappel d'export repart de zéro. */
    markExported() {
      sync();
      state.unsavedSince = null;
      state.snoozedUntil = null;
      save();
    },
    /** Faut-il rappeler d'exporter ? */
    needsExport: () => state.unsavedSince !== null && now() - state.unsavedSince > REMINDER_AFTER
      && now() >= (state.snoozedUntil ?? 0),
    snoozeExport: () => change(() => { state.snoozedUntil = now() + SNOOZE; }),

    /**
     * Importe un fichier de sauvegarde. Les sorties absentes s'ajoutent, les autres restent telles quelles.
     * mode 'replace' : la liste de base devient celle du fichier ; 'add' : on ajoute ce qui manque.
     * Renvoie { itemsAdded, tripsAdded, tripsSkipped }.
     */
    importData(text, mode) {
      if (mode !== 'replace' && mode !== 'add') throw new Error('Choisis « Remplacer » ou « Ajouter ».');
      const data = parseBackup(text);
      return change(() => {
        let itemsAdded = 0;
        if (mode === 'replace') {
          state.categories = data.categories;
          state.items = data.items;
          itemsAdded = data.items.length;
        } else {
          const catMap = new Map();
          const categoryFor = (id) => {
            if (!catMap.has(id)) {
              const source = data.categories.find((c) => c.id === id);
              let local = state.categories.find((c) => c.id === id) ?? state.categories.find((c) => sameName(c.name, source.name));
              if (!local) { local = source; state.categories.push(local); }
              catMap.set(id, local.id);
            }
            return catMap.get(id);
          };
          for (const item of data.items) {
            if (state.items.some((i) => i.id === item.id || sameName(i.name, item.name))) continue;
            state.items.push({ ...item, categoryId: categoryFor(item.categoryId) });
            itemsAdded++;
          }
        }
        const fresh = data.trips.filter((t) => !state.trips.some((x) => x.id === t.id));
        state.trips.push(...fresh);
        return { itemsAdded, tripsAdded: fresh.length, tripsSkipped: data.trips.length - fresh.length };
      });
    },
  };
}

/** Stockage en mémoire, pour les tests ou si le navigateur refuse localStorage. */
export function memoryStorage(initial = {}) {
  const data = { ...initial };
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
    removeItem: (k) => { delete data[k]; },
    keys: () => Object.keys(data),
  };
}
