# Checklist rando et vélo

Fichier final : `docs/plans/2026-12-23-checklist-rando-velo.md`

## Goal
Une web app installable sur le téléphone Android du propriétaire, utilisable sans réseau, pour préparer ses affaires de rando ou de voyage à vélo. Elle remplace sa checklist Google Sheets : une liste de base, et une liste à cocher pour chaque sortie.

## Done when
- Sur le téléphone, l'app s'ouvre à sa propre adresse (`https://<organisation>.github.io/rando-checklist/`), s'ajoute à l'écran d'accueil et fonctionne en mode avion.
- Au premier lancement, la liste de base contient les 47 affaires de la feuille et 12 affaires de vélo.
- On crée une sortie (nom, date facultative, rando ou vélo) : elle ne contient que les affaires de ce type, toutes décochées.
- On peut aussi créer une sortie à partir d'une ancienne : mêmes affaires, quantités et mises de côté, cases décochées. Si la base contient des affaires absentes de l'ancienne sortie, l'app les liste et propose de les ajouter.
- Toucher une affaire la coche ; l'avancement s'affiche pour la sortie et par catégorie. Tout est conservé si on ferme l'app.
- Une affaire mise de côté passe dans « Pas cette fois », replié en bas ; elle ne compte plus dans l'avancement et un toucher la remet.
- On ajoute une affaire à une sortie, avec la case « Garder aussi pour les prochaines sorties » (décochée au départ).
- Une affaire peut avoir une quantité (« Chaussettes × 3 »), modifiable dans la base et dans chaque sortie.
- Dans la liste de base, on ajoute, renomme, change de catégorie ou de type (rando, vélo, les deux) et supprime une affaire ; on ajoute et renomme une catégorie, et on supprime une catégorie vide.
- Modifier la base ne change jamais une sortie déjà créée.
- Exporter crée un fichier de sauvegarde. À l'import, on choisit pour la liste de base « Remplacer ma liste » ou « Ajouter ce qui manque » ; les sorties du fichier s'ajoutent, sans effacer celles du téléphone.
- L'accueil rappelle d'exporter quand des changements ne sont pas sauvegardés depuis plus de 30 jours ; « Plus tard » masque le rappel une semaine.
- La checklist et compteur-tarot sont indépendantes : données et mode hors ligne séparés.

## Steps
- [x] 1. Socle et vérification : `package.json` sans dépendance, `scripts/check.mjs` et `scripts/serve.mjs` repris de `../compteur-tarot`, `index.html` minimal, premier test, `.claude/verify.sh` qui lance les commandes de Verify.
- [x] 2. Liste de départ `js/defaults.js` (voir plus bas) + tests : 59 affaires, identifiants fixes et uniques, 47 en rando et 57 en vélo.
- [x] 3. Données `js/store.js` + tests, sur le modèle de `../compteur-tarot/js/store.js` (format versionné, relecture avant chaque modification, données illisibles mises de côté) : base, catégories, sorties, copie d'une sortie avec repérage des nouveautés, cocher, mettre de côté, quantités, avancement.
- [ ] 4. Export et import dans `js/store.js` + tests : contrôle strict du fichier avant toute modification, « Remplacer » et « Ajouter », fichier invalide qui ne change rien, calcul du rappel d'export.
- [ ] 5. (UI) Accueil : sorties avec date, type et avancement ; nouvelle sortie depuis la base ou depuis une ancienne, avec les nouveautés proposées ; suppression avec confirmation. `js/ui.js` et la base de `css/app.css` repris de compteur-tarot.
- [ ] 6. (UI) Écran d'une sortie : cocher, avancement par catégorie, « Pas cette fois », quantité, ajout d'une affaire, renommer la sortie, message quand tout est prêt.
- [ ] 7. (UI) Page « Ma liste » : gérer la base et les catégories.
- [ ] 8. (UI) Page « Sauvegarde » : exporter, importer avec le choix « Remplacer » ou « Ajouter », résultat clair ; rappel d'export sur l'accueil.
- [ ] 9. (UI) App installable et hors ligne : manifeste avec un identifiant propre (`/rando-checklist/`), icônes, `sw.js` limité à ses propres copies, demande de stockage durable au navigateur ; contrôle du mode hors ligne dans un vrai Chromium et contrôle visuel en clair et en sombre.
- [ ] 10. README : description, installation sur Android, sauvegarde.
- [ ] 11. Publication (système en ligne : GitHub). Le propriétaire crée une organisation GitHub gratuite réservée à cette app et donne son nom. Demander l'accord, puis : transférer le dépôt `MauPfau/rando-checklist` (aujourd'hui privé et vide) dans l'organisation et mettre à jour l'adresse locale du dépôt ; le rendre public ; pousser `master` vers `main` ; activer GitHub Pages (`main`, racine) ; vérifier que l'adresse répond. Aucune autre action en ligne. Le propriétaire installe ensuite l'app avec Brave et l'essaie en mode avion.

