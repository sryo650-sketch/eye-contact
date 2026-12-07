# SUIVI — mini-jeu de stand Cloud9 × JetBrains

Entrées les plus récentes en haut.

## Livraison Codex — E3.1 — 7 décembre 2026

Les vaisseaux du dos annoncent le retournement par des battements de plus en plus rapprochés. Le globe frissonne, puis pivote suivant l’un des quatre axes obliques. La [planche de continuité](preuves/E3.1/continuite.png) réunit les 14 vues demandées, de 0° à 180° par pas de 30°, en rendu normal et en peur.

### Vérifié

1. **Indice.** L’assombrissement et le léger épaississement suivent les ramifications. Le frisson est plafonné à 1,8°. Les tests vérifient l’accélération des battements, la borne angulaire et la pupille de face. Le moteur conserve l’avance, l’atténuation par niveau et les 30 % de feintes annoncées à partir du niveau 5. L’indice a également été déclenché dans Chrome avec WebGL désactivé.
2. **Rotations.** Le moteur choisit un côté parmi les trois autres après chaque pivot, vrai ou feint. Les tests couvrent les quatre directions, la reprise après une prise en duel et le passage au niveau suivant. Les quatre captures successives viennent d’une même partie jouée au clavier sur le build, avec une horloge et des tirages contrôlés pour reproduire la séquence gauche, droite, haut, bas. Cet ordre est propre à la preuve.
3. **Taille.** À 1 920 × 1 080, le diamètre visible, mesuré au seuil de 50 % d’opacité au centre du globe, atteint 609,2 px en solo et 608,9 px en duel, soit **56,4 % de la hauteur**. Les deux couloirs, le signal et les indications restent visibles. Le contrôle de disposition passe aussi en duel à 1 366 × 768 et à 1 280 × 720. Pendant la peur, le diamètre atteint 1 488 px pour une fenêtre de 1 080 px de haut.
4. **Continuité.** Pour chaque ligne de la planche, le test a conservé le matériau du build et imposé les sept angles à éclairage fixe. La ligne « Peur » utilise la pupille dilatée et les vaisseaux de la prise. Les deux positions extrêmes utilisent désormais une orientation commune aux quatre axes. Aucune couture visible sur la planche. Sur 130 321 pixels comparés sur GPU, les quatre raccords présentent au plus 28 pixels différents de face et 10 de dos. Les témoins redessinés sans changement d’angle en présentent respectivement 32 et 13.
5. **Build et cadence.** TypeScript et Vite ont compilé le projet. En 1 920 × 1 080, sur le circuit intégré AMD Radeon Graphics, Chrome a soumis **144 images/s en jeu**, 142,99 à l’accueil et 139,20 à 144,02 pendant la peur. Comptage des appels WebGL sur horloge réelle dans un onglet actif de Chrome 159 sans fenêtre visible, durant 10 s à l’accueil, 10 s en jeu et trois séquences de 1,25 s pendant la peur. [Mesures brutes](preuves/E3.1/mesure.json)

### Sortie complète de `npm test`

```text
> the-eye@0.1.0 test
> vitest run


 RUN  v5.1.2 C:/GIT/Cloud9


 Test Files  6 passed (6)
      Tests  41 passed (41)
   Start at  23:33:36
   Duration  234ms (import 39%, transform 32%, worker 15%, tests 15%)
```

### Captures du build

| Vérification | Preuve |
|---|---|
| Continuité avant / arrière | [Sept angles en vue normale et en peur](preuves/E3.1/continuite.png) |
| Indice pendant les 650 ms du niveau 1 | [Début](preuves/E3.1/indice-debut.png) · [Milieu](preuves/E3.1/indice-milieu.png) · [Fin](preuves/E3.1/indice-fin.png) |
| Sens des rotations | [Quatre retournements consécutifs](preuves/E3.1/quatre-pivots.png) |
| Taille en jeu | [Solo](preuves/E3.1/01-taille-solo.png) · [Duel](preuves/E3.1/02-taille-duel.png) |

### Non vérifié

La lisibilité des battements et du frisson à distance de file, ainsi que la cadence physiquement affichée sur le moniteur du stand, restent à valider sur place.

Prochaine action attendue — recette du jalon E3.1 sur le stand.

## Audit du superviseur — E3 accepté avec réserves ; jalon E3.1 — 7 décembre 2026

