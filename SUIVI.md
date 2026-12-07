# SUIVI — mini-jeu de stand Cloud9 × JetBrains

Entrées les plus récentes en haut.

## Livraison Codex — E2 — 7 décembre 2026

Le solo attribue le bonus Nerve à chaque niveau franchi. Le résultat et le classement affichent le Nerve de toute la partie, y compris le niveau où le joueur a été pris. L’accueil alterne les commandes et le top 3. La touche F bascule le plein écran du jeu ou du classement. Le [README en anglais](README.md) décrit la préparation, le transfert et le lancement sur le PC hors ligne.

### Vérifié

1. **Calcul.** Vitest impose la durée de chaque phase et des pressions. Les cas à 0 %, 25 % et 100 %, le tressaillement, les phases exclues et la prise passent. Un parcours sur trois niveaux vérifie deux bonus arrondis séparément à 167 points, puis l’ajout des 19 mètres du dernier niveau. Le test vérifie aussi la pondération par la durée sûre totale. Les tests de duel passent. Les fichiers de réglages et de cycle de l’œil sont identiques à E1.
2. **Attente.** Dans Chrome, l’accueil montre les commandes pendant six secondes, puis le top 3 pendant six secondes. L’œil respire et entrouvre les paupières pour regarder autour de lui. Aucun nœud Web Audio créé pendant l’attente. Espace a lancé le solo depuis le top 3. Après retour à l’accueil, A + L a lancé le duel.
3. **Résultat et second écran.** Playwright a joué au clavier sur le build statique. La partie `FIR` a atteint le niveau 2 avec **86 % de Nerve et 1 491 points**. Après validation du tag, la page `board.html`, déjà ouverte, a affiché les mêmes valeurs. Les dix lignes tenaient dans la fenêtre de 1 366 × 768. Pour cette preuve, neuf scores témoins ont été insérés dans un profil temporaire, dont une entrée au format E1 qui affiche un tiret dans la colonne Nerve.
4. **Plein écran.** F a activé puis quitté le plein écran sur chacune des deux pages. Le test a contrôlé l’état natif du navigateur. Dans le champ du tag, la lettre F de `FIR` a été saisie normalement.
5. **Installation hors ligne.** `npm run build` a produit six fichiers de 28 712 octets au total. Un dossier temporaire contenant uniquement `dist/`, `scripts/stand.mjs` et `package.json` a démarré avec `npm run stand`, npm en mode hors ligne, sous Node.js 24.18.0. Chrome 159.0.8154.34 a chargé les deux pages sur la boucle locale, puis a exécuté le parcours en mode hors connexion. Aucune erreur JavaScript ni requête vers un hôte externe observée.

### Sortie complète de `npm test`

```text
> the-eye@0.1.0 test
> vitest run


 RUN  v5.1.2 C:/GIT/Cloud9


 Test Files  3 passed (3)
      Tests  26 passed (26)
   Start at  22:59:14
   Duration  206ms (transform 53%, import 30%, tests 8%, worker 8%)
```

### Captures du build

| Écran | Preuve |
|---|---|
| Attente | [Œil endormi et commandes](preuves/E2/01-attente-commandes.png) · [Œil entrouvert et top 3](preuves/E2/02-attente-top3.png) |
| Fin de partie | [Niveau 2, Nerve et score](preuves/E2/03-resultat-nerve.png) |
| Second écran | [Top 10 et colonne Nerve](preuves/E2/04-board-nerve.png) |

### Non vérifié

L’installation par clé USB sur le PC physique du stand et le plein écran sur deux moniteurs réels restent à essayer. Node.js 22.12.0 est le minimum indiqué d’après les dépendances du projet sur Windows x64. Le parcours a été exécuté sous 24.18.0. Codex n’a pas utilisé WebStorm pour E2.

Prochaine action attendue — audit du jalon E2 par le superviseur.

## Ouverture du superviseur — jalon E2 : score Nerve et vitrine de stand — 7 décembre 2026

