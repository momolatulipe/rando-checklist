# Lessons

Traps met in this project: `YYYY-MM-DD: what went wrong. What to do instead.` Delete what is no longer true.

2026-12-23: Après toute modification de css/, js/, icons/, index.html ou du manifeste, lancer `node scripts/check.mjs --fix` (empreinte dans sw.js), sinon verify échoue et les téléphones ne verraient pas la mise à jour.
2026-12-23: En local, l'app est servie par son cache : après une modification, il faut fermer puis rouvrir l'onglet deux fois, ou désinscrire le service worker, pour voir le nouveau code.
2026-12-23: Le navigateur ne vérifie pas tout de suite s'il existe un nouveau sw.js. L'app appelle `registration.update()` au démarrage, mais Chrome attend encore 2 à 3 secondes après son lancement : un essai de mise à jour doit laisser l'app ouverte au moins 5 secondes.
2026-12-23: Juste après le transfert d'un dépôt GitHub, le changement de visibilité échoue (« previous repository operation is still in progress »). Réessayer quelques secondes plus tard, avant d'activer Pages.