**E3 est accepté sur le fond** (commit `0ffd1d0`) : globe WebGL en jeu, à l'accueil et pendant la peur ; repli SVG prouvé ; 37 tests ; plus de 140 images/s en 1080p sur un circuit graphique intégré.

**Réserves, dont deux constatées par Laïd en recette :**
1. **L'indice ressemble à une tache.** L'ombre de la pupille qui s'élargit sous l'arrière du globe se lit comme une salissure, pas comme un signe vivant.
2. **Le globe se retourne toujours du même côté.** C'est prévisible, et ça casse la surprise.
3. **La planche de continuité avant / arrière n'a pas été livrée** (7 captures de 0° à 180°). Elle était exigée.
4. **Le globe est trop petit** : environ 324 pixels de haut sur un écran 1080p. Sur un stand, il doit dominer l'écran.

### E3.1 — corrections, sans autre changement

1. **Nouvel indice, lisible de dos et organique**, qui remplace l'ombre de pupille : pendant `cueLead`, les **vaisseaux se gorgent de sang et palpitent** (assombrissement et léger épaississement, battements qui accélèrent), accompagnés d'un **frisson** du globe (micro-oscillation, de 1 à 2° au maximum). Même avance, même amplitude décroissante, même règle des 30 % de feintes à partir du niveau 5. Le moteur ne change pas : seul le rendu de `cue` change. Quand le globe fait face, la pupille garde son comportement actuel.
2. **Sens de rotation aléatoire** à chaque retournement : par la gauche, par la droite, par le haut ou par le bas, avec des axes légèrement obliques. Il ne doit jamais y avoir deux fois de suite le même sens. Les feintes aussi. Le sens est tiré par le moteur (hasard injecté et testé), le rendu l'applique.
3. **Taille** : en jeu, le globe occupe au moins 55 % de la hauteur de l'écran, en solo comme en duel, sans masquer les couloirs ni les textes. Pendant la peur, il dépasse l'écran.
4. **Planche de continuité** : 7 captures de 0° à 180°, en vue normale et en peur, assemblées en une image dans `preuves/E3.1/`. Corrige toute couture ou tout changement brusque constaté.

### Preuves

`npm test` ; planche de continuité ; captures de l'indice (début, milieu, fin) ; 4 retournements successifs montrant des sens différents ; capture de la taille en solo et en duel ; nouvelle mesure de cadence. Commit, puis arrêt.

## Livraison Codex — E3 — 7 décembre 2026

Le globe WebGL remplace l’œil du jeu, de l’accueil et de la peur. Pour que le joueur puisse lire la dilatation quand l’iris est de l’autre côté, son ombre s’élargit sous la surface veinée. Le texte de l’accueil et le README décrivent le retournement. Les deux maquettes sont conservées dans [prototypes/](prototypes/). `eyeball-prototype.html` a servi de référence.

### Vérifié

1. **Cycle et indice.** Les tests à horloge simulée vérifient le délai, l’intensité, leurs bornes et le seuil de 30 % sur 100 tirages répartis régulièrement aux niveaux 5 et 9. Aux niveaux 3 et 4, les feintes n’annoncent pas leur propre départ. Si un vrai pivot suit une feinte après seulement 400 ms de repos, son indice peut commencer pendant le retour du globe pour respecter toute l’avance prescrite. La tolérance de prise, les fenêtres de Nerve et les manches de duel passent leurs tests.
2. **Jeu et attente.** Playwright a joué au clavier sur le build statique dans Chrome, avec les accès externes bloqués. En solo, le parcours a franchi deux niveaux et atteint la demi-rotation du niveau 3. Le tirage a été fixé pour reproduire la feinte. En duel, les angles transmis à WebGL ont confirmé que le regard suivait successivement A puis L pendant que le globe faisait face. L’accueil anime le même globe sur une horloge indépendante.
3. **Aspect et peur.** Les captures montrent l’arrière veiné, l’iris de face et le grossissement avec « IT SAW YOU ». La texture des vaisseaux est générée localement. L’éclairage reste fixe pendant le pivot et le reflet principal est diffus. Les tests de pose vérifient la contraction du regard, la respiration, la tête d’épingle puis la dilatation, et la progression des vaisseaux pendant la peur.
4. **Repli.** La perte du contexte WebGL a été provoquée après le duel. L’accueil est repassé en SVG. Dans un autre onglet où la création de WebGL était refusée dès le chargement, l’accueil, le solo, la prise et l’affichage SVG de la peur ont été exécutés.
5. **Build.** `npm run build` a passé TypeScript et Vite. Les six fichiers statiques totalisent **35 703 octets**. Les sons et les réglages de difficulté d’E2 sont conservés, avec pour seul ajout de réglage l’indice arbitré pour E3.

