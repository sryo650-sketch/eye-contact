# BRIEF — mini-jeu de stand Cloud9 × JetBrains

## 0. État

**Concept choisi par Laïd le 7 décembre 2026.** **Nom définitif (8 décembre) : EYE CONTACT**, accroche « Move while it sleeps. » (ex-THE EYE). **Direction graphique (8 décembre)** : crypte de pierre sombre, brumeuse et humide, d'après `docs/style-ref/corridor-mood.png` (référence locale non versionnée, jamais intégrée au jeu). Gel graphique prévu le 28 décembre. Référence de sensation : `prototypes/eye-prototype.html`. CLUTCH est abandonné.

- **Principe** : un œil géant dort ; tant qu'il dort, on avance en maintenant sa touche ; quand il s'ouvre, il faut se figer. Bouger pendant qu'il regarde, c'est être pris.
- **Solo** : niveaux successifs jusqu'à se faire prendre ; l'œil accélère, prévient moins et, dès le niveau 3, fait de fausses ouvertures. Classement du jour.
- **Duel** : touches A et L, course jusqu'à l'arrivée sous le même œil ; le joueur pris repart de zéro ; 2 manches gagnantes.
- **Être pris doit faire peur** (souhait de Laïd) : l'œil surgit en plein écran, pupille en fente qui se dilate, tremblement, cri et grondement, « IT SAW YOU ». Garde-fous : aucun flash stroboscopique, rien de gore.
- **Interdit** : toute référence visuelle à Squid Game (poupée, gardes, survêtements, musique). L'œil est la signature du jeu.

## 1. Obligations officielles

Sources : https://cloud9.devpost.com/, /rules et /details/submission-specifics, lus le 7 décembre 2026.

- Date limite : 12 janvier 2027, 11 h PT. Jugement du 27 janvier au 3 février 2027.
- Utiliser réellement au moins un outil JetBrains pour construire le projet : WebStorm ou Rider, éventuellement JetBrains Air ou Junie. Le documenter honnêtement.
- Dépôt public avec un fichier de licence open source à la racine ; instructions pour lancer le jeu.
- Build jouable accessible aux juges (lien web ou itch.io).
- Vidéo YouTube publique de moins de 3 minutes, montrant le jeu sur sa plateforme, sans musique sous droits.
- Note de méthode et description des outils JetBrains. Tout en anglais.
- Riot : noms, visuels, assets et présentation 100 % originaux.

**Relu le 26 décembre 2026, point sous-estimé jusqu'ici.** Le premier des cinq critères, *Technological Implementation*, note la qualité et la profondeur de l'**usage des outils JetBrains**, pas seulement la technique du jeu. Conséquence : à partir d'E9.3, Codex travaille si possible **depuis WebStorm** (session d'agent, connexion par le compte ChatGPT), pour de vrai, et on garde des captures. Le règlement encourage aussi à versionner `.idea`. Le prix « Best AI-Powered Workflow Story » accepte un fichier du dépôt, par exemple `AI_SHOWCASE.md`. N'écrire que ce qui a eu lieu.

## 2. Cahier des charges de la catégorie

- Jeu de stand joué pendant la file d'attente ; partie de moins de 3 minutes, très rejouable.
- Commandes comprises sans tutoriel : un seul bouton ou très peu de touches.
- Remise à zéro propre entre deux joueurs ; robustesse en usage prolongé.
- Bonus : compétence utile aux joueurs compétitifs ; classement du jour local, affichable sur un second écran, sans Wi-Fi.
- Notation à poids égal : implémentation technique, design, impact potentiel, qualité de l'idée, présentation.

## 3. Choix techniques pressentis (à confirmer après la phase A)

- Jeu web en TypeScript, sans moteur lourd : canvas ou DOM, Web Audio pour les sons, Vite pour le build.
- Hors ligne, au clavier. Le duel se joue avec une touche par joueur (A et L).
- Classement du jour dans le stockage du navigateur ; seconde fenêtre « board » pour un second écran.
- Développement dans WebStorm, par Laïd et Codex.

## 4. Repères de la concurrence

- Junie's Arcade (gagnant 2025) : trois mini-jeux, présentation soignée ; peu lisible comme jeu selon Laïd.
- Sky Drill (soumis en 2026) : test de visée en 60 secondes, remise à zéro automatique, classement sur second écran sans Wi-Fi. Il fixe le niveau de finition attendu.
- Angle libre : les jeux observés testent tous la vitesse de la main ; aucun ne joue sur les nerfs ni sur le duel local.

## 5. Architecture cible

- **Vite + TypeScript, sans framework d'interface** : DOM et SVG ou canvas, Web Audio. Tests avec **Vitest**.
- **Séparation stricte** :
  - `src/engine/` : règles pures (cycle de l'œil, déplacements, détection, niveaux, duel, score), avec horloge et hasard **injectés**, donc testables sans navigateur ;
  - `src/render/` : affichage. L'œil passe par une interface `EyeRenderer` (ouverture 0 à 1, direction du regard, jumpscare), pour pouvoir remplacer le rendu SVG du prototype par l'œil filmé plus tard **sans toucher au moteur** ;
  - `src/audio/` : sons synthétisés, coupables ;
  - `src/booth/` : classement du jour, remise à zéro, page `board.html` pour le second écran.
- **Classement du jour** dans le stockage local du navigateur. La page `board.html` se met à jour en direct (événement `storage`). Aucun réseau.
- **Licence MIT** à la racine (à confirmer par Laïd).
- **Équité** : ignorer la répétition automatique des touches ; une perte de focus relâche toutes les touches ; on n'est pris qu'après la tolérance qui suit l'ouverture complète.

## 6. Plan des jalons (date limite : 12 janvier 2027)

| Jalon | Contenu | Visé |
|---|---|---|
| E1 | Projet, moteur testé, solo et duel jouables, classement du jour, `board.html`, remise à zéro de stand | 13 décembre |
| E2 | Score Nerve, écran d'attente du stand, plein écran, README d'installation | 11 décembre |
| E3 | Œil final : globe calculé qui se retourne (voir SUIVI, décision du 7 décembre), indice de la pupille, peur adaptée | 15 décembre |
| E4 | Mode HARD, sons définitifs, solidité de stand (endurance, clavier à 2), réglage de la difficulté par simulation, iris à 90° | 20 décembre |
| E5 | Couloir en perspective, personnages, écran d'attente varié | 31 décembre |
| E6 | Dépôt public, build en ligne, vidéo de moins de 3 minutes, textes Devpost | 10 janvier |
