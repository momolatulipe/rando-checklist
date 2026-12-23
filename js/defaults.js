// Liste de base installée au premier lancement. Ensuite, elle appartient à l'utilisateur :
// une mise à jour de l'app ne la remet jamais. Les identifiants sont fixes : ne pas les changer.
const CATALOG = [
  ['main-stuff', 'Main stuff', 'both', [
    ['tente', 'Tente'],
    ['footprint', 'Footprint'],
    ['sac', 'Sac', 'rando'],
    ['batons', 'Bâtons + Embouts', 'rando'],
    ['chaussures', 'Chaussures'],
    ['trousse-secours', 'Trousse secours + Médicaments'],
    ['sac-couchage', 'Sac couchage'],
    ['matelas', 'Matelas'],
    ['oreiller', 'Oreiller'],
    ['drap-soie', 'Drap de soie'],
    ['kway', 'Kway'],
    ['papier-toilettes', 'Papier toilettes'],
    ['papiers-sous', 'Papiers, Sous'],
  ]],
  ['vetements', 'Vêtements', 'both', [
    ['lunettes-soleil', 'Lunettes soleil'],
    ['pantalon', 'Pantalon'],
    ['polaire', 'Polaire'],
    ['chaussettes', 'Chaussettes'],
    ['t-shirts', 'T-shirts'],
    ['sous-vetements', 'Sous-vêtements'],
    ['leggings', 'Leggings'],
    ['chapeau', 'Chapeau'],
    ['tongs', 'Tongs'],
    ['cache-cou', '(Cache cou)'],
  ]],
  ['matos-repas', 'Matos repas', 'both', [
    ['rechaud', 'Réchaud + Briquet + Stand'],
    ['popote', 'Popote'],
    ['tasse', 'Tasse'],
    ['gaz', 'Gaz'],
    ['spork', 'Spork'],
    ['sacs-poubelles', 'Sacs poubelles'],
    ['couteau', 'Couteau'],
  ]],
  ['hygiene', 'Hygiène', 'both', [
    ['trousse-toilette', 'Trousse toilette'],
    ['dentifrice', 'Dentifrice'],
    ['brosse-dent', 'Brosse à dent'],
    ['lingettes', 'Lingettes'],
    ['serviette', 'Serviette'],
    ['savon', 'Savon'],
    ['creme-solaire', 'Crème solaire'],
    ['boules-quies', 'Boules Quies'],
  ]],
  ['electronique', 'Électronique', 'both', [
    ['batterie', 'Batterie externe'],
    ['frontale', 'Frontale'],
    ['chargeurs', 'Chargeurs USB C + Montre'],
  ]],
  ['hydratation', 'Hydratation', 'both', [
    ['poche-eau', 'Poche à eau'],
    ['gourde-filtrante', 'Gourde filtrante'],
    ['pastilles', 'Pastilles'],
    ['flasques', 'Flasques'],
  ]],
  ['nourriture', 'Nourriture', 'both', [
    ['lyophilise', 'Lyophilisé'],
    ['snacks', 'Snacks'],
  ]],
  ['velo', 'Vélo', 'velo', [
    ['casque', 'Casque'],
    ['sacoches', 'Sacoches'],
    ['pompe', 'Pompe'],
    ['chambres-air', 'Chambres à air'],
    ['rustines', 'Rustines'],
    ['demonte-pneus', 'Démonte-pneus'],
    ['multi-outil', 'Multi-outil'],
    ['antivol', 'Antivol'],
    ['eclairage', 'Éclairage'],
    ['gants', 'Gants'],
    ['cuissard', 'Cuissard'],
    ['huile-chaine', 'Huile de chaîne'],
  ]],
];

/** Nouvelle copie de la liste de départ : { categories, items }. */
export function defaultBase() {
  return {
    categories: CATALOG.map(([id, name]) => ({ id: `cat-${id}`, name })),
    items: CATALOG.flatMap(([catId, , catKind, items]) => items.map(([id, name, kind = catKind]) => (
      { id: `base-${id}`, name, categoryId: `cat-${catId}`, kind, qty: null }))),
  };
}