### Cadence à 1 920 × 1 080

Chrome 159.0.8154.34, onglet actif en mode automatisé sans fenêtre visible, échelle de pixels 1. WebGL a identifié le circuit intégré **AMD Radeon(TM) Graphics (0x13C0)** via ANGLE / Direct3D 11. Une deuxième page du build, sans gel de capture ni horloge simulée, a compté les appels de dessin du globe par seconde et chronométré les intervalles entre rappels d’animation. La résolution interne indiquée est celle du globe, dans une page de 1 920 × 1 080.

| Séquence | Durée observée | Globe (pixels) | Images soumises/s | Intervalle au 95e centile |
|---|---:|---:|---:|---:|
| Attente | 10,00 s | 324 × 324 | 143,39 | 7,1 ms |
| Jeu | 10,00 s | 367 × 367 | 144,00 | 7,1 ms |
| Peur | 3 prises de 1,25 s | 960 × 960 | 143,99 à 144,00 | 7,1 ms |

Sur ces séquences, la cadence de soumission dépasse la cible de 60 images/s. Le nombre de dessins WebGL a correspondu au nombre d’intervalles mesurés. [Mesures brutes](preuves/E3/mesure.json)

### Sortie complète de `npm test`

```text
> the-eye@0.1.0 test
> vitest run


 RUN  v5.1.2 C:/GIT/Cloud9


 Test Files  5 passed (5)
      Tests  37 passed (37)
   Start at  23:21:44
   Duration  244ms (transform 41%, import 34%, tests 13%, worker 13%)
```

### Captures du build

| Écran | Preuve |
|---|---|
| Attente | [Globe à l’accueil](preuves/E3/01-attente.png) |
| Approche du retournement | [Arrière veiné](preuves/E3/02-retourne.png) · [Dilatation visible au dos](preuves/E3/03-indice.png) |
| Regard et feinte | [Globe de face](preuves/E3/04-face.png) · [Demi-rotation au niveau 3](preuves/E3/05-feinte.png) |
| Prise | [Peur et dilatation](preuves/E3/06-peur.png) |
| Repli forcé | [Solo en SVG](preuves/E3/07-repli-svg.png) |

### Non vérifié

La cadence de présentation physique sur l’écran du stand, la lisibilité de l’indice depuis la file et l’effet de peur sur les joueurs restent à valider sur place. Codex n’a pas utilisé WebStorm pour E3.

Prochaine action attendue — audit du jalon E3 par le superviseur.

## Ouverture du superviseur — jalon E3 : le globe qui se retourne — 7 décembre 2026

**Audit E2 : accepté** (commit `c66a839`). Le score Nerve est conforme à la décision, avec des tests aux cas limites. L'écran d'attente, le plein écran et l'installation hors ligne sont prouvés. Node.js 22.12 minimum est noté. WebStorm n'a toujours pas servi côté Codex : c'est Laïd qui l'utilise.

À lire d'abord : l'entrée « Décision de Laïd — direction artistique et mécanique de l'œil » ci-dessus. Référence visuelle : `prototypes/eyeball-prototype.html`. Commite aussi les deux nouveaux prototypes présents dans `prototypes/`.

### À livrer

