# Consignes permanentes — dossier Cloud9

Ce dossier sert à un seul objectif : gagner la catégorie 3, « Event Mini Game », du hackathon Cloud9 × JetBrains « Sky's The Limit » 2026. Date limite : **12 janvier 2027, 11 h PT** (20 h à Paris).

## Qui fait quoi

- **Laïd** décide et teste. Il est le seul à pouvoir valider un changement de concept.
- **Claude** supervise : il rédige les briefs, audite chaque jalon et tranche les questions de conception et de périmètre.
- **Codex** exécute le brief en cours, jalon par jalon, et rend compte en haut de `SUIVI.md`.

## Le projet

Tout est décrit dans `BRIEF.md` : lis-le en entier avant d'écrire une ligne. `prototypes/` contient les maquettes de Claude, qui servent de référence de sensation et non de code à reprendre tel quel.

## Règles de travail

1. **Un jalon à la fois.** À la fin d'un jalon : mets `SUIVI.md` à jour, fais un commit, arrête-toi. Tu ne commences pas le jalon suivant avant le retour du superviseur.
2. **Rien hors périmètre.** Aucune fonctionnalité, règle, illustration ou dépendance qui ne figure pas dans le jalon en cours. Une idée ? Écris-la dans `SUIVI.md`, section « Propositions ».
3. **Les réglages du jeu** (rythmes, durées, tolérances) ne changent que sur arbitrage écrit du superviseur.
4. **Ne déclare jamais « fonctionnel » ce que tu n'as pas exécuté.** Dans `SUIVI.md`, sépare « vérifié (comment) » et « non vérifié ».
5. **Dans le doute sur la conception, demande** dans `SUIVI.md` et arrête-toi.
6. **Code public sous licence open source** : n'y mets aucun secret, aucun code ni image venant d'un autre projet de Laïd ou d'un tiers sans licence compatible.
7. **Propriété intellectuelle** : aucun nom, personnage, visuel ou son de Riot (VALORANT, League of Legends), de Squid Game ou de tout autre jeu. Tout est original.

## Définition de « terminé » pour un jalon

- `npm test` passe, sortie collée dans `SUIVI.md`.
- Le jeu fonctionne hors ligne, dans un navigateur, au clavier, sur l'ordinateur du stand.
- Aucun bouton mort, aucune interface sans comportement branché.
- Captures de preuve de la version actuelle.
- Tout est commité.

## Langue

Échanges, commentaires de code et `SUIVI.md` en français. **Interface du jeu en anglais.**
