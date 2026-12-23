# Checklist Rando

Une web app pour préparer ses affaires de rando ou de voyage à vélo. Elle s'installe sur un téléphone Android comme une vraie application et fonctionne sans réseau.

**Ouvrir l'app : https://momolatulipe.github.io/rando-checklist/**

## Ce qu'elle fait

- **Une liste par sortie** : crée une sortie (nom, date, rando ou vélo) et coche tes affaires au fur et à mesure. L'avancement s'affiche au total et par catégorie.
- **Pas cette fois** : mets de côté ce que tu ne prends pas, par exemple la tente pour une nuit en gîte. Ces affaires ne comptent plus dans l'avancement et peuvent être remises à tout moment.
- **Repartir d'une ancienne sortie** : mêmes affaires, mêmes quantités, mêmes mises de côté, tout décoché. L'app propose d'ajouter ce qui est entré dans ta liste depuis.
- **Quantités** : « Chaussettes × 3 », dans ta liste ou pour une seule sortie.
- **Ma liste** : le modèle de tes nouvelles sorties. Ajoute, renomme, classe ou supprime tes affaires et tes catégories. Les sorties déjà créées ne changent pas.
- **Sauvegarde** : exporte tes données dans un fichier et réimporte-les sur un autre téléphone. L'app te le rappelle quand des changements ne sont pas sauvegardés depuis plus de 30 jours.
- **Thème clair ou sombre**, selon le réglage du téléphone.

Tes listes restent sur ton téléphone : rien n'est envoyé sur internet, et il n'y a ni compte ni publicité.

## Installer l'app sur Android

1. Ouvre **https://momolatulipe.github.io/rando-checklist/** dans **Brave** ou **Chrome**.
2. Touche le menu **⋮**.
3. Choisis **« Installer l'application »** (ou **« Ajouter à l'écran d'accueil »**), puis confirme.
4. L'icône **Checklist** apparaît sur l'écran d'accueil.

Ouvre-la une première fois avec du réseau : elle se garde alors en mémoire et marche ensuite en mode avion. Une nouvelle version se télécharge toute seule quand tu ouvres l'app quelques secondes avec du réseau, et apparaît la fois suivante, après l'avoir fermée.

## Ne pas perdre ses listes

Les listes sont enregistrées dans le navigateur du téléphone. Effacer ses données, désinstaller l'app ou changer de téléphone peut les faire disparaître.

- **Sauvegarder** : onglet **Sauvegarde**, puis **Exporter mes données**. Garde le fichier en lieu sûr (Drive, mail…).
- **Récupérer sur un nouveau téléphone** : **Sauvegarde**, **Choisir un fichier de sauvegarde**, puis **Remplacer ma liste**.
- **Compléter une liste existante** : même chemin, puis **Ajouter ce qui manque**.

Dans les deux cas, les sorties du fichier s'ajoutent à celles du téléphone, sans rien effacer.

## Pour les développeurs

HTML, CSS et JavaScript simples, sans framework, sans dépendance et sans étape de construction. Les fichiers à la racine sont servis tels quels par GitHub Pages.

```
index.html, css/, js/        l'application
js/defaults.js               la liste installée au premier lancement
js/store.js                  les données, l'export et l'import
js/views/                    les écrans
sw.js, manifest.webmanifest  l'installation et le mode hors ligne
tests/                       les tests (lanceur intégré de Node)
scripts/                     vérifications, serveur local, génération des icônes
```

Il faut Node.js 22 ou plus.

```
npm test                     # tests
node scripts/check.mjs       # cohérence des fichiers et de la liste du cache hors ligne
node scripts/serve.mjs       # serveur local : http://127.0.0.1:8090
node scripts/make-icons.mjs  # régénère les icônes
```

Après toute modification de l'app, lance `node scripts/check.mjs --fix` : il met à jour `VERSION` dans `sw.js`, sans quoi la mise à jour n'arriverait pas sur les téléphones.

Tout nouveau fichier dans `css/`, `js/` ou `icons/` doit être ajouté à la liste `ASSETS` de `sw.js`, sinon `scripts/check.mjs` échoue.