1. **Rendu WebGL du globe** (`src/render/`), derrière `EyeRenderer`, en remplacement de l'œil SVG en jeu, à l'écran d'attente et pendant la peur. Le SVG reste en **repli automatique** si WebGL est indisponible.
   - Correspondance avec le moteur, inchangé : fermé = **retourné** ; ouverture = **pivote vers le joueur** ; ouvert = **fait face** ; fermeture = **se détourne** ; tressaillement = **demi-rotation puis retour**.
   - En duel, quand il fait face, le regard se porte vers le joueur qui bouge (comme le prototype SVG).
   - Corrections demandées par Laïd : arrière plus organique ; lumières sobres (un reflet principal doux, aucun reflet carré, pas de tache brûlée sur l'arrière, éclairage cohérent pendant la rotation).
   - **Continuité avant / arrière (exigence de Laïd)** : pendant la rotation, rien ne doit jurer entre la face et l'arrière. Un seul matériau de sclère, dont la teinte, la marbrure et la densité des vaisseaux varient **progressivement** avec l'angle par rapport à l'iris, sans couture, sans changement de couleur brusque et sans zone de vaisseaux qui s'arrête net. Les vaisseaux forment un réseau continu qui part de l'arrière et s'amincit vers l'iris. Pas de « pincement » visible au point de convergence à l'arrière (singularité des coordonnées polaires : utiliser un bruit 3D ou masquer le pôle). L'éclairage reste fixe par rapport à la caméra pendant que le globe tourne.
   - Preuve : une **planche de 7 captures** de la rotation (0°, 30°, 60°, 90°, 120°, 150°, 180°) sous le même éclairage, en vue normale et en peur.
2. **Pupille** : comportement automatique du prototype (large quand il est retourné, contraction quand il fixe, respiration) et **indice de retournement**, un nouveau réglage arbitré ici, regroupé dans `settings.ts` :
   - avant un vrai retournement, la pupille se dilate pendant `cueLead` = max(250, 700 − 50 × niveau) ms, avec une amplitude `cueStrength` = max(0,3 ; 1 − 0,1 × (niveau − 1)) ;
   - à partir du niveau 5, 30 % des fausses alertes montrent aussi l'indice ;
   - le moteur expose l'état « indice » ; le rendu se contente de l'afficher. Tests du moteur pour ces règles.
3. **Peur** adaptée au globe : grossissement, tremblement, pupille en tête d'épingle puis dilatation, vaisseaux qui envahissent le blanc, « IT SAW YOU ». Aucun flash stroboscopique.
4. **Écran d'attente** : le globe tourne lentement et jette des regards vers la file, sans peur ni son fort.
5. **Performance** : 60 images/s visées en 1080p sur une carte graphique intégrée ordinaire ; résolution de rendu adaptative si nécessaire. Mesure à indiquer.

### Hors périmètre

Nouveaux sons (prévus en E4), changement des autres réglages de difficulté, manette, réseau.

### Preuves

`npm test` complet ; captures du globe retourné, de face, en fausse alerte, avec l'indice, pendant la peur et à l'écran d'attente ; repli SVG forcé ; mesure d'images par seconde. Sépare « vérifié (comment) » et « non vérifié ». Commit, puis arrêt.

## Décision de Laïd — direction artistique et mécanique de l'œil (pour E3) — 7 décembre 2026

Référence : `prototypes/eyeball-prototype.html` (globe calculé en WebGL, aucune image). Les prototypes `eye3d-prototype.html` (œil dans un visage) et la vidéo de l'œil de Laïd sont **abandonnés**.

**Mécanique** : l'œil ne s'ouvre plus, **il se retourne**.
- Retourné, on voit l'arrière du globe, veiné : on avance.
- Il pivote vers le joueur : se figer. La tolérance démarre quand l'iris fait face.
- Fausse alerte : il commence à pivoter, puis repart.
- **Indice de la pupille** : juste avant un vrai retournement, la pupille se dilate légèrement. Aux niveaux élevés, l'indice s'affaiblit, puis il apparaît aussi pendant certaines fausses alertes (à régler par simulation, arbitrage du superviseur).
- Pupille automatique : large quand il est retourné, contraction brutale quand il fixe le joueur, légère respiration.
- Peur : grossissement, tremblement, pupille en tête d'épingle puis dilatation maximale, vaisseaux qui envahissent le blanc. Aucun flash stroboscopique.

**À retravailler, selon Laïd** :
- **l'arrière du globe** : vaisseaux plus organiques, moins de motifs en boucle ou en pointillés ;
- **les lumières** : supprimer les reflets de fenêtre carrés, qui font artificiel ; un seul reflet principal doux et crédible, un éclairage cohérent quand le globe tourne, pas de tache brûlée sur l'arrière.

**Contraintes** : repli SVG si WebGL est indisponible ; fluide sur un PC de stand ordinaire ; tout passe par `EyeRenderer`, le moteur ne change pas.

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