Laïd a validé E1 en recette. Le jalon « œil définitif » attend la vidéo de son œil ; il devient E3. Le plan est décalé d'un cran.

### À livrer

1. **Score Nerve** : exactement selon l'entrée « Décision de Laïd — score Nerve » ci-dessous (mesure, score, affichage, tests).
2. **Écran d'attente (attract mode)**, pour attirer la file :
   - à l'accueil, l'œil dort, respire doucement et entrouvre parfois la paupière pour regarder autour de lui, sans peur ni son fort ;
   - le top 3 du jour s'affiche en alternance avec les commandes (« Hold SPACE: 1 player · Hold A + L: 2 players ») ;
   - tout se fait hors réseau ; le jeu démarre comme aujourd'hui.
3. **Plein écran** : touche F (plein écran du navigateur), rappelée dans le README.
4. **README** : prérequis du PC de stand (Node.js, version minimale), procédure d'installation hors ligne pas à pas, deux fenêtres (jeu et `board.html`) et raccourcis opérateur.

### Hors périmètre

Œil réaliste, nouveaux sons, manette, réseau, changement des réglages de difficulté.

### Preuves

`npm test` complet ; captures de l'écran d'attente (deux états), de la fin de partie avec Nerve, du top 10 avec Nerve ; sépare « vérifié (comment) » et « non vérifié ». Commit, puis arrêt.

## Décision de Laïd — score « Nerve » (option 3) — 7 décembre 2026

À intégrer au **prochain jalon de Codex**, pas avant la fin de la recette de E1 par Laïd.

- **But** : départager finement les joueurs sur ce qu'ils contrôlent, sans récompenser le hasard du rythme de l'œil.
- **Mesure « Nerve » par niveau** = temps passé à avancer pendant les fenêtres sûres ÷ durée totale des fenêtres sûres de ce niveau. Les fenêtres sûres sont l'œil **fermé** et le **tressaillement** (fausse ouverture). L'ouverture, l'œil ouvert et la fermeture n'entrent ni au numérateur ni au dénominateur.
- **Score solo** = somme, sur chaque niveau franchi, de **1 000 + round(500 × Nerve du niveau)**, plus la distance parcourue (0 à 100) dans le niveau où le joueur est pris.
- **Affichage** : écran de fin « Level N · Nerve X % · score » (Nerve moyen pondéré par la durée des fenêtres sûres). Colonne Nerve dans le top 10 de `board.html`.
- **Duel inchangé** : course, 2 manches gagnantes.
- **Tests attendus** : Nerve à 100 %, à 0 % et intermédiaire, avec horloge simulée ; fausse ouverture comptée comme fenêtre sûre ; score cumulé ; affichage.

## Audit du superviseur — E1 accepté — 7 décembre 2026

**E1 est accepté** (commit `f525486`).
- Le moteur est pur : aucune dépendance au navigateur dans `src/engine/`. Les réglages sont regroupés dans `settings.ts`, et l'interface `EyeRenderer` est en place pour l'œil définitif.
- 19 tests, un build de 26 Ko, des preuves de parcours solo, duel, peur, classement et second écran.

**Point accepté : `npm run stand`** (petit serveur Node local) garantit que le jeu et `board.html` partagent le même stockage. Il faudra Node.js sur le PC du stand. À rappeler dans le README et dans la fiche Devpost.

**Point à corriger par Laïd, pas par Codex : WebStorm n'a pas encore servi.** Avant E2, Laïd ouvre le projet dans WebStorm, lance `npm test` et `npm run dev` depuis l'IDE (fenêtre npm ou icônes de lancement de `package.json`), et joue en solo et en duel. C'est l'usage réel d'un outil JetBrains exigé par le règlement.

**Suite** : E2 (œil définitif) attend la vidéo de l'œil de Laïd. Le prochain jalon sera fixé après sa recette.

## Livraison Codex — E1 — 7 décembre 2026

