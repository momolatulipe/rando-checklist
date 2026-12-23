# Backlog

Ideas and tasks not yet planned. Remove an item when it is done or dropped.

- Essai sur le téléphone du propriétaire : installation avec Brave, puis mode avion.
- Pousser les derniers commits de documentation (README avec l'adresse, mémoire, plan) à la prochaine publication.
- Idée hors de ce projet : compteur-tarot garde l'ancien cache « réseau d'abord », qui peut mélanger deux versions si le réseau coupe pendant une mise à jour. Y reprendre sw.js et le contrôle de VERSION d'ici.
- Où vivent les données (sujet ouvert par le propriétaire le 2026-12-23, v1 = téléphone + fichier) : il envisage un Google Sheet derrière l'app, pour un usage personnel. Piste à étudier au kickoff : le téléphone reste la référence hors ligne, un petit script Google (Apps Script) attaché à la feuille reçoit une copie quand il y a du réseau. Besoin précisé par le propriétaire : retrouver ajouts et modifications sur téléphone, PC et tablette, donc une synchronisation dans les deux sens entre appareils (sorties comprises), pas une simple sauvegarde. À prévoir : date de modification par affaire et par sortie, trace des suppressions, règle en cas de modification des deux côtés. Aujourd'hui, l'import ne met pas à jour une sortie déjà présente. Le propriétaire garde la v1 pour le moment. L'adresse et la clé du script se saisissent dans l'app, jamais dans le dépôt public.