## Liste de départ
Les catégories et les noms viennent de la feuille, avec les accents corrigés. Tout est commun, sauf mention contraire.
- **Main stuff** : Tente, Footprint, Sac (rando), Bâtons + Embouts (rando), Chaussures, Trousse secours + Médicaments, Sac couchage, Matelas, Oreiller, Drap de soie, Kway, Papier toilettes, Papiers, Sous (une seule affaire : « Papiers, Sous »)
- **Vêtements** : Lunettes soleil, Pantalon, Polaire, Chaussettes, T-shirts, Sous-vêtements, Leggings, Chapeau, Tongs, (Cache cou)
- **Matos repas** : Réchaud + Briquet + Stand, Popote, Tasse, Gaz, Spork, Sacs poubelles, Couteau
- **Hygiène** : Trousse toilette, Dentifrice, Brosse à dent, Lingettes, Serviette, Savon, Crème solaire, Boules Quies
- **Électronique** : Batterie externe, Frontale, Chargeurs USB C + Montre
- **Hydratation** : Poche à eau, Gourde filtrante, Pastilles, Flasques
- **Nourriture** : Lyophilisé, Snacks
- **Vélo** (vélo, ajoutée) : Casque, Sacoches, Pompe, Chambres à air, Rustines, Démonte-pneus, Multi-outil, Antivol, Éclairage, Gants, Cuissard, Huile de chaîne

## Decisions
- (owner) Une liste par sortie, créée depuis une liste de base.
- (owner) Deux types, rando et vélo ; pas de filtre par nuitée ni par saison.
- (owner) Affaires de vélo proposées par Claude, à ajuster ensuite dans l'app.
- (owner) Affaire non prise : mise de côté dans « Pas cette fois ».
- (owner) Compléments : repartir d'une ancienne sortie, quantités. Écartés : masquer ce qui est coché, poids du sac.
- (owner) Données sur le téléphone, sans compte ni synchronisation, avec sauvegarde par fichier.
- (owner) Publication sur GitHub Pages, dépôt public, noms neutres dans la liste livrée ; accord redemandé juste avant.
- (owner) Plan changé après un second avis : adresse séparée de compteur-tarot, par une organisation GitHub, car à la même adresse effacer les données d'une app efface celles de l'autre. compteur-tarot n'est donc plus modifié.
- (owner) Ajouts après le second avis : nouveautés proposées en repartant d'une ancienne sortie, choix « Remplacer » ou « Ajouter » à l'import, rappel d'export.
- (Claude) Ajout pendant une sortie : dans la sortie seulement, sauf si la case est cochée. Le propriétaire a laissé ce choix à la meilleure solution technique.
- (Claude) Une sortie est une copie complète de ses affaires : la base peut changer sans modifier le passé.
- (Claude) Repartir d'une ancienne sortie garde son type.
- (Claude) Import : une sortie déjà présente est gardée telle quelle. « Remplacer » ne touche que la liste de base, après confirmation.
- (Claude) Rappel d'export après 30 jours, reporté d'une semaine par « Plus tard ».
- (Claude) La liste de départ n'est installée qu'au premier lancement : une mise à jour ne remet jamais une affaire supprimée.
- (Claude) Quantité facultative, de 1 à 99 ; aucune n'est remplie au départ. Pas de réorganisation manuelle : un ajout va en fin de catégorie.
- (Claude) HTML, CSS et JavaScript simples, sans dépendance ni construction, comme compteur-tarot. Code copié et adapté, pas partagé : les deux apps restent indépendantes.
- (Claude) Nom « Checklist Rando », icône de sac à dos, couleur différente du vert de Tarot pour ne pas confondre les deux apps.
- (Claude) Google Sheets n'est ni modifié ni lu par l'app ; la feuille reste en place comme archive.

## Verify
npm test
node scripts/check.mjs

## Risk
risk: high
La dernière étape rend un dépôt public et met un site en ligne.

## Always asks
- Transférer le dépôt GitHub `rando-checklist` dans l'organisation et le rendre public (son historique contient les plans, la mémoire du projet et l'adresse e-mail des commits, comme compteur-tarot).
- Pousser sur `main` (cela met à jour le site publié).