THE EYE se lance avec `npm run dev`. Pour le stand, `npm run build` puis `npm run stand` servent le jeu et `board.html` sur le même ordinateur. Le [README en anglais](README.md) décrit les commandes, les touches et l’installation hors ligne. La licence MIT figure à la racine.

### Vérifié

1. **Moteur.** Les tests Vitest avancent le temps et imposent les tirages. Ils couvrent le cycle de l’œil, le tressaillement dès le niveau 3, la limite exacte de tolérance, le déplacement, le score cumulé, la répétition des touches et leur relâchement. En duel, ils couvrent la prise simultanée, le gel, la reprise après relâchement et les victoires en deux ou trois manches. Les réglages du prototype sont regroupés dans `src/engine/settings.ts`.
2. **Solo et duel.** Dans Chrome, sur le build statique, Playwright a joué au clavier en suivant le signal affiché. En solo, le joueur a franchi le premier niveau, a été pris au deuxième et a enregistré le tag `MIX`. Une perte de focus simulée a arrêté son déplacement, y compris à la réception d’une répétition de la touche. En duel, les deux pions sont restés immobiles pendant la peur, le joueur pris a dû relâcher A pour repartir, puis P1 a gagné 2–0. La revanche et le retour par Échap ont été exécutés.
3. **Classement et second écran.** Deux pages d’un même profil Chrome ont chargé les fichiers sur la boucle locale. Le navigateur a ensuite été mis hors connexion. La page du classement a reçu le score signé, puis le résultat du duel, sans rechargement. Vitest couvre aussi le tri des dix meilleurs scores, la date locale, l’effacement limité au jour courant et le repli en mémoire si le stockage est inaccessible ou saturé.
4. **Stand.** Le raccourci Ctrl+Maj+X a ouvert la confirmation. Annuler a conservé le score. Confirmer a vidé le classement et la dernière partie dans les deux pages. Pendant la saisie du tag, le test a constaté le retour à l’accueil 25,56 s après la dernière touche relâchée (seuil configuré à 25 s). La touche M a basculé l’état du son dans les deux sens. Chrome a signalé la création des oscillateurs, de la source de bruit, du filtre et des gains Web Audio.
5. **Projet.** `npm run dev` a servi le jeu et le duel a démarré par le bouton. `npm run build` a passé le contrôle TypeScript et produit **6 fichiers, 25 974 octets** au total dans `dist/`, avant compression. Le serveur de stand utilise uniquement Node.js et écoute sur `127.0.0.1`.

### Sortie complète de `npm test`

```text
> the-eye@0.1.0 test
> vitest run


 RUN  v5.1.2 C:/GIT/Cloud9


 Test Files  2 passed (2)
      Tests  19 passed (19)
   Start at  22:29:27
   Duration  168ms (import 39%, transform 30%, tests 17%, worker 14%)
```

### Captures du build

Parcours exécuté dans Chrome 159.0.8154.34 à 1 366 × 768. Aucune erreur JavaScript ni requête vers un hôte externe observée.

| Écran | Preuve |
|---|---|
| Accueil et parties | [Titre](preuves/E1/01-titre.png) · [Solo](preuves/E1/02-solo.png) · [Duel](preuves/E1/03-duel.png) |
| Prise | [IT SAW YOU](preuves/E1/04-peur.png) |
| Résultats | [Solo avec tag](preuves/E1/05-resultats.png) · [Duel terminé](preuves/E1/07-resultat-duel.png) |
| Second écran | [Classement du jour et dernière partie](preuves/E1/06-board.png) |

### Non vérifié

L’essai matériel reste à faire sur le PC du stand, avec deux personnes au clavier, le second moniteur et les haut-parleurs. Le volume et l’effet de surprise restent à apprécier sur place. WebStorm n’a pas été utilisé pour cette livraison.

Prochaine action attendue — audit du jalon E1 par le superviseur.

## Ouverture du superviseur — jalon E1 : la boucle de jeu complète — 7 décembre 2026

