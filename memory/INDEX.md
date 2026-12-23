# Memory index

Short index of this project's memory. Loaded at every session start. Keep it brief.

- decisions.md: why things are the way they are (dated)
- lessons.md: traps and what to do instead
- backlog.md: ideas and tasks not yet planned

## Current state
- 2026-12-23 : app en ligne sur https://momolatulipe.github.io/rando-checklist/ (GitHub Pages, dépôt public momolatulipe/rando-checklist, branche main). Pas encore essayée sur le téléphone du propriétaire.
- PWA statique sans dépendance : sorties à cocher (rando ou vélo), « Pas cette fois », copie d'une ancienne sortie, quantités, « Ma liste », sauvegarde par fichier avec rappel, hors ligne.
- Plan docs/plans/2026-12-23-checklist-rando-velo.md terminé.
- Publier une mise à jour : `node scripts/check.mjs --fix`, vérifier, commit, puis `git push origin master:main` (toujours demander).
- Tester : `npm test`, `node scripts/check.mjs` ; serveur local : `node scripts/serve.mjs` (port 8090).