Lis `AGENTS.md`, puis `BRIEF.md` en entier (sections 0, 2, 5 et 6). Référence de sensation : `prototypes/eye-prototype.html`. Reprends son comportement, pas son code d'un seul bloc.

### À livrer

1. **Projet** : Vite + TypeScript + Vitest, `npm run dev`, `npm test`, `npm run build` (sortie statique jouable hors ligne). Dépôt git initialisé, `.gitignore`, `README.md` en anglais (lancer, jouer, touches, mode stand), fichier `LICENSE` MIT.
2. **Moteur** (`src/engine/`), pur et testé :
   - cycle de l'œil : fermé, ouverture, ouvert, fermeture, et fausse ouverture (tressaillement) ;
   - paramètres par niveau repris du prototype (`levelParams`) et regroupés dans un seul fichier de réglages ;
   - déplacement tant que la touche est tenue ; prise si la touche est tenue après la tolérance qui suit l'ouverture complète ;
   - solo : niveaux successifs jusqu'à la prise, score = niveaux × 1000 + mètres ;
   - duel (A et L) : course, joueur pris renvoyé au départ, devant relâcher avant de repartir ; 2 manches gagnantes ; la partie se fige pendant la peur.
3. **Rendu** (`src/render/`) : écran titre, partie, résultats, en reprenant l'aspect du prototype. L'œil SVG du prototype derrière l'interface `EyeRenderer`. Le jumpscare du prototype, **sans flash stroboscopique**.
4. **Audio** (`src/audio/`) : les sons du prototype ; touche M pour couper le son.
5. **Stand** (`src/booth/`) :
   - classement du jour (3 lettres), stockage local, aucun réseau ;
   - `board.html` pour le second écran : top 10 du jour, dernière partie, mise à jour en direct ;
   - retour automatique à l'accueil après 25 s sans action ; Échap revient à l'accueil ;
   - raccourci opérateur pour vider le classement du jour (Ctrl+Maj+X), avec confirmation à l'écran.

### Tests exigés

- Cycle de l'œil et fausses ouvertures, avec horloge et hasard simulés.
- Prise : avant la tolérance, pas de prise ; après, prise. Répétition automatique des touches ignorée. Perte de focus = touches relâchées.
- Duel : retour au départ, obligation de relâcher, victoire en 2 manches, gel pendant la peur.
- Classement : tri, 10 premiers, changement de jour, stockage indisponible sans plantage.

### Hors périmètre

Œil réaliste, nouveaux visuels, musique, manette, réseau, mode spectateur. Idées → section « Propositions ».

### Preuves

Sortie complète de `npm test`, captures (titre, partie solo, duel, peur, résultats, `board.html`), poids du build. Sépare « vérifié (comment) » et « non vérifié ». Commit, puis arrêt.

### Note JetBrains

Le règlement exige qu'un outil JetBrains serve réellement au développement. Laïd ouvrira le projet dans WebStorm pour lancer, tester et relire. Ne prétends pas l'avoir utilisé toi-même si ce n'est pas le cas.

## Décision de Laïd — concept THE EYE — 7 décembre 2026

Laïd a essayé les deux prototypes et retient **THE EYE**. Il demande qu'être pris fasse vraiment peur : un jumpscare est ajouté au prototype (voir `BRIEF.md`, section 0). Prochaines étapes : maquettes visuelles (Claude), puis brief du jalon 1 pour Codex.

## Ouverture du superviseur — phase A — 7 décembre 2026

- Dossier créé par Laïd : `C:\GIT\Cloud9`. Consignes dans `AGENTS.md`, cadre dans `BRIEF.md`.
- Deux prototypes de sensation, faits par Claude, sont dans `prototypes/` : CLUTCH et THE EYE.
- Prochaine étape : Laïd essaie les deux (seul et à deux) et choisit. Ensuite, Claude rédige le brief du premier jalon pour Codex.
- Laïd doit installer WebStorm (essai gratuit offert aux participants via la page Devpost) et s'inscrire au hackathon.
