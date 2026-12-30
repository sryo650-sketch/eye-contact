# SUIVI — mini-jeu de stand Cloud9 × JetBrains

Entrées les plus récentes en haut.

## Vidéo finale — 30 décembre 2026

Vidéo publiée : https://youtu.be/mEvten1bcoY, publique, 80 s, tournée sur E9.9. Elle remplace celle du 26 décembre. Lien du README mis à jour.

## Audit E9.9 — accepté, gel définitif — 29 décembre 2026

**E9.9 (`5baddca`) est accepté.** Différences relues, 146 tests et build relancés par le superviseur sur une copie propre.

**Réserve sur les pas de 1 100 ms : le réglage reste à 18 s.** Le critère de 0,5 % visait des joueurs qui durent sans risque. À partir du niveau 12, l'œil se détourne 1,05 s en moyenne : un pas de 1,1 s occupe tout ce temps. C'est jouer normalement, sans jamais se déconcentrer, ce que fait le joueur simulé. Contre-essai du superviseur avec 8 % d'inattentions au départ du pas, 200 parties par réglage : 0 à 3 % dépassent 10 minutes. Les pas de 1 s ou moins restent bloqués. Une limite qui baisserait à chaque niveau fermerait aussi ce cas, mais elle ne vaut pas une règle de plus à expliquer.

Phrase du README sur l'objectif de 0,5 % remplacée, `AI_SHOWCASE.md` complété. Vidéo remontée. **Seuls les défauts bloquants seront corrigés.**

## Livraison E9.9 — La lanterne s’arrête sous le regard — 29 décembre 2026

**Les 18 secondes sont conservées. Le critère des petits pas échoue avec un pas au départ.** À 1 100 ms par pas, 295 parties sur 2 000 dans chaque mode dépassent 15 minutes, soit 14,75 % pour un maximum de 0,5 %. Sans pas initial, toutes finissent au premier niveau. Aucun ajustement après simulation. Un seul commit local sur `f853c09`, sans envoi vers GitHub. Le gel définitif reprend.

### Vérifié dans le moteur et dans Chrome

1. **Temps de combustion.** En solo et en HARD, chaque niveau donne 18 000 ms. Seule la phase `open` suspend la consommation. Les tests traversent en une seule image 12,25 ms de pivot, un regard entier et 1,5 ms de fermeture. Ils vérifient aussi un regard long avec seulement 0,5 ms de réserve, le repos, la feinte, le noir, les deux retours de coupure et l’arrivée à égalité avec l’extinction. Le duel reste sans minuteur.
2. **[Jauge et lumière](docs/proofs/E9.9/light/chrome.json).** Sur le build, `check-e97.mjs` compare la barre, les secondes, l’ombre, l’intensité de la lampe et son reflet pendant deux regards, dont un à 710 ms de réserve, puis au retour du noir. La flamme reste animée. La barre repart dès la première milliseconde de fermeture. Au [niveau 5](docs/proofs/E9.9/long/sequence.json), 85 relevés espacés de 50 ms donnent la même barre, 12 secondes et la même ombre pendant le regard long. Le premier relevé en fermeture est à 4 250 ms.
3. **Seuils.** À 6 000 ms la jauge garde sa couleur. À 5 999 ms elle est rouge dans les deux modes. Le [message d’urgence](docs/proofs/E9.9/light/phone-solo/alerte.png) reste réservé au solo normal, comme en E9.7. [HARD](docs/proofs/E9.9/light/phone-hard/regard-faible-fin.png) reste sans texte d’aide. Le test du vacillement distingue 4 000 de 3 999 ms. Contrôles sur ordinateur, [écrans tactiles émulés](docs/proofs/E9.9/tactile.json) dont 360 × 640 et 844 × 390, et solo sans WebGL.
4. **[Onglet masqué et abandon](docs/proofs/E9.9/focus/chrome.json).** Dans Chrome, onglet masqué près de 2 s sous le regard avec 710 ms de réserve. À la reprise, la lampe reste fixe pendant les 1 110 ms de regard restantes. Les phases sont pilotées à la milliseconde. En temps réel, un solo immobile affiche le résultat à 26,625 s puis revient seul à l’accueil à 66,597 s. Les contrôles d’inactivité [du stand](docs/proofs/E9.9/stand.json) passent aussi.
5. **[Comparaison avec le build précédent](docs/proofs/E9.9/comparison.json).** Avec les mêmes entrées et tirages, `e98-compare.mjs <ancien-dist> --e99` exclut uniquement le compteur de la lanterne en solo et en HARD. Mêmes phases de l’œil, coupures, positions, poses et scores sur 976 images solo, 911 HARD et 432 en duel. Au niveau 5, 6 012 et 9 008 points, Nerve à 99 % dans les deux modes. Même victoire 2 à 0 en duel. Les sources de l’œil, des statues, des sons et de l’accueil ainsi que `AI_SHOWCASE.md` sont intactes.

### Simulation et réserve

[Simulation](docs/proofs/E9.9/simulation.json) par tranches de 25 ms, 1 000 parties par combinaison. **`node scripts/simulation.mjs` sort avec le code 1** à cause des pas de 1 100 ms avec départ immédiat. Les seuils de l’audit E9.7 sont inchangés.

Sur 12 000 parties des profils habituels, aucune extinction. Pour le profil prudent à 250 ms, il reste en médiane 8,74 s sur 6 253 niveaux franchis en solo et 10,47 s sur 4 863 en HARD. À 250 ms, les deux profils réunis durent en médiane 71,69 s en solo et 56,33 s en HARD. Le repère de 60 à 120 s s’applique au solo normal. En HARD il reste indicatif. Douze parties solo et deux HARD sur 6 000 par mode dépassent trois minutes. L’œil a pris le joueur au retour de 273 coupures sur 19 573 en solo (1,39 %) et de 204 sur 14 833 en HARD (1,38 %). Les résultats des six profils par mode coïncident avec E9.8 sur tous les indicateurs communs.

Sur 40 000 parties à petits pas, les chiffres suivants sont **par mode**. Les deux modes donnent les mêmes résultats.

| Départ et durée du pas | Réaction | Parties | Niveau 2 atteint | Plus de 60 s | Plus de 3 min | Plus de 15 min |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Attente, de 350 à 1 100 ms | 180 et 250 ms | 10 000 | 0 | 0 | 0 | 0 |
| Pas initial, de 350 à 900 ms | 180 et 250 ms | 8 000 | 0 | 0 | 0 | 0 |
| Pas initial, 1 100 ms | 180 ms | 1 000 | 255 | 186 | 161 | 161 |
| Pas initial, 1 100 ms | 250 ms | 1 000 | 231 | 159 | 134 | 134 |

Les deux premières lignes ont une médiane de 26,45 s et un maximum de 27,25 s. Pour lever le doute à la borne de 900 s, j’ai [rejoué les deux dernières lignes jusqu’à 900,025 s](docs/proofs/E9.9/over900.json). Les 295 parties sont encore en cours, aux niveaux 37 à 42. [Premier tirage rejoué dans Chrome](docs/proofs/E9.9/pas.json) à 180 ms de réaction, en solo et HARD. Sans pas au départ, résultat à 26,70 s et 83,36 m. Avec ce pas, à 61 s le joueur est au niveau 3 avec 12 s affichées.

### Recette et médias

`check-e98.mjs pivot end feint match duel` passe sur le [pivot HARD](docs/proofs/E9.9/checks-pivot.json), l’[extinction](docs/proofs/E9.9/checks-end.json), la feinte et les duels, dont [trois manches](docs/proofs/E9.9/checks-match.json). Les [17 exécutions complémentaires](docs/proofs/E9.9/light-checks.json) passent sur des copies isolées pour préserver les preuves précédentes. Elles couvrent notamment les [touches HARD](docs/proofs/E9.9/hard-keys.json), la [lampe verte](docs/proofs/E9.9/hard-lamp.json), les indices de l’œil, la crypte, le personnage, la brume, l’accueil et les résultats.

[Endurance](docs/proofs/E9.9/endurance.json) sur le serveur de stand et la Radeon intégrée. En 10 min 31,43 s, Chrome a terminé six cycles comprenant chacun solo, HARD, duel et abandon jusqu’à l’accueil. Les douze sursauts ont été détectés. Aucune erreur, requête extérieure ou perte de contexte WebGL. Les cinq relevés donnent six contextes sur la page, un worker de sculpture et 66 écouteurs. Les prises vidéo et les contrôles ont eu lieu en parallèle.

[Dix prises refaites](docs/proofs/E9.9/video.json) avec la jauge, 15 s chacune, 1 920 × 1 080 à 60 images/s, H.264 et AAC stéréo à 48 kHz. Dans [`lantern`](docs/proofs/E9.9/lantern.png), la jauge affiche 8 sur les images 37 à 125, la fermeture commence à 126, le zéro arrive à 740 et le résultat à 857. Image et GIF de cinq secondes du README régénérés depuis `turn` et `solo`. Les treize anciennes prises sont rangées dans `docs/video-raw/e98/`, la série antérieure dans `e98/7d9245e/`. Empreintes SHA-256 contrôlées. `idle`, `board` et `duel` restent identiques. Les MP4 restent locaux, hors Git.

`npm run build` réussi. Les dix fichiers du build reconstruit ont les mêmes empreintes que lors du tournage. Voici la sortie de `npm test`.

```text
> eye-contact@0.1.0 test
> vitest run


 RUN  v5.1.2 C:/GIT/Cloud9


 Test Files  21 passed (21)
      Tests  146 passed (146)
   Start at  11:43:42
   Duration  5.97s (tests 76%, transform 18%, import 5%, worker 1%)
```

**Non vérifié.** Pas d’essai sur téléphone physique ni sur le matériel du stand. La durée finale des parties encore en cours à 900,025 s est inconnue.

## Jalon E9.9 — Le temps s'arrête sous le regard — ouvert le 29 décembre 2026

**Dernier changement de règle, décidé par Laïd** après le retour d'un joueur : perdre du temps pendant que l'œil fixe revient à punir celui qui s'arrête bien. Le sursaut est validé, il ne change plus.

**La règle.** En solo et en HARD, la lanterne ne se consume pas tant que l'œil est ouvert et regarde (`lid === 'open'`), regard long et retour de coupure compris. Elle se consume pendant le repos, le pivot, la fermeture, la feinte et le noir. **La limite passe de 25 à 18 s par niveau.** Sans cette baisse, la faille des petits pas revient.

Repères simulés par le superviseur, sans pas au départ du niveau :

| Réglage | Reste médian, prudent à 250 ms | Parties normales éteintes | Pas de 1 100 ms au-delà de 3 min |
| --- | ---: | ---: | ---: |
| Actuel, 25 s | 11,1 s | 0 à 0,2 % | 0 % |
| Arrêt sous le regard, 25 s | 15,7 s | 0 % | 70 % |
| Arrêt sous le regard, 18 s | 8,7 s | 0 % | 0 % |

Un joueur absent est pris au bout de 27 s environ, comme aujourd'hui.

**À faire**

1. Moteur : règle ci-dessus et `LIGHT` à 18 000. La découpe du temps reste exacte aux frontières : l'arrêt et la reprise tombent au changement de phase, pas à l'image suivante.
2. Affichage : barre, secondes, lumière et ombre restent fixes sous le regard. La flamme continue de bouger. Rouge et message `Your light is fading. Hurry!` sous 6 s, vacillement dans les 4 dernières secondes.
3. Simulation : relancer les profils et les petits pas, avec et sans pas au départ du niveau. Mêmes critères que dans l'audit E9.7. Si un critère échoue, livrer les chiffres sans changer le réglage.
4. README : règle, limite, seuil, chiffres de simulation et nombre de tests. Phrases simples, sans tiret long. Ne pas toucher à `AI_SHOWCASE.md`, le superviseur s'en charge.
5. Prises vidéo : refaire celles où la jauge apparaît, et l'image et le GIF du README. Dans `lantern`, montrer au moins un regard pendant lequel les secondes ne bougent pas, puis l'extinction. Ranger les anciennes dans `docs/video-raw/e98/`.

**Ne pas toucher** à l'œil, aux coupures, aux statues, au score, au Nerve, aux sons, au duel ni à l'accueil.

**Preuves attendues**

- Tests : temps arrêté pendant un regard normal, un regard long et un retour de coupure, temps écoulé dans les autres phases, reprise exacte, extinction impossible sous le regard, HARD, duel sans minuteur.
- Dans Chrome : partie immobile jusqu'à l'accueil, page masquée sous le regard puis reprise, téléphone.
- `npm test`, `npm run build`, scripts de contrôle concernés, endurance de 10 minutes.

Un seul commit, sans envoi vers GitHub. **Gel définitif ensuite : seuls les défauts bloquants seront corrigés.**

## Audit E9.8 bis — accepté, gel définitif — 28 décembre 2026

**E9.8 bis (`9bfe1c6`) est accepté.** Différences relues, 139 tests et build relancés par le superviseur sur une copie propre. Le passage à 512 est approuvé. La baisse de 3,39 % en marche et les 110 i/s pendant l'affinage aussi : l'écart avec la limite de 3 % ne se voit pas.

Vidéo remontée à partir des nouvelles prises : 78,7 s, 1080p60. Textes de soumission mis à jour. **Le jeu ne change plus**, sauf défaut bloquant ou retour des deux derniers essais sur le sursaut.

## Livraison E9.8 bis — Statues de près et lumière du duel — 28 décembre 2026

**Jeu gelé.** Correctif `docs/style-ref/e98-bis.patch` appliqué sur `7d9245e` avec `git apply --ignore-whitespace`. **Affinage livré à 512 × 512.** À 640, la marche perdait 3,47 % et le pic transitoire des images atteignait 100,78 Mio. À 512, la mémoire passe sous la limite. La perte en marche dépasse encore 3 % sur ce poste, surtout lorsque le calcul continue pendant la traversée. Je me suis arrêté à la définition de repli prévue. Aucun changement pour les pics acceptés dans l’audit. Un seul commit local, sans envoi vers GitHub.

### Vérifié sur le build de livraison

- **ICE à 6 s dans `statues.mp4`** · [Avant](docs/proofs/E9.8-bis/ice-avant.png) · [Après](docs/proofs/E9.8-bis/ice-apres.png). Même image à 251 m, niveau 3. Le bord du chapeau, les doigts et la lampe sont mieux dessinés. Le shader couvre partiellement les pixels en bord de silhouette. Le jeu prépare les ébauches à 320 pour deux niveaux, puis affine les statues proches du niveau courant en premier.
- **Remplacement** · [Ébauche à 320](docs/proofs/E9.8-bis/ice-320.png) · [Version à 512](docs/proofs/E9.8-bis/ice-512.png). À 251 m, j’ai retenu la livraison de l’image fine d’ICE le temps de prendre la première capture. [Position, dimensions, opacité et légende identiques](docs/proofs/E9.8-bis/checks-closeup.json) lors du remplacement au même instant de jeu. Aucun saut constaté. Dans le rectangle de 220 × 367 pixels autour d’ICE, [écart absolu moyen](docs/proofs/E9.8-bis/ice-delta.json) de 0,43 sur 255 par canal. Sur deux autres statues, l’[opacité](docs/proofs/E9.8-bis/checks-refinement.json) reste à 0,5 à mi-fondu et à 1 après le fondu, sans reprise à zéro.
- **Duel, œil ouvert** · [Avant](docs/proofs/E9.8-bis/duel-avant.png) · [Après](docs/proofs/E9.8-bis/duel-open.png). La lumière se poursuit sur les marches et diminue en montant. Même calcul pour les deux couloirs et [centres symétriques](docs/proofs/E9.8-bis/checks-duel.json). Dans deux [zones en miroir](docs/proofs/E9.8-bis/duel-light.json) de 70 × 30 pixels, le gain de luminosité est de 27,57 et 29,83 sur 255 en bas, de 1,06 et 0,95 plus haut, puis nul des deux côtés. Les textures et les couleurs des lanternes diffèrent.

### Mesures sur la Radeon intégrée

Chrome 159.0.8154.113, AMD Radeon 0x13C0, ANGLE Direct3D 11, 1 920 × 1 080. [Cadence](scripts/e98-fps.mjs) au niveau 8 avec dix classés entre 742 et 745,78 m. Chaque ligne compare une traversée du témoin `7d9245e` à une traversée du correctif sur le même trajet. La carte n’exécutait ni le tournage ni l’endurance pendant les mesures de cadence et de démarrage.

| État des statues | Marche témoin → bis | Écart | Regard témoin → bis |
| --- | ---: | ---: | ---: |
| [640, prêtes](docs/proofs/E9.8-bis/fps-640.json) | 122,02 → 117,78 i/s | −3,47 % | 143,34 → 143,06 i/s |
| [512, prêtes](docs/proofs/E9.8-bis/fps.json) | 124,28 → 120,07 i/s | −3,39 % | 142,54 → 142,91 i/s |
| [512, pendant l’affinage, essai 1](docs/proofs/E9.8-bis/refining-first.json) | 122,62 → 107,62 i/s | −12,23 % | 142,58 → 143,52 i/s |
| [512, pendant l’affinage, essai 2](docs/proofs/E9.8-bis/refining.json) | 124,99 → 109,61 i/s | −12,30 % | 142,76 → 143,51 i/s |

Les trois traversées à 512 comportent deux intervalles de plus de 50 ms, à 700 et 705 m. Le témoin les présente aux mêmes distances. Aucun autre dépassement mesuré sur ces traversées, y compris au moment des remplacements. Le premier essai pendant l’affinage déduisait une livraison du départ de la commande suivante et manquait donc la dernière. Le second compte les livraisons directement. Les huit remplacements relevés correspondent à des intervalles de 3,2 à 7 ms. Pour partir dès que les ébauches sont disponibles, ajouter `--refine` à `node scripts/e98-fps.mjs`. La variable `E98_BEFORE` désigne le build témoin.

**Départ à froid.** Avec un profil Chrome vierge, appui dès que le document est prêt. [À 640](docs/proofs/E9.8-bis/cold-640.json), accueil à 792,6 ms et sculpture fine en 2 952,8 ms. [À 512](docs/proofs/E9.8-bis/cold.json), accueil à 899,4 ms, traitement de l’appui en 394,5 ms, compilation du shader dans le worker en 1 735,2 ms, première ébauche à 4,11 s. Les deux sculptures fines prennent 2 399,5 et 1 160,9 ms en arrière-plan, deux éclairages et préparation des images compris. L’intervalle le plus long entre images est de 330,7 ms au démarrage, avant le premier affinage.

**[Mémoire sur 20 niveaux](docs/proofs/E9.8-bis/memory.json).** Sur 333 commandes, aucune erreur du worker. À chaque niveau, après calcul et collecte du tas JavaScript, seules les images du niveau courant et du suivant restent en cache. Au niveau 8, 84 images occupent 67,55 Mio. Le pic de 87 images atteint 68,72 Mio au moment où les trois nouvelles images précèdent la fermeture des anciennes. Du niveau 9 au niveau 20, le cache revient à 54 images pour 37,55 Mio après chaque affinage. Le tas passe de 3 102 468 à 3 131 176 octets sur cet intervalle. Au dernier relevé, un document, 255 nœuds et 50 écouteurs.

### Contrôles et tournage

- [Endurance](docs/proofs/E9.8-bis/endurance.json) sur le serveur de stand pendant 10 min 55,18 s. Six cycles complets, chacun avec solo, HARD, duel et abandon jusqu’au retour à l’accueil. Les douze sursauts sont détectés. Aucune erreur, requête extérieure ou perte de contexte. Les cinq relevés comptent six contextes WebGL sur la page, un worker de sculpture et 66 écouteurs. Le tas après collecte passe de 3,84 à 4,10 Mo tandis que le classement se remplit. Le tournage et les contrôles d’image ont tourné en parallèle pendant cette épreuve.
- [Douze scripts liés à l’éclairage](docs/proofs/E9.8-bis/light-checks.json), quatorze exécutions réussies en incluant les deux passages témoins. Copie isolée du build pour préserver les preuves antérieures. [Crypte](docs/proofs/E9.8-bis/light/apres.json) · [Coupure et retour du regard](docs/proofs/E9.8-bis/light/chrome.json) · [Lanterne HARD](docs/proofs/E9.8-bis/light/hard.json) · [Éclairage des deux tenues](docs/proofs/E9.8-bis/light/laine.json).
- `node scripts/check-e98.mjs` exécuté par groupes. Seize scénarios réussis, dont le [seuil du regard HARD](docs/proofs/E9.8-bis/checks-pivot.json), les [trois manches de duel](docs/proofs/E9.8-bis/checks-match.json), le [classement](docs/proofs/E9.8-bis/checks-ranks.json) et le [jeu sans statues](docs/proofs/E9.8-bis/checks-fail.json) en cas de refus de WebGL, de compilation impossible ou de perte du contexte. Aucune collision de légendes sur 212 images par traversée, avec jusqu’à dix noms [sur ordinateur](docs/proofs/E9.8-bis/checks-memory.json) et quatre [sur téléphone émulé](docs/proofs/E9.8-bis/checks-group.json). [Planche des poses](docs/proofs/E9.8-bis/poses.png).
- [Treize nouvelles prises](docs/proofs/E9.8-bis/video.json) dans `docs/video-raw/`, anciennes prises dans `docs/video-raw/e98/`, hors Git. Total de 127 696 968 octets pour les nouvelles. Chaque MP4 dure 15 s et comporte 900 images H.264 en 1 920 × 1 080 à 60 i/s et une piste AAC stéréo à 48 kHz. SKY, ICE et SUN sont visibles ensemble pendant 32 images de marche. [Image du README](docs/proofs/E9.8-bis/gameplay.png) et [GIF de 5 s](docs/proofs/E9.8-bis/gameplay.gif) refaits. Empreintes SHA-256 vérifiées pour les deux séries de treize vidéos et les dix fichiers du build final. Le manifeste identifie la base et les modifications filmées avant le commit unique.

**Compilation et tests.** `npm run build` réussi. Sortie de `npm test`

```text
> eye-contact@0.1.0 test
> vitest run


 RUN  v5.1.2 C:/GIT/Cloud9


 Test Files  21 passed (21)
      Tests  139 passed (139)
   Start at  10:56:30
   Duration  5.25s (tests 84%, transform 8%, import 6%, worker 2%)
```

### Non vérifié

Les chiffres de mémoire des statues comptent les pixels RGBA des images reçues, sans la mémoire interne du pilote. Le téléphone est émulé. Je n’ai pas fait d’essai sur le matériel du stand ni de test de perception avec des joueurs. Les contrôles de remplacement mesurent la continuité du dessin et du fondu.

## Jalon E9.8 bis — Deux retouches d'image — ouvert le 28 décembre 2026

**Rien d'autre n'est à reprendre.** Correctif écrit et essayé par le superviseur, à appliquer sur `7d9245e` : `docs/style-ref/e98-bis.patch` avec `git apply --ignore-whitespace`. Sur la copie du superviseur, 139 tests et le build réussissent.

1. **Statues pixelisées de près.** À 320 × 320, le chapeau et les mains d'une statue proche sont déchiquetés en 1080p (`statues.mp4` à 6 s, ICE). Le shader couvre maintenant une part du pixel quand le rayon frôle la statue. Chaque statue reçoit d'abord une ébauche à 320, puis celles du niveau en cours sont refaites à 640, de la plus proche à la plus lointaine. Même nombre de pixels par bande, donc même charge par commande.
2. **Lumière du duel coupée net au bord des dalles** (`duel-open.png`, à gauche et à droite). La lumière atteint aussi les marches et le bas des murs, en faiblissant avec la hauteur.

**À vérifier**

- Sur la Radeon intégrée : durée d'une statue à 640, cadence au niveau 8 avec dix classés, départ à froid. Si la cadence en marche perd plus de 3 % par rapport à `7d9245e`, ou si une image de plus de 50 ms apparaît en jeu à cause de l'affinage, réduire à 512 et le dire.
- Le remplacement de l'ébauche ne doit pas se voir : ni saut, ni fondu qui recommence.
- Mémoire sur 20 niveaux. Un pic de 100 Mio est accepté.
- Duel : même lumière pour les deux joueurs.
- Captures aux mêmes instants que les deux défauts, avant et après.
- `npm test`, `npm run build`, `check-e98.mjs` et les scripts touchés par la lumière. Endurance de 10 minutes.
- Refaire les treize prises vidéo, l'image et le GIF du README. Corriger dans le README les chiffres de cadence et de mémoire s'ils changent.

Un seul commit, sans envoi vers GitHub. **Gel définitif ensuite.**

## Audit E9.8 — accepté sous réserve du bis — 28 décembre 2026

**E9.8 (`deae940`, `7d9245e`) est accepté**, sauf les deux défauts d'image ci-dessus. 139 tests et build relancés par le superviseur sur une copie propre. `src/engine` et `src/audio` identiques à E9.7. Compilation du shader ramenée de 18 s à 1,5 s et sculpture dans un worker : bonnes décisions.

**Images de plus de 50 ms : acceptées, ne rien changer.** Elles existaient déjà en E9.7. À froid, elles tombent au premier lancement de la journée. Après préparation, il reste une image de 63 ms au passage de la ligne, pendant l'écran entre deux niveaux, quand le joueur n'a aucune décision à prendre.

## Livraison E9.8 — Le regard et les statues — 28 décembre 2026

**Jeu gelé dans `deae940`.** Deux commits locaux avec les preuves et cette entrée. Aucun envoi vers GitHub. **L’objectif de fluidité reste partiellement atteint.** Sur la Radeon intégrée, l’accueil est prêt en moins d’une seconde, mais certaines images dépassent 50 ms.

### Vérifié

**Rendu.** J’ai reporté les trois références locales sur `ad5f6f2`. La flamme utilise `Flame` et `paintFlame`. Elle garde sa couleur quand la barre et les secondes passent au rouge. La lumière froide suit le pivot et atteint les dalles, le joueur et les statues. Les deux couloirs du duel ont la même intensité lumineuse. Aucun panneau de prototype, sélecteur de niveau, faux classement ou accès `window.raw` dans le jeu.

| Niveau | Solo fermé / ouvert | HARD fermé / ouvert | Téléphone solo fermé / ouvert | Téléphone HARD fermé / ouvert |
| --- | --- | --- | --- | --- |
| 1 | [Fermé](docs/proofs/E9.8/solo-1-closed.png) · [Ouvert](docs/proofs/E9.8/solo-1-open.png) | [Fermé](docs/proofs/E9.8/hard-1-closed.png) · [Ouvert](docs/proofs/E9.8/hard-1-open.png) | [Fermé](docs/proofs/E9.8/phone-solo-1-closed.png) · [Ouvert](docs/proofs/E9.8/phone-solo-1-open.png) | [Fermé](docs/proofs/E9.8/phone-hard-1-closed.png) · [Ouvert](docs/proofs/E9.8/phone-hard-1-open.png) |
| 3 | [Fermé](docs/proofs/E9.8/solo-3-closed.png) · [Ouvert](docs/proofs/E9.8/solo-3-open.png) | [Fermé](docs/proofs/E9.8/hard-3-closed.png) · [Ouvert](docs/proofs/E9.8/hard-3-open.png) | [Fermé](docs/proofs/E9.8/phone-solo-3-closed.png) · [Ouvert](docs/proofs/E9.8/phone-solo-3-open.png) | [Fermé](docs/proofs/E9.8/phone-hard-3-closed.png) · [Ouvert](docs/proofs/E9.8/phone-hard-3-open.png) |
| 5 | [Fermé](docs/proofs/E9.8/solo-5-closed.png) · [Ouvert](docs/proofs/E9.8/solo-5-open.png) | [Fermé](docs/proofs/E9.8/hard-5-closed.png) · [Ouvert](docs/proofs/E9.8/hard-5-open.png) | [Fermé](docs/proofs/E9.8/phone-solo-5-closed.png) · [Ouvert](docs/proofs/E9.8/phone-solo-5-open.png) | [Fermé](docs/proofs/E9.8/phone-hard-5-closed.png) · [Ouvert](docs/proofs/E9.8/phone-hard-5-open.png) |
| 8 | [Fermé](docs/proofs/E9.8/solo-8-closed.png) · [Ouvert](docs/proofs/E9.8/solo-8-open.png) | [Fermé](docs/proofs/E9.8/hard-8-closed.png) · [Ouvert](docs/proofs/E9.8/hard-8-open.png) | [Fermé](docs/proofs/E9.8/phone-solo-8-closed.png) · [Ouvert](docs/proofs/E9.8/phone-solo-8-open.png) | [Fermé](docs/proofs/E9.8/phone-hard-8-closed.png) · [Ouvert](docs/proofs/E9.8/phone-hard-8-open.png) |

**[Pivot HARD](docs/proofs/E9.8/hard-frames.json).** Sur 381 images de 0 à 3 800 ms, par pas de 10 ms, comparaison de l’angle du globe et de la lumière envoyée au shader. À 1 850 ms, ouverture de 0,3376 et lumière nulle. Premier éclairage à 1 860 ms pour 0,3531 d’ouverture. La [feinte](docs/proofs/E9.8/checks-feint.json) culmine à 0,12834 pour une borne de 0,12837. [Extinction](docs/proofs/E9.8/checks-end.json), [noir puis retour](docs/proofs/E9.8/light/chrome.json) et [fin des manches](docs/proofs/E9.8/checks-match.json) vérifiés. Dans les 900 images de [blackout](docs/proofs/E9.8/blackout-video.json), un seul intervalle de luminance moyenne sous 4 sur 255 dans la zone mesurée, de l’image 259 à la 282. Retour à l’image 283.

**Duel.** [Fermé](docs/proofs/E9.8/duel-closed.png) · [Ouvert](docs/proofs/E9.8/duel-open.png) · [Joueurs décalés](docs/proofs/E9.8/duel-offset.png). À égalité, les [centres au sol](docs/proofs/E9.8/checks-duel.json) sont à 0,24656 et 0,75344 de la largeur, à la même hauteur. Pas de statues ni de jauge. Le duel comporte au plus trois manches. J’ai joué les trois, gagnées par P1, P2, puis P1. [Manche 2](docs/proofs/E9.8/duel-2-open.png) · [Manche 3](docs/proofs/E9.8/duel-3-open.png).

**Classement.** [Planche des huit poses et neuf tenues](docs/proofs/E9.8/poses.png). La tête de la lampe de poche dépasse du poing sur la première vue, pose 0 et tenue 3. La distance enregistrée est celle du moteur, avant arrondi, y compris 0,64 m au clavier dans le test. La légende reprend les mètres entiers cumulés. Ancien score ou distance invalide, le score reste au tableau sans statue. [Entrée, retrait, effacement et changement de date](docs/proofs/E9.8/checks-ranks.json) testés dans Chrome, éviction au onzième rang dans Vitest.

**Dix joueurs entre 742 et 745,78 m.** Jusqu’à [dix légendes sur ordinateur](docs/proofs/E9.8/crowd-solo-8-open.png) et [quatre à la fois sur téléphone](docs/proofs/E9.8/phone-crowd-hard-8-open.png). Le premier est en or. Les autres s’effacent quand la place manque. Aucune collision entre les rectangles de texte pendant les deux traversées de 212 images. [Ordinateur](docs/proofs/E9.8/checks-memory.json) · [Téléphone](docs/proofs/E9.8/checks-group.json).

### Coût et mémoire

**[Départ immédiat](docs/proofs/E9.8/cold.json).** Chrome 159.0.8154.113, AMD Radeon intégrée 0x13C0, ANGLE Direct3D 11, 1 920 × 1 080, profil vierge, navigateur lancé avant la navigation. Appui dès que le document est prêt. Accueil prêt à recevoir l’appui à 766,5 ms. Le premier appui prend 334,8 ms contre 592,2 ms [avant](docs/proofs/E9.8/baseline.json). Sur les 10,5 s suivantes, six intervalles entre images dépassent 50 ms dans chaque version. Maximum de 178,4 ms contre 128,4 ms avant. La première statue arrive à 3,67 s depuis la navigation. Une statue prête au départ est visible tout de suite. Pour les autres, le [fondu mesuré](docs/proofs/E9.8/checks-arrival.json) va de zéro à pleine opacité en 500 ms de jeu.

Après une partie de préparation et l’effacement du tableau, le [deuxième départ](docs/proofs/E9.8/booth.json) prend 7,6 ms pour traiter l’appui. La première image suit 8,9 ms plus tard. Sur 30,5 s jusqu’au niveau 3, la moyenne est de 129,32 i/s. Un intervalle atteint 62,8 ms. Même après préparation, l’objectif de 50 ms maximum par image n’est donc pas atteint.

Le shader initial compilait en 17 995 ms lors du premier essai. Après regroupement des appels au calcul de distance, [mesure dans le worker](scripts/e98-cold.mjs) de 1 477 ms avec `KHR_parallel_shader_compile`, puis 336 à 786 ms par sculpture, pauses et transferts vers les images compris. Deux éclairages calculés par bandes de 16 lignes en 320 × 320. Une seule commande à la fois. [Refus WebGL, échec de compilation et perte du contexte](docs/proofs/E9.8/checks-fail.json) simulés séparément. Dans les trois cas, le joueur parcourt 16 m en une seconde sans statues.

| [Niveau 8, dix classés](docs/proofs/E9.8/fps.json) | Avant | Après | Écart | Image la plus lente après |
| --- | ---: | ---: | ---: | ---: |
| Marche | 135,62 i/s | 124,02 i/s | −8,55 % | 61,2 ms |
| Regard | 142,79 i/s | 143,28 i/s | +0,34 % | 18,1 ms |

La première version perdait 15,55 % en marche, puis 10,37 % après une première optimisation. J’ai mis les textes en cache et réduit la surface de dessin des statues. [Mesure finale](scripts/e98-fps.mjs) sur le même trajet, au rythme réel du navigateur après sept niveaux accélérés. Deux images au-dessus de 50 ms en marche, aucune sous le regard.

**[Mémoire sur 20 niveaux](docs/proofs/E9.8/memory.json).** Après chaque niveau atteint, attente du worker, collecte du tas et comptage des images reçues et fermées. Seuls le niveau courant et le suivant restent en cache. Pic de 84 images à 32,81 Mio de pixels RGBA au niveau 8. Retour à 54 images dès le niveau 9, soit 21,09 Mio. Au niveau 20, 27 images du niveau 20 et 27 du 21. Le tas JavaScript passe de 3,08 à 3,14 Mo entre les niveaux 9 et 20. Un document, 255 nœuds et 50 écouteurs à la fin.

### Non-régression et vidéo

- [Comparaison](docs/proofs/E9.8/comparison.json) avec `ad5f6f2` sur trois parcours. Les 398 tirages et les 2 319 états affichés concordent. 6 012 points en solo, 9 008 en HARD, P1 gagne 2 à 0 en duel. Les arbres Git de `src/engine` et `src/audio` sont identiques.
- [Simulation](docs/proofs/E9.8/simulation.json) relancée selon l’audit E9.7. Même sortie que précédemment hors critères. Aucune partie à pas de 900 ms ou moins au-delà d’une minute. Avec départ immédiat à pas de 1 100 ms, deux essais par mode sur 2 000 atteignent la borne de 15 minutes. Leur durée finale reste inconnue. Le script sort avec le code 0.
- [28 scripts de contrôle](docs/proofs/E9.8/recette.json) réussis, dont [21 contrôles de focus](docs/proofs/E9.8/focus/chrome.json), [23 contrôles du clavier HARD](docs/proofs/E9.8/keys/chrome.json) et [tactile](docs/proofs/E9.8/regression/tactile.json) en 360 × 640 et 844 × 390. Les contrôles historiques ont été lancés sur une copie isolée pour préserver les preuves précédentes. Les témoins de la crypte, de la tenue et de la laine sont ceux d’E9.7. Pour comparer à nouveau les builds, `E98_BEFORE` désigne le dossier de sortie du build de `ad5f6f2` pour `e98-cold.mjs --before`, `e98-fps.mjs` et `e98-compare.mjs`.
- J’ai actualisé les tests devenus incompatibles avec le jeu actuel. Ils passent l’heure du dessin et préparent le vêtement comme au lancement, isolent la graine du vent de celle de l’écho, mesurent le reflet selon le combustible et excluent les espaces du contraste de « Hold ». La crypte est comparée à E9.7 à image fixe en HARD. La brume est mesurée après dissipation du sillage pour la dérive, sur les deux bancs pour les teintes et avec l’opacité CSS pour les bottes. Le contrôle de la pierre distingue la teinte propre du vêtement de la lumière froide et vérifie l’égalité des deux joueurs dans les deux cas.

**[Endurance](docs/proofs/E9.8/endurance.json).** Sur le serveur de stand, 30 min 58,42 s en temps réel, 21 cycles complets. Chaque cycle comprend un solo, un HARD, un duel et un abandon jusqu’au retour à l’accueil. Les 42 sursauts attendus sont détectés. Aucune erreur, requête extérieure ou perte de contexte. Aux cinq relevés, six contextes WebGL sur la page, un worker de sculpture et 66 écouteurs. Entre les deux derniers relevés, le tas après collecte passe de 4 152 292 à 4 153 300 octets, les stockages annexes restent à 6 122 598 octets, le nombre de nœuds passe de 444 à 452. Les scripts de recette et la capture ont tourné en parallèle pendant une partie de l’endurance. Les mesures comparatives de cadence ont été réalisées séparément.

**[Vidéo](docs/proofs/E9.8/video.json).** Les 12 MP4 d’E9.7 ont été copiés dans `docs/video-raw/e97/` et vérifiés par SHA-256. Les 13 nouvelles prises se trouvent dans `docs/video-raw/`, hors Git comme les précédentes. 127 580 028 octets au total. Chacune dure 15 s, soit 900 images H.264 en 1 920 × 1 080 à 60 i/s et une piste AAC stéréo à 48 kHz. `statues` traverse le niveau 3. SKY, ICE et SUN figurent ensemble sur 32 images en marche. Seuls les profils isolés de tournage et de test reçoivent ces noms. Nouvelle [image](docs/proofs/E9.8/gameplay.png) et nouveau [GIF](docs/proofs/E9.8/gameplay.gif) de 5 s pour le README. Les empreintes des dix fichiers du build et des treize prises correspondent au manifeste.

**Compilation et tests.** `npm run build` réussi. Sortie de `npm test`

```text
> eye-contact@0.1.0 test
> vitest run


 RUN  v5.1.2 C:/GIT/Cloud9


 Test Files  21 passed (21)
      Tests  139 passed (139)
   Start at  01:26:27
   Duration  4.83s (tests 84%, transform 8%, import 6%, worker 2%)
```

### Non vérifié

Le téléphone est émulé dans Chrome. Je n’ai pas vérifié le clavier physique, les deux écrans ni le matériel du stand sur place. Les octets RGBA décrivent les images du cache, sans mesurer la mémoire interne du pilote. Les relevés sur 30 minutes ne permettent pas d’exclure une fuite lente.

## Jalon E9.8 — Le regard éclaire, les pris restent en pierre — ouvert le 28 décembre 2026

**Dernier ajout au jeu.** Laïd a essayé et validé le prototype du superviseur, fluide sur son poste. Ensuite, gel définitif, vidéo et soumission.

**Pourquoi.** Deux manques à l'image : l'œil semblait posé devant un décor qui ne réagissait pas à lui, et la crypte était vide et identique à chaque niveau. Les statues font aussi entrer le classement dans le jeu : sur un stand, on marche parmi ceux qui sont passés avant soi.

**Références locales, hors Git :** `docs/style-ref/e98-regard-statues.patch`, `docs/style-ref/e98-prototype.html` et `docs/style-ref/e97-jauge-flamme.patch`. Les correctifs ont été écrits sur la maquette, pas sur `ad5f6f2` : les reporter à la main si besoin. Les fichiers nouveaux `statue.frag`, `sculptor.ts` et `statues.ts` se reprennent tels quels. Garder le rendu, corriger tout ce que liste la partie 4.

### 1. Flamme de la jauge

Demande de Laïd oubliée dans E9.7. La flamme de la jauge est celle de la lanterne : même dessin animé (`Flame`, `paintFlame`), même teinte, même déclin. Bleue en solo, verte en HARD, barre et secondes assorties. Barre et secondes rouges sous 8 s, sans changer la flamme.

### 2. Le regard éclaire

- Quand l'œil s'ouvre, un faisceau froid descend jusqu'au joueur et éclaire les dalles autour de lui. Le reste de la crypte s'assombrit. Montée et descente suivent l'ouverture. Actif au retour d'une coupure et à l'extinction, coupé entre deux niveaux.
- Duel : la maquette n'éclaire que le centre, ce qui est faux. Éclairer les deux couloirs de la même façon, sans avantager un joueur.
- Aucun clignotement. La feinte ne doit pas produire un éclat plus fort que dans la maquette.
- HARD : le faisceau ne doit pas annoncer le regard avant que le pivot soit visible. Garder le seuil de la maquette (ouverture de 0,35) et le vérifier image par image.

### 3. Les statues

- Solo et HARD, pas en duel. Victimes anciennes : niveau + 1, au plus 9, en groupes, en isolés, avec des vides. Placement propre à chaque niveau et toujours identique. Le passage du joueur reste libre.
- **Top 10 du jour** : chaque joueur classé est en pierre à son niveau et à sa distance exacte, avec son pseudo et la distance totale en mètres, comme le compteur. Premier en or. Pas de rang affiché. La statue suit le classement : elle disparaît si le joueur sort du top 10, si l'opérateur efface le tableau ou au changement de jour.
- Enregistrer la distance dans le résultat solo. La valider à la lecture (nombre fini, de 0 à 100). Un ancien score sans distance reste au tableau et n'a pas de statue.
- 8 poses, 9 tenues de plusieurs époques, une lanterne éteinte ou une lampe de poche par statue, en main ou tombée. Aucun personnage connu. Le regard éclaire aussi les statues.
- Les pseudos ne couvrent ni l'œil, ni le joueur, ni les textes. Vérifier quand plusieurs joueurs sont tombés au même endroit : dix au même niveau à moins de 5 m doivent rester lisibles ou s'effacer proprement.

### 4. Ce que la maquette ne règle pas

- Retirer son panneau, le choix du niveau, le faux top 10 et `window.raw`.
- **Coût.** Chaque statue est calculée par lancer de rayons en 1 040 × 1 040, deux fois. Mesurer la compilation du shader et la sculpture sur la carte graphique intégrée, démarrage à froid. Objectifs : accueil utilisable en moins de 1 s, aucune image de plus de 50 ms pendant une partie, aucune statue qui apparaît d'un coup sous les yeux du joueur. Répartir le calcul, compiler sans bloquer si le navigateur le permet, réduire la définition ou les pas si besoin. Un joueur qui lance la partie tout de suite ne doit rien remarquer.
- **Mémoire.** Trois images de 520 × 520 par statue. Garder le niveau en cours et le suivant, libérer le reste. Contrôler sur 20 niveaux.
- Refus de WebGL, contexte perdu ou échec de compilation : le jeu continue sans statues.
- Format téléphone : statues et pseudos lisibles, jauge et textes dégagés.
- La lampe de poche tenue en main était presque invisible dans une pose de la maquette. Vérifier la pose 0 avec la tenue 3.

### 5. Preuves, textes et vidéo

- Tests : distance enregistrée et validée, anciens scores, statue présente à l'arrivée au top 10 et retirée à la sortie, effacement, placement identique d'une partie à l'autre, passage libre, duel sans statue. Moteur, tirages, score et réglages identiques à `ad5f6f2`.
- Planche des 8 poses et des 9 tenues. Captures aux niveaux 1, 3, 5 et 8, œil fermé et ouvert, solo, HARD, duel, téléphone.
- Cadence avant et après, au niveau 8 avec dix joueurs classés, en marche et sous le regard, sur la carte intégrée. Signaler toute baisse de plus de 10 %.
- `npm test`, `npm run build`, tous les scripts `check-*` concernés, endurance de 30 minutes, mémoire comprise.
- README : le regard, les statues et le top 10 dans la crypte, nombre de tests. Phrases simples, sans tiret long. Il doit rester vrai qu'il n'y a ni image ni son enregistrés dans le jeu.
- `scripts/capture.mjs` : refaire toutes les prises. Ajouter `statues` (niveau 3 ou plus, trois joueurs classés visibles, marche entre eux). Pseudos de démonstration fictifs. Ranger les prises d'E9.7 dans `docs/video-raw/e97/`. Nouvelles image et GIF du README.

**Ne pas toucher** aux règles, durées, sons, scores, commandes ni à l'accueil.

Deux commits au plus, sans envoi vers GitHub. **Gel définitif à la livraison.**

## Audit E9.7 — accepté — 28 décembre 2026

**E9.7 (`1eada9e`, `ad5f6f2`) est accepté.** Moteur et README relus, 132 tests et build relancés par le superviseur sur une copie propre. La baisse de 1,94 dB des deux nouveaux sons est approuvée, tout comme le calcul de la dalle par paliers.

**Réponse sur les pas de 1 100 ms : le résultat convient, ne rien changer.** Le critère de 60 s était trop strict. Le défaut signalé par le joueur était de durer sans risque. Avec des pas de 1 100 ms, on franchit un niveau en 24,7 s, au bord de la limite, et on se fait prendre à chaque hésitation : c'est une façon de jouer, plus une faille. Remplacer le critère par : aucune partie à pas de 900 ms ou moins au-delà de 60 s, et au plus 0,5 % des parties à 1 100 ms au-delà de 15 minutes. Le script doit alors finir sans erreur.

## Livraison E9.7 — Lanterne et coupure de lumière — 28 décembre 2026

**Jeu livré localement dans `1eada9e`. Une réserve sur les pas de 1 100 ms.** J’ai appliqué `git apply --ignore-whitespace` sur `4cdae6a`, puis retiré le panneau et le choix du niveau. Le jeu commence au niveau 1. Le gel reprend. Aucun envoi vers GitHub.

### Point à arbitrer par le superviseur

La limite de 25 s par niveau fonctionne. **Elle ne garantit pas que toute partie à petits pas finira en moins de 60 s.** Le [script de simulation](scripts/simulation.mjs) signale cet écart par un code de sortie 1. Les [résultats détaillés](docs/proofs/E9.7/simulation.json) distinguent deux façons de jouer, avec 1 000 parties par combinaison de mode, de réaction (180 ou 250 ms) et de pas (350, 500, 700, 900 ou 1 100 ms). Le pas s’arrête au plus tard à la fin du repos. L’horloge avance par tranches de 25 ms.

1. Quand le joueur **attend que l’œil se détourne** avant chaque pas, les 20 000 parties finissent à 26,95 s, sursaut compris.
2. S’il **avance aussi au départ de chaque niveau**, les 16 000 essais de 350 à 900 ms donnent le même résultat. À 1 100 ms, dans chaque mode, 374 parties sur 1 000 à 180 ms de réaction et 348 sur 1 000 à 250 ms dépassent la minute. Deux parties par mode atteignent la borne de simulation de 15 minutes. Leur durée finale est inconnue.
3. [Reproduction dans Chrome](docs/proofs/E9.7/pas.json) avec [le même script](scripts/e97-steps.mjs) sur le prototype HTML et sur le build. Les 79 relevés concordent. Avec le pas initial, les lignes sont franchies à 24,675 s et 50 s. À 61 s, le joueur est à [46,4 m au niveau 3](docs/proofs/E9.7/pas-depart.png). Sans ce pas, [il perd à 87,6 m](docs/proofs/E9.7/pas-attente.png). Six pas complets de 1,1 s à 16 m/s suffisent à parcourir 105,6 m.

**Question pour Claude.** Le critère de 60 s doit-il aussi couvrir le joueur qui profite du premier repos de chaque niveau ? J’ai conservé les 25 s et les réglages approuvés.

### Vérifié

**Parties ordinaires.** Les six profils lâchent la commande à la coupure avec leur délai de réaction habituel. Aucun des 12 000 essais ne finit par extinction. L’œil prend le joueur au retour sur 273 des 19 573 coupures en solo (1,39 %) et 204 des 14 833 en HARD (1,38 %). Par profil, le taux par coupure va de 0,90 à 2,35 %. Rapportées aux parties, ces prises représentent respectivement 4,55 % et 3,40 %. À 250 ms, la médiane vaut 71,69 s en solo et 56,33 s en HARD. Le repère historique de 60 à 120 s s’applique au solo. Il reste indicatif en HARD. Sur 6 000 parties par mode, 12 en solo et 2 en HARD dépassent 180 s.

**[Captures du build](docs/proofs/E9.7/chrome.json)** dans Chrome 159.0.8154.113. Le [script](scripts/check-e97.mjs) joue depuis le niveau 1 au clavier ou par contacts tactiles émulés. Les dossiers contiennent aussi le résultat après extinction.

| Mode | Temps restant | Extinction | Coupure et retour |
| --- | --- | --- | --- |
| Solo | [25 s](docs/proofs/E9.7/solo/25.png) · [12 s](docs/proofs/E9.7/solo/12.png) · [6 s](docs/proofs/E9.7/solo/6.png) · [2 s](docs/proofs/E9.7/solo/2.png) | [0 s](docs/proofs/E9.7/solo/extinction.png) · [Résultat](docs/proofs/E9.7/solo/result.png) | [Noir](docs/proofs/E9.7/solo/blackout.png) · [Regard](docs/proofs/E9.7/solo/return.png) |
| HARD | [25 s](docs/proofs/E9.7/hard/25.png) · [12 s](docs/proofs/E9.7/hard/12.png) · [6 s](docs/proofs/E9.7/hard/6.png) · [2 s](docs/proofs/E9.7/hard/2.png) | [0 s](docs/proofs/E9.7/hard/extinction.png) · [Résultat](docs/proofs/E9.7/hard/result.png) | [Noir](docs/proofs/E9.7/hard/blackout.png) · [Regard](docs/proofs/E9.7/hard/return.png) |
| Téléphone solo | [25 s](docs/proofs/E9.7/phone-solo/25.png) · [12 s](docs/proofs/E9.7/phone-solo/12.png) · [6 s](docs/proofs/E9.7/phone-solo/6.png) · [2 s](docs/proofs/E9.7/phone-solo/2.png) | [0 s](docs/proofs/E9.7/phone-solo/extinction.png) · [Résultat](docs/proofs/E9.7/phone-solo/result.png) | [Noir](docs/proofs/E9.7/phone-solo/blackout.png) · [Regard](docs/proofs/E9.7/phone-solo/return.png) |
| Téléphone HARD | [25 s](docs/proofs/E9.7/phone-hard/25.png) · [12 s](docs/proofs/E9.7/phone-hard/12.png) · [6 s](docs/proofs/E9.7/phone-hard/6.png) · [2 s](docs/proofs/E9.7/phone-hard/2.png) | [0 s](docs/proofs/E9.7/phone-hard/extinction.png) · [Résultat](docs/proofs/E9.7/phone-hard/result.png) | [Noir](docs/proofs/E9.7/phone-hard/blackout.png) · [Regard](docs/proofs/E9.7/phone-hard/return.png) |
| Repli 2D solo | [25 s](docs/proofs/E9.7/2d-solo/25.png) · [12 s](docs/proofs/E9.7/2d-solo/12.png) · [6 s](docs/proofs/E9.7/2d-solo/6.png) · [2 s](docs/proofs/E9.7/2d-solo/2.png) | [0 s](docs/proofs/E9.7/2d-solo/extinction.png) · [Résultat](docs/proofs/E9.7/2d-solo/result.png) | [Noir](docs/proofs/E9.7/2d-solo/blackout.png) · [Regard](docs/proofs/E9.7/2d-solo/return.png) |

Le fondu de 110 ms est inclus dans la phase de 480 à 620 ms, comme dans le prototype. [Mesure des 900 images du MP4](docs/proofs/E9.7/noir.json) sur une zone de 1 600 × 570 au-dessus du joueur. Sur cette prise, la phase dure 500 ms. La luminance moyenne baisse de 48 à 1,82 sur 255. Un seul intervalle sous 2, des images 259 à 282 incluses, puis retour avec regard à l’image 283. Le grossissement mesuré est de 1,62. Le recul dépend du temps écoulé depuis la fin précise du regard. À zéro, le joueur ne peut plus avancer. Le pivot dure 250 ms depuis l’orientation courante, y compris si l’œil est déjà de face. La ligne prime à égalité.

**[Son](docs/proofs/E9.7/audio.json).** La dalle et le souffle du prototype pouvaient dépasser le sursaut en valeur efficace. J’ai réduit le gain commun de ces deux effets à 0,8 (−1,94 dB), avec les mêmes fréquences, enveloppes et écho. Le sursaut est inchangé. [Mesure Web Audio](scripts/e97-audio.mjs) à 48 kHz stéréo, 64 tirages par effet audible et par mode, après limiteur. Maximum RMS sur 4 s, puis maximum par tranches de 100 ms.

| Effet | RMS sur 4 s | RMS sur 100 ms |
| --- | ---: | ---: |
| Dalle solo | 0,04739 | 0,25069 |
| Inspiration solo | 0,04785 | 0,16303 |
| Inspiration HARD | 0,05009 | 0,17014 |
| Sursaut final | 0,05678 | 0,29404 |

La coupure HARD et l’effet de retour sans regard donnent zéro. L’écho est préparé avant la première coupure. Après `silence()`, aucun résidu des nouveaux sons dans la mesure à partir de 20 ms après l’arrêt. Le jeu continue avec une réverbération refusée dans le test 2D et lors des [trois autres refus audio](docs/proofs/E9.7/refus/erreurs-audio.json).

**Cadence en 1 920 × 1 080.** Chrome, AMD Radeon intégrée, Direct3D 11. [Mesure](scripts/e97-fps.mjs) sur le même parcours au premier niveau, sur les builds [avant](docs/proofs/E9.7/avant.json) et [après](docs/proofs/E9.7/apres.json). Une passe de 16 s par mode et version dont 2 s d’échauffement. À l’arrêt, le reflet sur les dalles est recalculé par paliers de 1 % de lumière. La flamme et l’ombre continuent à évoluer à chaque image.

| Mode | Immobile avant → après | En marche avant → après | Redessins de la pierre à l’arrêt après |
| --- | ---: | ---: | ---: |
| Solo | 143,06 → 143,19 i/s | 143,63 → 136,45 i/s | 27 sur 1 245 images |
| HARD | 142,86 → 142,86 i/s | 143,99 → 138,23 i/s | 25 sur 1 133 images |

La cadence en marche baisse de 5,0 % en solo et de 4,0 % en HARD sur ce poste. Le déplacement impose déjà de redessiner les dalles à chaque image.

**Commandes, visibilité et inactivité.** [21 contrôles de focus](docs/proofs/E9.7/focus/chrome.json), [23 contrôles du clavier HARD](docs/proofs/E9.7/keys/chrome.json), [6 contrôles sur ordinateur et 38 par format tactile](docs/proofs/E9.7/touch/tactile.json) en 360 × 640 et 844 × 390. Changement réel d’onglet pendant le noir et à 5 s de la fin. Barre, ombre, noir, positions et horloge audio figés. Retour du regard et extinction contrôlés à 1 ms près avec l’horloge du jeu pilotée. En temps réel, [résultat du solo immobile](docs/proofs/E9.7/focus/abandon.png) à 27,067 s puis accueil à 67,459 s, saisie du tag comprise dans le délai.

`check-focus.mjs` teste maintenant les 45 s d’absence visible en duel, le solo masqué et l’abandon du solo visible jusqu’à l’accueil. `endurance.mjs` attend aussi le résultat puis l’accueil. Les deux sauts de 46 s de `check-hard-keys.mjs` simulent une seule image tardive et ne font avancer le jeu que de 50 ms chacun. Aucune modification du scénario tactile.

**[Comparaison au moteur de 4cdae6a](docs/proofs/E9.7/comparaison.json).** Paramètres de l’œil identiques sur 100 niveaux. Sur 200 duels à entrées et tirages identiques, mêmes événements et mêmes états de jeu sur 189 623 avances, 508 manches et 189 prises, hors nouveaux champs solo. Mêmes résultats sur 40 000 comparaisons du score et du Nerve. Le test de pondération traverse désormais une vraie coupure avec regard et vérifie aussi les deux compteurs pendant le noir.

**[Endurance](docs/proofs/E9.7/endurance.json).** Sur le build final, `ENDURANCE_MINUTES=20` et serveur de stand local. En 21 min 08,27 s, Chrome a terminé 14 cycles comprenant chacun une partie solo, une partie HARD, un duel et un abandon jusqu’au retour à l’accueil. Les 28 cris des parties au clavier sont détectés. Aucune erreur, requête extérieure ni perte de contexte WebGL. Six contextes aux cinq relevés. Deux premiers essais ont été interrompus pour intégrer la correction du mixage puis celle du recul. Seul l’essai complet sur le build filmé est compté.

**[Vidéo et empreintes](docs/proofs/E9.7/video.json).** Douze prises de 15 s dans `docs/video-raw/`, dont `blackout` (niveau 3 avec regard) et `lantern` (jauge à zéro à l’image 659 puis résultat à l’image 776). Le [script de tournage](scripts/capture.mjs) pilote le temps et les tirages pour montrer les événements voulus. FFprobe confirme 900 images H.264 par prise en 1 920 × 1 080 à 60 i/s et une piste AAC stéréo à 48 kHz. Son décodé sur chaque prise, accueil silencieux. Contrôle visuel d’une image de chaque MP4 et des nouveaux médias du README, [image](docs/proofs/E9.7/gameplay.png) et [GIF](docs/proofs/E9.7/gameplay.gif). Les 103 243 210 octets de MP4 restent hors Git. Les dix anciennes prises sont conservées dans `docs/video-raw/e93/`. Empreintes conformes à E9.3 pour neuf prises et à E9.4 pour `board.mp4`.

**Sortie de `npm test`** (chemin local remplacé par `.`).

```text
> eye-contact@0.1.0 test
> vitest run


 RUN  v5.1.2 .


 Test Files  20 passed (20)
      Tests  132 passed (132)
   Start at  00:35:48
   Duration  5.00s (tests 90%, import 5%, transform 4%, worker 1%)
```

`npm run build` réussi avec TypeScript et Vite 8.4.1, 44 modules transformés. Les neuf fichiers reconstruits et les douze prises ont les empreintes SHA-256 du manifeste.

### Non vérifié

Pas d’essai manuel sur le matériel du stand ni sur un téléphone physique. Le tactile est émulé dans Chrome. Les simulations ne mesurent pas le comportement du public. Pas de nouvelle validation à l’oreille par Laïd après la réduction de gain. Aucun test de cette version en ligne.

## Jalon E9.7 — 25 secondes par niveau et coupure de lumière — ouvert le 28 décembre 2026

**Le gel est levé par Laïd pour ce jalon.** Il remplace la version du 27 décembre, qui n'a pas été commencée. Laïd a essayé le prototype du superviseur et tranché chaque point ci-dessous.

**Pourquoi.** Un joueur a remarqué qu'on peut durer sans fin. C'est exact : avancer un petit instant à chaque fois que l'œil se détourne, puis s'arrêter, n'est jamais puni. Sur 200 parties simulées en solo avec des pas de 350 ms, toutes sont encore en vie après 15 min, avec un score médian de 9 650, contre 8 700 pour un joueur prudent à 250 ms de réaction. Nos profils ne jouaient pas ainsi. La coupure de lumière répond à un autre retour : les niveaux se ressemblent et le jeu surprend peu.

**Référence locale, hors Git :** `docs/style-ref/e97-prototype.patch`, à appliquer sur `4cdae6a`, et `docs/style-ref/e97-prototype.html` pour l'essayer. C'est une maquette : reprendre son comportement et son rendu, pas forcément son code.

### 1. La lanterne donne le temps

- Solo et HARD, clavier et tactile : **25 s par niveau**, remises à neuf à chaque niveau. Le temps ne s'écoule que pendant `play` et s'arrête page masquée. Le duel ne change pas.
- À zéro, la lanterne s'éteint, l'œil se retourne en 250 ms et prend le joueur, même immobile. Ensuite, la prise habituelle. Franchir la ligne au même instant l'emporte.
- **Jauge** dans le HUD, entre le niveau et la distance : flamme dessinée, barre, secondes entières. Rouge sous 8 s. Présente en HARD et sur téléphone, absente en duel.
- La lumière de la lanterne (flamme, halo, cape, tache au sol, reflet, brume) baisse dès le début du niveau et l'ombre gagne les bords. L'œil reste toujours lisible. Vacillement doux et irrégulier dans les 5 dernières secondes. Repli 2D compris.
- Solo normal, sous 8 s : `Your light is fading. Hurry!`. Aucun texte en jeu en HARD. Résultat des deux modes : le détail commence par `Your light went out · ` si la lanterne s'est éteinte.

### 2. La coupure de lumière

- Solo et HARD, jamais en duel. **Première coupure garantie au niveau 3, trois au plus aux niveaux multiples de 5, une fois sur deux aux autres à partir du 4.** Jamais sur le premier repos d'un niveau. Tirages et durées comme dans la maquette.
- Pendant un repos de l'œil, sans annonce par les veines, la crypte s'éteint en 110 ms. Le noir dure 480 à 620 ms, seule la lanterne éclaire. On ne peut pas être pris dans le noir. Le mot d'état et le message disparaissent.
- Au retour, 72 % du temps, l'œil regarde le joueur, **1,62 fois plus gros**, avec le délai de grâce normal du niveau, puis recule. Sinon, rien n'a bougé.
- **Un seul noir franc, jamais de clignotement.** Au moins une seconde entre deux coupures.
- Le temps passé dans le noir ne compte pas dans le Nerve.
- **Sons.** En solo, une dalle de pierre retombe au loin. En HARD, le vent se tait et rien d'autre. Au retour avec le regard, une grande inspiration toute proche, dans les deux modes. Rien si l'œil n'a pas bougé. Le vent revient ensuite. Reprendre les réglages de la maquette, choisis à l'oreille par Laïd. Aucun de ces sons ne dépasse le sursaut final (contrôler la valeur efficace).

### 3. Ce que la maquette ne règle pas

- Son panneau « Prototype » et le choix du niveau de départ ne doivent pas entrer dans le jeu.
- L'écho et les bruits sont calculés à la première coupure : les préparer avant, pour éviter un à-coup. Un refus audio du navigateur ne doit pas arrêter la partie. `silence()` doit aussi couper ces sons au retour à l'accueil.
- Le recul de l'œil dépend du nombre d'images : le calculer sur le temps.
- La crypte est redessinée à chaque image tant que la lumière baisse. Mesurer la cadence joueur immobile et en marche, et la comparer à la version actuelle. Limiter les redessins si elle baisse.
- `tests/nerve.test.ts` échoue avec la maquette, qui consomme des tirages en plus. Adapter le test sans affaiblir ce qu'il vérifie.

### 4. Simulation, textes et vidéo

- `scripts/simulation.mjs` : ajouter les joueurs à petits pas (350, 500, 700, 900 et 1 100 ms, réactions de 180 et 250 ms) et le comportement « lâche quand la lumière saute ». Critères : aucune partie à petits pas au-delà de 60 s, moins de 0,5 % des parties normales éteintes, moins de 5 % de prises par coupure pour un joueur averti. Le superviseur obtient 27 s, 0 % et 1 à 3 %.
- README : règles dans « How to play », nombre de tests, chiffres de la nouvelle simulation, son, et retour automatique. En solo, une partie abandonnée se termine maintenant par la lanterne, puis le résultat revient à l'accueil. Phrases simples, sans tiret long.
- `scripts/capture.mjs` : la jauge change l'image du jeu, donc toutes les prises sont à refaire. Ajouter `blackout` (coupure avec regard, solo) et `lantern` (fin de la lumière). Même format, sorties dans `docs/video-raw/`. Garder les anciennes dans `docs/video-raw/e93/`.
- Remplacer dans le README l'image et le GIF de jeu par les nouveaux.

**Ne pas toucher** aux réglages existants de l'œil, à la vitesse, au calcul du score, au duel, au sursaut final ni à l'accueil.

**Preuves attendues**

- Tests : temps, remise à neuf, priorité de la ligne, extinction immobile et en marche, répartition des coupures par niveau, absence en duel, impossibilité d'être pris dans le noir, noir hors Nerve.
- Captures sur le build à 25, 12, 6 et 2 s, extinction, noir, retour avec regard. Solo, HARD et téléphone.
- Dans Chrome : partie immobile jusqu'à l'accueil, page masquée pendant le noir et à 5 s de la fin, reprise exacte. Mesure des sons.
- `npm test`, `npm run build`, `check-touch.mjs`, `check-hard-keys.mjs`, `check-focus.mjs`. Si un script laissait un joueur immobile plus de 25 s, l'adapter et le dire.
- Endurance de 20 minutes au moins, solo, HARD et duel, sans erreur ni perte de contexte.

Deux commits au plus (jeu, puis captures et textes), sans envoi vers GitHub. Le gel reprend dès la livraison.

## Audit E9.6 — accepté, le gel reprend — 27 décembre 2026

**E9.6 (`7cedbd0`) est accepté.** Différences relues, 117 tests et build relancés par le superviseur sur une copie propre. La partie survit au changement de fenêtre dans tous les modes, le jeu et le son s'arrêtent page masquée, le retour à l'accueil après 45 s reste en place. À rejouer en ligne après l'envoi par Laïd.

README passé à 117 tests. `AI_SHOWCASE.md` ne présente plus la correction du HARD comme la dernière. Aucun jalon ouvert pour Codex.

## Livraison E9.6 — Partie conservée au changement de fenêtre — 27 décembre 2026

Perdre le focus relâche les touches et le contact tactile. La partie reste ouverte. Si la page est masquée, le jeu et le son s’arrêtent ensemble. Le minuteur du stand continue de tourner. Seul le paragraphe « Losing focus » a changé dans le README. Le gel reprend.

### Vérifié

**[18 contrôles dans Chrome 159.0.8154.113](docs/proofs/E9.6/chrome.json)** sur le build local avec [le script de recette](scripts/check-focus.mjs). Profil isolé, aucune erreur de page et aucune requête extérieure du jeu. Chrome a produit les événements de focus et de visibilité en passant à une autre fenêtre ou à un autre onglet. Le script pilote le clavier, la souris et les contacts tactiles par Playwright et CDP. Il contrôle l’horloge du jeu et les tirages pour comparer les états à la milliseconde près. Les essais d’inactivité utilisent les horloges natives.

1. **Fenêtre visible.** En solo, en HARD avec H et Espace et en [duel avec A et L](docs/proofs/E9.6/duel.png), les joueurs restent à 4 m au premier niveau ou à la première manche pendant que l’œil commence à s’ouvrir. Le clic de retour sur la scène et les répétitions ne font avancer personne et ne déclenchent pas le mode tactile. Un nouvel appui fait repartir chaque joueur. Même vérification en relâchant les touches dans l’autre fenêtre, sans événement de relâchement reçu par le jeu.
2. **Onglet masqué plus de 10 s réelles.** Dans les trois modes au clavier, le pivot reprend à 29,60 m. L’œil est encore en train de tourner après 339 ms de jeu et [entièrement ouvert à 340 ms](docs/proofs/E9.6/retour.png). En solo tactile, le personnage reste à 4 m après 10 s d’absence, puis repart au contact suivant. Même contrôle en HARD tactile sur une absence courte.
3. **Son.** Le gain de sortie tombe à zéro et le contexte Web Audio passe à `suspended`. Son horloge reste fixe entre les deux relevés. Le champ `peak` conserve le dernier tampon avant suspension. Au retour, le signal reprend, sauf si le joueur avait coupé le son. Vérifié aussi pendant le cri et entre deux niveaux.
4. **Transitions.** Après le [sursaut interrompu](docs/proofs/E9.6/sursaut.png), le résultat apparaît au terme prévu. La [saisie conserve EY et le focus](docs/proofs/E9.6/saisie.png), puis E et Entrée enregistrent EYE. Après [la fin du niveau 1](docs/proofs/E9.6/niveau.png), le niveau 2 commence à 0 m. Échap et le rechargement ramènent à l’accueil.
5. **Inactivité.** Après 46 s réelles dans chaque cas, l’accueil est déjà affiché avant de reprendre le focus, page visible puis masquée. Le dernier résultat et le classement sont inchangés. Un test unitaire vérifie aussi qu’une répétition au retour pendant le décompte ne repousse pas l’échéance de 45 s.

Les scripts existants ont tourné dans un dossier temporaire sur une copie de `dist` pour préserver les preuves précédentes. `check-hard-keys.mjs` réussit ses 23 contrôles et `check-touch.mjs` ses 6 contrôles sur ordinateur et 38 par format tactile émulé (360 × 640 et 844 × 390).

**Sortie de `npm test`** (chemin local remplacé par `.`).

```text
> eye-contact@0.1.0 test
> vitest run


 RUN  v5.1.2 .


 Test Files  19 passed (19)
      Tests  117 passed (117)
   Start at  18:28:10
   Duration  4.57s (tests 86%, transform 7%, import 5%, worker 2%)
```

`npm run build` réussi après les essais (TypeScript et Vite 8.4.1, 44 modules). Les neuf fichiers produits ont les mêmes empreintes SHA-256 que ceux du build testé.

### Non vérifié

Pas d’essai manuel au clavier physique, sur écran tactile réel ou sur le matériel du stand. Le contrôle audio porte sur la sortie Web Audio de Chrome. Aucun envoi vers GitHub ni essai en ligne.

## Jalon E9.6 — Changer de fenêtre ne fait plus perdre la partie — ouvert le 27 décembre 2026

**Exception au gel accordée par Laïd.** Une joueuse a changé de fenêtre en pleine partie et le jeu est revenu à l'accueil. C'est le comportement prévu au clavier (`leavePlay` dans `src/main.ts`). Il convient au stand, mais un juge qui joue chez lui perd sa partie sans explication au premier changement de fenêtre.

**À faire**

1. En solo, en HARD et en duel, au clavier comme au doigt, perdre le focus ou masquer la page **relâche les commandes et garde la partie**. C'est déjà la règle du solo tactile. Au retour, un nouvel appui fait repartir le joueur.
2. Page visible sans focus : la partie continue, personnages immobiles. Page masquée : le temps du jeu reste arrêté, comme aujourd'hui dans `tick`, et reprend sans saut.
3. **Son.** `home()` coupait le vent au départ. Ce n'est plus le cas si la partie reste ouverte : tous les sons doivent se taire quand la page est masquée, puis reprendre au retour si le jeu n'est pas en sourdine. Contrôler aussi le solo tactile, qui passe déjà par ce chemin.
4. Le retour à l'accueil après 45 s sans action reste en place, page visible ou masquée. Perdre ou retrouver le focus ne compte pas comme une action. Échap et le rechargement ne changent pas.
5. README : corriger seulement le paragraphe « Losing focus during keyboard play… ». Phrases simples, sans tiret long.

**Ne pas toucher** aux règles, réglages, scores, textes affichés dans le jeu, images ni au timbre des sons. Pas de touche pause, pas de message ajouté.

**Preuves attendues, sur le build dans Chrome**

- Pour chaque mode : touche tenue, perte de focus, le joueur s'arrête et la partie reste au même niveau et à la même distance. Au retour, la répétition d'une touche restée enfoncée ne fait pas avancer, un nouvel appui oui.
- Touche relâchée pendant l'absence : aucune touche bloquée au retour. À vérifier aussi en HARD avec H et Espace, et en duel pour les deux joueurs.
- Page masquée 10 s puis retour : même distance, même état de l'œil, silence pendant l'absence.
- Départ pendant le sursaut, entre deux niveaux et pendant la saisie des trois lettres : pas d'erreur, écran correct au retour.
- Absence de plus de 45 s, page visible puis masquée : accueil, sans score enregistré.
- Un clic de souris pour revenir dans la fenêtre ne lance rien et ne passe pas en mode tactile.
- `npm test`, `npm run build` et les scripts `check-touch.mjs` et `check-hard-keys.mjs` réussis.

Une vraie perte de focus se produit en ouvrant une seconde fenêtre ou un second onglet. Si un essai simule l'événement, l'écrire dans la livraison.

Un seul commit, sans envoi vers GitHub. Le gel reprend dès la livraison.

## Audit E9.5 — accepté, le gel reprend — 27 décembre 2026

**E9.5 (`880ffdc`) est accepté.** Différences relues et tests relancés par le superviseur sur une copie propre : 114 réussis, build réussi. H et la barre espace comptent pour un seul appui, le blocage tient jusqu'au dernier relâchement, règles et scores inchangés. À rejouer en ligne après l'envoi par Laïd.

Vidéo publiée : https://youtu.be/KNY4C4vWf7U, publique, 72 s, 1080p60. Elle annonce 109 tests, chiffre exact au tournage. Le README passe à 114 et reçoit le lien. Aucun jalon ouvert pour Codex.

## Livraison E9.5 — H et Espace en HARD — 27 décembre 2026

### Vérifié

**Commandes.** À l’accueil, H lance le HARD et Espace le solo normal. Quand le bouton « HARD solo » a le focus, Entrée reste à l’accueil et Espace lance le solo normal. Le clic lance toujours le HARD. En partie, le déplacement, l’animation de marche et le minuteur d’inactivité reconnaissent H et Espace comme une seule commande. Seule la ligne « HARD solo » du README a changé.

**[23 contrôles dans Chrome 159](docs/proofs/E9.5/chrome.json)** avec [le script de recette](scripts/check-hard-keys.mjs), sur le build local en 1 280 × 720, profil isolé et horloge contrôlée. Aucune erreur de page ni requête extérieure.

1. Après 4 m avec H puis un arrêt, [Espace fait reprendre la marche](docs/proofs/E9.5/reprise.png). Le joueur parcourt 4 m en 250 ms avec chaque touche seule, les deux ensemble ou celle qui reste enfoncée.
2. Après un clic sur HARD, Espace fait parcourir 8 m en 500 ms. L’appui fonctionne aussi avec un événement envoyé directement au bouton. Un saut d’horloge de 46 s conserve la partie sous Espace. Après relâchement, le même saut ramène à l’accueil.
3. Après la prise sous Espace, [le résultat reste affiché](docs/proofs/E9.5/resultat.png) pendant les répétitions, y compris après validation du tag. Relâcher Espace ne quitte pas le résultat. Un nouvel appui ramène à l’accueil.
4. En solo normal, H ne déplace pas le joueur. En duel, A et L commandent chacun leur joueur, H et Espace ne déplacent personne. Le script existant `check-touch.mjs` passe aussi, avec 6 contrôles de mouvement sur ordinateur et 38 par format tactile émulé (360 × 640 et 844 × 390).

**Blocage.** Seul le duel bloque normalement un joueur après une prise. Les tests de `tests/hard.test.ts` imposent donc cet état en HARD et vérifient les deux ordres de relâchement. Le joueur reste bloqué jusqu’au dernier relâchement, puis repart au prochain appui.

**Tests et build.** Sortie de `npm test` (chemin local remplacé par `.`).

```text
> eye-contact@0.1.0 test
> vitest run


 RUN  v5.1.2 .


 Test Files  19 passed (19)
      Tests  114 passed (114)
   Start at  00:06:13
   Duration  5.41s (tests 91%, import 4%, transform 3%, worker 1%)
```

`npm run build` réussi. Les neuf fichiers de `dist` ont les mêmes empreintes SHA-256 que ceux essayés dans Chrome.

### Non vérifié

Les essais dans Chrome ont été automatisés sans interface graphique. Aucun essai manuel sur le matériel du stand ni sur écran tactile physique. Le gel reprend à la livraison.

## Jalon E9.5 — En HARD, la barre espace fait aussi avancer — ouvert le 26 décembre 2026

**Exception au gel accordée par Laïd.** Constat du superviseur sur la version en ligne (`eb1d960`) : on lance le HARD avec H, puis on reprend la barre espace comme en solo, et le personnage reste sur place. Aucun texte à l'écran n'explique pourquoi. Un juge peut croire le jeu cassé.

**À faire**

1. En HARD, **H et la barre espace** font avancer. H reste la seule touche qui lance le HARD depuis l'accueil, et la barre espace seule lance toujours le solo normal.
2. Les deux touches comptent pour un seul appui. Tenir les deux ne va pas plus vite. Relâcher l'une en gardant l'autre continue d'avancer. Un joueur bloqué ne repart qu'une fois **les deux** relâchées.
3. Le lancement par un clic de souris sur « HARD solo » doit aussi répondre à la barre espace. Attention au retour anticipé quand la cible est un bouton.
4. Le minuteur d'inactivité considère l'appui sur la barre espace comme une présence, comme pour H.
5. README : ligne « HARD solo », indiquer que H lance la partie et que H ou la barre espace fait avancer. Rien d'autre dans le README.

**Ne pas toucher** aux règles, réglages, scores, textes affichés dans le jeu, images, sons, solo normal, duel et tactile. Pas de message d'aide ajouté en HARD.

**Preuves attendues**

- Tests ajoutés pour les points 1 et 2. Le test actuel de `tests/hard.test.ts` qui vérifie que la barre espace n'avance pas en HARD est à remplacer, car la règle change.
- Essai du build dans Chrome : H puis barre espace, clic souris puis barre espace, les deux touches ensemble, prise par l'œil avec la barre espace puis écran de résultat (rester appuyé ne doit ni renvoyer à l'accueil ni lancer une partie), solo et duel inchangés.
- `npm test` et `npm run build` réussis.

Un seul commit, sans envoi vers GitHub. Le gel reprend dès la livraison.

## Audit E9.4 — le jeu est clos, place à la soumission — 26 décembre 2026

**E9.4 (`844ff7b`, `71801e9`) est accepté.** 328 signalements de WebStorm triés, 8 corrigés, jeu identique au pixel sur dix captures. Classement de stand dans la crypte, top 10 lisible. 109 tests, 28 cycles à deux fenêtres sans erreur. **Le gel reprend**, avec les seules exceptions prévues en E9.3.

Premier montage de la vidéo réalisé par le superviseur à partir des prises d'E9.3 et d'E9.4 : 71,75 s, 1080p à 60 images/s, textes à l'écran, sons du jeu. En attente de l'avis de Laïd. Aucun jalon ouvert pour Codex.

## Livraison E9.4 — Inspection WebStorm et classement dans la crypte — 26 décembre 2026

### Vérifié

**1. Relecture dans WebStorm, commit `844ff7b`.** Cette session Codex a été ouverte depuis WebStorm. Le dossier d’export annoncé était absent. J’ai donc lancé l’inspection en ligne de commande avec WebStorm 2026.3.2, profil Project Default, sur une copie isolée de `fedc383`. Les 89 fichiers de `src`, `tests` et `scripts` figurent dans le journal d’analyse. L’export brut reste dans `docs/style-ref/inspection/webstorm-cli/`, hors Git.

Le [tri par type et par ligne](docs/jetbrains/inspection.md) couvre les 328 signalements, dont 8 corrigés, 291 faux positifs et 29 sans intérêt pour ce jalon. Dans le jeu, seul le sélecteur inutilisé `.lane-tag` a été retiré à cette étape. Les autres corrections concernent la recette et les tests. La seconde inspection, après intégration du classement, confirme la disparition des huit signalements et relève huit nouveaux faux positifs CSS, détaillés dans le rapport. Aucun changement de règle, de réglage, de shader ou de son.

**[Dix comparaisons à temps égal](docs/proofs/E9.4/captures.json).** Sur GeForce RTX 5070 Ti, Chrome 159 en 1 920 × 1 080, WebGL D3D11 et Canvas 2D logiciel, les PNG [avant](docs/proofs/E9.4/avant/) et [après](docs/proofs/E9.4/apres/) sont identiques octet pour octet. Même résultat sur le build final avec le nouveau classement. Accueil, solo, retournement, regard, duel, HARD, peur et résultat, graine 1643, horloge à 60 Hz. Sur quatre autres essais, de 7 à 19 pixels sur les dix paires différaient d’une unité sur 255. Les 27 contrôles d’inactivité et la comparaison de l’habit avec `check-outfit.mjs --e83` passent.

**2. Classement de stand, commit séparé avec l’accord de Laïd.** Même crypte, même brume figée à l’instant zéro et même police Archivo Black qu’au résultat. Le décor est dessiné au chargement et au redimensionnement. Pas de boucle d’animation. « Be the first to play » accueille la file. Le format des données, les colonnes, l’ordre des scores, le dernier résultat et les mécanismes d’actualisation restent inchangés.

[Invitation](docs/proofs/E9.4/board-vide.png) · [Premier score](docs/proofs/E9.4/board-premier.png) · [Top 10](docs/proofs/E9.4/board-top10.png) · [Dernier duel](docs/proofs/E9.4/board-duel.png). Ces captures utilisent des résultats de démonstration dans un profil isolé. En 1080p, dix lignes de 78,83 px, caractères de 40,7 px, dernière ligne terminée à 1 040 px. [Contraste minimal de 6,00 pour 1](docs/proofs/E9.4/contraste.json) sur les quatre écrans, par comparaison de la couleur du texte au pixel le plus clair sous chaque rectangle de texte. Aucun débordement de page dans les sept formats testés, de 320 × 568 à 1 920 × 1 080.

**[Essai hors ligne à deux fenêtres](docs/proofs/E9.4/endurance.json).** Durée réelle de 1 239,21 s, de 18 h 57 min 11 s à 19 h 17 min 51 s UTC. Serveur local de stand, Chrome 159 sans interface graphique, deux fenêtres distinctes de 1 920 × 1 080 vérifiées par le protocole de Chrome, AMD Radeon D3D11. Les 28 cycles au clavier ont produit 28 solos, 28 HARD, 28 duels, 28 tags et 112 événements de stockage. Comparaison des lignes et du dernier résultat entre les deux fenêtres. Zéro erreur, zéro requête extérieure, aucune perte de contexte détectée. Le classement reste à deux appels de dessin WebGL au total pendant tout l’essai.

Cadence médiane du globe, en dessins par seconde. Chaque mesure dure cinq secondes par situation.

| Situation | Avant, jeu seul (3) | Deux fenêtres (28) | Après, jeu seul (3) |
| --- | ---: | ---: | ---: |
| Accueil | 143,91 | 144,01 | 143,89 |
| Solo immobile | 143,98 | 144,00 | 143,94 |

Aucune baisse de la médiane. Au quatrième cycle, un relevé solo descend à 115,43. Les 27 autres dépassent 143. Le tournage et d’autres contrôles ont eu lieu pendant une partie de l’essai. La cause de la baisse ponctuelle n’est pas établie.

**[Commandes et stockage](docs/proofs/E9.4/stand.json).** En WebGL puis en forçant le repli 2D, entrée et sortie du plein écran par F, lecture d’un ancien score sans Nerve, effacement confirmé au clavier, passage simulé à minuit et conservation de la veille. Le contrôle des badges HARD passe, ainsi que l’essai du build sous `/eye-contact/`.

**[Vidéo](docs/proofs/E9.4/video.json).** Seule `docs/video-raw/board.mp4` a été remplacée, hors Git. FFprobe confirme 900 images H.264 en 1 920 × 1 080 à 60 images/s, soit 15 s, AAC stéréo à 48 kHz. Images décodées contrôlées à 2, 8 et 13 s, avec successivement l’invitation, 38 points puis EYE en tête. Empreintes inchangées pour les neuf autres MP4 et les trois WAV. La reconstruction finale par `npm run build` retrouve les neuf fichiers du build filmé avec les mêmes empreintes.

**Tests.** `npm test` réussit avant les corrections, après celles-ci et sur la livraison finale. Dernière sortie, chemin du poste remplacé par `.`.

```text
> eye-contact@0.1.0 test
> vitest run


 RUN  v5.1.2 .


 Test Files  19 passed (19)
      Tests  109 passed (109)
   Start at  20:18:36
   Duration  5.06s (tests 91%, import 4%, transform 3%, worker 2%)
```

### Non vérifié

La lisibilité à trois mètres sur les écrans physiques du stand reste à confirmer par Laïd. Les mesures de cadence portent sur les dessins du globe dans Chrome, sans mesure de la fréquence réellement affichée par les moniteurs.

## Audit E9.3 — ouverture d'E9.4 : relecture du code dans WebStorm et classement de stand — 26 décembre 2026

**E9.3 (`a7c100f`, `fedc383`) est accepté.** HARD sans aucun avertissement, dix prises conformes (contrôlées par le superviseur sur planches d'images), README à jour, deux heures et 91 cycles sans erreur. 109 tests.

**E9.4 se réalise dans une session Codex ouverte depuis WebStorm**, et l'agent le note dans son compte rendu. L'usage des outils JetBrains est le premier critère de notation : ce qui est écrit doit avoir eu lieu.

### E9.4 — à livrer, et rien d'autre

1. **Relecture à partir de l'inspection de WebStorm.** Laïd lance *Inspect Code* sur `src`, `tests` et `scripts`, puis exporte le résultat dans `docs/style-ref/inspection/` (non versionné, il contient des chemins).
   - Trier chaque signalement : corrigé, faux positif ou sans intérêt, avec une raison courte. Tableau de synthèse par type, sans chemin de poste, dans `docs/jetbrains/inspection.md`.
   - Corriger les vrais défauts et le code mort. **Aucun changement de comportement, d'image, de son ou de réglage.** Le prouver : tests, et captures identiques avant et après aux mêmes instants.
2. **`board.html`, commit séparé, sous réserve de l'accord de Laïd** car c'est une exception au gel. Le second écran, vu par toute la file, a gardé l'ancien fond noir uni, avec du vide sur la moitié basse. Reprendre la crypte sombre et brumeuse de l'écran de score, la même typographie, et un top 10 qui occupe la hauteur de l'écran, lisible à 3 m en 1080p. « Waiting for a game » devient une invitation à jouer. Contenu, mise à jour en direct et stockage inchangés. Contraste d'au moins 4,5:1, cadence du jeu inchangée avec les deux fenêtres ouvertes. Refaire `board.mp4` seulement.

Preuves : `inspection.md`, captures, `npm test`, essai de 20 minutes avec les deux fenêtres. Commit, puis arrêt.

## Livraison E9.3 — HARD sans avertissement et clôture — 26 décembre 2026

### Vérifié

**HARD, commit séparé `a7c100f`.** Le rendu envoie zéro à l’animation des vaisseaux et au frisson. Le dessin des veines et la respiration du globe subsistent. Aucun changement dans le moteur, le son, les durées, les tirages, la tolérance ou le multiplicateur ×1,5. Les [tests](tests/hard.test.ts) couvrent les vrais et faux indices aux niveaux 1 à 10 et 100, ainsi que l’indice qui commence pendant le retour d’une feinte.

Dans Chrome, à temps égal avant deux pivots déclenchés à 1 200 et 1 800 ms, les [59 comparaisons espacées de 20 ms](docs/proofs/E9.3/hard.json) donnent les mêmes paramètres de rotation, de pupille et d’aspect du globe. Aucun éclairage lié au pivot dans le shader. Indice nul et aucun oscillateur d’avertissement en HARD. En solo normal et en duel, le pic vaut 0,976 et les trois fréquences mesurées sont 76, 46 et 104 Hz. Sur les 513 images de dos de la prise HARD, l’écart maximal entre l’inclinaison et la respiration seule vaut 3,72 × 10⁻⁹ rad.

**[Simulation](docs/proofs/E9.3/simulation.json).** Avec `node scripts/simulation.mjs`, 1 000 parties par profil et par mode, tirages appariés, pas de 25 ms. Durées médianes en secondes.

| Réaction | Prudent solo | Prudent HARD | Audacieux solo et HARD |
| --- | ---: | ---: | ---: |
| 180 ms | 119,40 | 90,95 | 58,29 |
| 250 ms | 98,33 | 73,92 | 47,19 |
| 350 ms | 90,51 | 58,51 | 26,40 |

Les trois seuils historiques du solo normal sont respectés. À 250 ms, les deux styles réunis donnent 67,40 s en solo et **51,16 s en HARD**, sous le repère de 60 s du solo normal. Au-delà de 180 s, on compte 2 parties sur 6 000 en solo et 0 sur 6 000 en HARD. Aucun rééquilibrage.

**[Dix prises sur la version finale](docs/proofs/E9.3/video.json).** `idle.mp4`, `solo.mp4`, `turn.mp4`, `feint.mp4`, `caught.mp4`, `hard.mp4`, `duel.mp4`, `long-stare.mp4`, `board.mp4` et `score.mp4` sont dans `docs/video-raw/`, hors Git. Total de 80 050 389 octets. Vérification des empreintes SHA-256 des dix MP4 et des huit fichiers du build. Chaque prise a 900 images H.264 en 1 920 × 1 080 à 60 images/s, soit 15 s, avec une piste AAC stéréo à 48 kHz. L’accueil est silencieux. Les neuf autres prises utilisent le son du jeu avec le vent. Les trois WAV d’E9.2 bis sont inchangés.

Contrôle sur images décodées et événements du jeu. À 3 s, la lanterne HARD est verte (RVB moyen 141, 223, 150). Le long regard dure 4,07 s au niveau 4. Dans `score`, le résultat apparaît à 4 s, suivi des lettres E, Y, E puis d’Entrée à 8,25 s. Le classement affiche EYE en tête avec 1 537 points, niveau 2, Nerve 100 %. Dans `board`, le dernier résultat puis le tag apparaissent dans la seconde fenêtre.

**[README](README.md).** Nouvelle [capture à 60 m](docs/proofs/E9.3/gameplay.png) et nouveau [GIF de cinq secondes](docs/proofs/E9.3/gameplay.gif). Texte anglais et liens vers le jeu et le classement à jour. « JetBrains tools » et « AI-assisted workflow » restent vides.

### Endurance de deux heures

Le [rapport final](docs/proofs/E9.3/endurance.json) couvre **7 259,28 s sur le chronomètre du test**, du 26 décembre à 16 h 20 min 11 s à 18 h 21 min 08 s UTC. Chrome 159, AMD Radeon Graphics, D3D11, 1 920 × 1 080, serveur de stand local, accès extérieurs bloqués. Même module `index-DZe5ubX7.js` que pour les vidéos. Le tournage a continué pendant les quinze premières minutes. Les deux scripts de mesure se sont terminés avec le code 0.

- **91 cycles complets**, chacun avec un solo, un HARD, un duel et un retour automatique par inactivité. Zéro erreur, zéro requête extérieure, six contextes WebGL créés, aucune perte.
- **Cadence.** Neuf relevés de cinq secondes par situation, après cinq cycles puis environ tous les quarts d’heure. Le nombre de dessins du globe par seconde va de 131,16 à 144,02 à l’accueil et de 130,51 à 144,16 en solo immobile. Dernier relevé à 143,98 et 143,95 respectivement.
- **Son.** À chaque relevé, une seule sortie active à 48 kHz, silence à l’accueil, signal en solo et vent seul en HARD immobile (crêtes de 0,018 à 0,070). Les 91 cris solo et les 91 cris HARD sont détectés, avec des crêtes de 0,647 à 0,681. Un essai préalable par prélèvement unique avait manqué un cri sur quatre, sans cause établie. Le test complet a repris de zéro sur le même build avec une mesure toutes les 20 ms pendant toute la peur.
- **Mémoire JavaScript.** Après collecte, le tas passe de 3,616 à 3,764 Mio. Les buffers restent à 4,394 Mio. Un document, 62 écouteurs, 423 puis 442 nœuds, ce dernier nombre stable depuis le troisième relevé.
- **[Mémoire des processus](docs/proofs/E9.3/memoire-processus.json).** 124 relevés espacés d’environ 55 s, de 16 h 27 min 19 s à 18 h 20 min 20 s UTC. La mémoire privée de l’arbre Chrome passe de 748,07 à 686,41 Mio, avec un maximum de 944,77 Mio. Celle des processus de rendu passe de 138,30 à 156,40 Mio, avec un maximum de 170,32 Mio. Par groupes successifs de 31 mesures, ses médianes sont 142,30, 154,89, 143,43 et 154,43 Mio. Le suivi des processus commence 7 min 08 s après le lancement. Ces mesures ne suffisent pas à exclure une fuite lente.

### Vérifications avant le gel

**[Relecture du dépôt](docs/proofs/E9.3/public-audit.json).** Sur les 475 fichiers de la livraison, aucun secret, chemin de poste, nom de famille personnel ou renseignement sur un enfant repéré après nettoyage du journal. Recherche par motifs, relecture des textes et métadonnées, reconnaissance de texte et contrôle d’images extraites des animations. Licence MIT du code et SIL OFL 1.1 d’Archivo Black présentes. Toutes les cibles Markdown locales existent. Les sept liens HTTP distincts ont répondu 200. Un ancien lien bloqué par une vérification humaine a été retiré du journal. `docs/style-ref/`, `docs/video-raw/` et les réglages personnels restent exclus.

Le build de stand et le build sous `/eye-contact/` ont été essayés dans Chrome, avec les requêtes extérieures bloquées. Dans les deux cas, partie HARD au clavier, enregistrement de CHK, lecture dans la seconde fenêtre puis effacement confirmé. Le site en ligne répond avec une version antérieure. Aucun envoi sur GitHub.

**WebStorm.** Les quatre fichiers partagés sous `.idea/` ne contiennent que des réglages de projet et des chemins relatifs aux variables de l’IDE. La [nouvelle exécution dans WebStorm](docs/jetbrains/webstorm-e93.jpg) donne 109 tests réussis, code 0. La session de travail E9.3 s’est déroulée dans Codex Desktop. Les deux captures fournies montrent [une exécution antérieure de 75 tests](docs/jetbrains/webstorm-tests-public.png) et [une session Codex dans WebStorm](docs/jetbrains/webstorm-codex-session-public.png). Sur leurs copies, trois rectangles noirs opaques masquent les chemins. La comparaison pixel par pixel confirme zéro modification à l’extérieur. Les originaux restent intacts et hors Git.

**Tests.** `npm run build` et `npm test` terminés avec le code 0. Sortie de la dernière exécution, chemin du poste remplacé par `.`.

```text
> eye-contact@0.1.0 test
> vitest run


 RUN  v5.1.2 .


 Test Files  19 passed (19)
      Tests  109 passed (109)
   Start at  19:15:31
   Duration  4.82s (tests 83%, import 8%, transform 6%, worker 4%)
```

### Non vérifié

Pas de validation sur le matériel du stand, un téléphone physique ou les haut-parleurs de Laïd. Les dix vidéos ont été contrôlées sur des images clés et par mesure numérique, sans visionnage intégral en temps réel. Aucun nouvel essai avec des joueurs. Le contrôle de confidentialité porte sur les fichiers de cette livraison. L’historique Git n’a pas été réécrit et peut encore contenir d’anciennes mentions.

### Gel graphique et sonore

Image et son figés sur la version de jeu `a7c100f`. Seuls un défaut bloquant ou des essais avec des joueurs justifiant de revoir la séquence de peur pourront rouvrir ce périmètre.

## Audit E9.2 bis — E9.3, clôture, à lancer seulement avec l'accord de Laïd — 26 décembre 2026

**E9.2 bis (`9b2838a`) est accepté.** Vent à −37 dBFS avec de vraies rafales, un tiers de son énergie dans le médium, une seule ligne de retour, et une panne audio ne fige plus le jeu. 107 tests. Le superviseur a mesuré les extraits ; l'écoute revient à Laïd.

### En tête d'E9.3, commit séparé — HARD sans indice des vaisseaux

Proposition de Laïd, arbitrée favorablement par le superviseur. En HARD, l'œil ne prévient plus : **ni battement des vaisseaux, ni frisson**, vrais ou faux. Le joueur ne se fie plus qu'au retournement lui-même.

- Changement de **rendu seulement** : l'indice transmis à l'affichage vaut zéro en HARD. Aucun changement dans `src/engine/`, les durées, la tolérance, les tirages ou le ×1,5. Les vaisseaux restent dessinés, immobiles. Solo et duel inchangés.
- Vérifier qu'aucun autre signe n'annonce le retournement en HARD : mouvement du globe, pupille, lumière, son.
- Mesure du superviseur avec les robots de `simulation.mjs`, 1 000 parties par profil : la médiane des joueurs prudents passe de 119 à 91 s (180 ms), de 98 à 74 s (250 ms) et de 91 à 59 s (350 ms). Les audacieux, qui ignoraient déjà l'indice, ne changent pas. Aucune partie au-delà de 180 s. Le jeu reste loyal : au niveau 1, il reste 1 065 ms entre le début du retournement et la prise, 540 ms au niveau 6.
- Ajouter ce profil HARD à la simulation, versionner son relevé, et tester que l'indice est nul en HARD à tout niveau et présent en solo.
- README : « HARD » ne doit plus dire de guetter les vaisseaux.

### E9.3 — à livrer, et rien d'autre

1. **Neuf séquences vidéo** réenregistrées sur la version finale, dans `docs/video-raw/`, même format qu'en E9 : `idle`, `solo`, `turn`, `feint`, `caught`, `hard`, `duel`, `long-stare`, `board`. Son du jeu, vent compris. Ajouter `score.mp4` : écran de résultat, saisie du tag, classement. HARD montre la lanterne verte.
2. **README** : capture, GIF et texte à jour (nom, crypte, long regard, lanterne verte de HARD, solo au doigt, vent). Ajouter le lien du jeu en ligne. Laisser vides « JetBrains tools » et « AI-assisted workflow ».
3. **Endurance de deux heures** sur la version finale : erreurs, mémoire, contextes WebGL, cadence, son.
4. **Relecture du dépôt public** : ni secret, ni chemin de poste, ni nom de famille ou information sur un enfant dans les fichiers suivis ; licences des polices présentes ; liens valides ; `docs/style-ref/` et `docs/video-raw/` exclus.
5. **`.idea`** : le règlement encourage à le versionner. Le retirer de `.gitignore`, sauf `workspace.xml`, les réglages personnels et tout chemin de poste ou identifiant. Ajouter `docs/jetbrains/`.
6. **Gel graphique et sonore.** Seules exceptions ensuite : défaut bloquant, ou séquence de peur si les essais avec des joueurs l'exigent.

Preuves : manifeste des dix séquences, rapport d'endurance, relevé de la relecture, `npm test`. Commit, puis arrêt.

## Livraison E9.2 bis — vent, retour au titre et isolation audio — 26 décembre 2026

### Vérifié

**Vent.** Sur dix tirages d’une minute, le niveau RMS global atteint **−37,01 dBFS**. Les moyennes par tirage vont de −37,42 à −36,67 dBFS, les secondes les plus fortes de −31,63 à −30,88 dBFS. Les dix tirages respectent la plage de −38 à −36 dBFS. [Niveaux et essais](docs/proofs/E9.2-bis/vent.json) · [Spectre et évolution sur 60 s](docs/proofs/E9.2-bis/vent.svg) · [Banc de mesure](scripts/check-wind.mjs).

Le [synthétiseur](src/audio/sound.ts) conserve le fond grave et ajoute un souffle médium. Une résonance étroite monte dans les rafales puis disparaît. Leur durée varie de 8 à 16 s, avec une montée et une retombée asymétriques. Sur le tirage 92, l’énergie entre 60 et 300 Hz passe de 91 % dans [E9.2](docs/proofs/E9.2/vent.json) à **57,32 %**. La bande de 300 à 900 Hz en porte **30,65 %**, celle de 900 à 1 800 Hz, 8,81 %. La part moyenne de la bande du sifflement (990 à 1 190 Hz) passe de 3,23 % dans les secondes sous −40 dBFS à 4,56 % dans celles au-dessus de −34 dBFS. Spectre mono, 703 fenêtres de Blackman de 8 192 échantillons, recouvrement de 50 %.

Mesures stéréo après limiteur dans Chrome 159 à 48 kHz, sons isolés. Le vent est seul en HARD, sans pas. Le tableau donne les niveaux RMS numériques en dBFS pour le tirage 92. La pondération A est normalisée à 1 kHz. Le coupe-bas Butterworth à 250 Hz atténue les graves de 12 dB par octave.

| Son | RMS | Avec A | Coupe-bas 250 Hz | Coupe-bas et A |
| --- | ---: | ---: | ---: | ---: |
| Vent, 60 s | −36,67 | −42,36 | −39,86 | −42,96 |
| Rafale, de 35 à 36 s | −31,20 | −36,89 | −34,51 | −37,47 |
| Ronronnement | −24,88 | −46,43 | −43,05 | −53,29 |
| Pulsation | −20,81 | −39,03 | −35,81 | −49,09 |
| Retournement | −23,59 | −32,39 | −30,15 | −33,07 |
| Pas solo, 85 ms | −32,88 | −45,42 | −41,69 | −48,68 |
| Pas d’un joueur en duel, 85 ms | −35,88 | −48,42 | −44,68 | −51,68 |
| Attaque solo, 15 ms | −26,40 | −38,51 | −34,80 | −41,36 |
| Attaque duel, 15 ms | −29,41 | −41,51 | −37,79 | −44,36 |

Les gains des pas et des trois sons de l’œil sont inchangés. Des creux fixes dans le spectre du vent leur laissent de la place. Sur les copies d’écoute filtrées à 250 Hz, les impacts, le ronronnement, les pulsations et le retournement se distinguent en solo et en duel. Le ronronnement reste le plus discret après filtrage. En HARD, seuls les pas accompagnent le vent.

Avec le même bruit et des ouvertures différentes, les échantillons de vent sont identiques pendant 16 s dans les trois modes. Aucun tirage dans le hasard du moteur. Les fondus restent à 1,2 s et 350 ms. Le signal est nul à l’accueil, sous M et dès la prise en duel sans cri. Le vent reprend ensuite. En solo, l’écart maximal entre le cri avec coupure du vent et le cri seul vaut 1,79 × 10⁻⁷.

**Extraits locaux pour Laïd.** Le [script d’écoute](scripts/sample-wind.mjs) restitue le mix du jeu sans normalisation, avec quatre ouvertures et douze pas par joueur, décalés de 224 ms entre joueurs en duel. Durées et format contrôlés par `ffprobe`, 20,000 s chacun, WAV PCM 16 bits stéréo à 48 kHz. Les trois fichiers restent hors Git dans `docs/video-raw/`.

| Fichier | RMS du mix |
| --- | ---: |
| `E9.2-bis-solo.wav` | −24,82 dBFS |
| `E9.2-bis-hard.wav` | −37,54 dBFS |
| `E9.2-bis-duel.wav` | −24,91 dBFS |

**Retour au titre.** Une seule ligne « SPACE or ESC Back to title » en [solo](docs/proofs/E9.2-bis/score-solo-1920x1080.png), en [HARD](docs/proofs/E9.2-bis/score-hard-1920x1080.png) et en [duel](docs/proofs/E9.2-bis/score-duel-1920x1080.png). Pendant la [saisie du tag](docs/proofs/E9.2-bis/score-solo-1920x1080-tag.png), seul Échap est proposé pour revenir. Le [contrôle au clavier](scripts/check-results.mjs) vérifie Espace, Échap et la revanche A + L. En duel, les quatre touches ont la même ordonnée et le même style. Contraste minimal de la ligne, revanche comprise, **10,45:1**. Les quatre captures en émulation tactile Chrome sont identiques octet pour octet à celles d’E9.2. [Neuf écrans et 178 relevés](docs/proofs/E9.2-bis/score-contrastes.json).

**Pannes audio.** Le refus d’un tampon à 8 000 Hz bloquait la version précédente avant 10 m. Le [test dans Chrome](scripts/check-audio-errors.mjs) injecte trois pannes sur la version compilée. Dans les trois cas, la partie atteint 41,04 m, joue la peur, affiche 41 points, enregistre le tag EAR et revient à l’accueil sans exception non gérée. Le tampon refusé ne fait l’objet que d’un essai. Les trois voix de l’œil, cinq pas et le cri restent actifs. Si les oscillateurs sont refusés, le vent reste audible et se coupe à la prise. Si le contexte entier est refusé, la partie se déroule en silence. [Relevé des trois parties](docs/proofs/E9.2-bis/erreurs-audio.json) · [Tests unitaires](tests/sound.test.ts).

`npm run build` réussi. Sortie de `npm test` reproduite ci-dessous.

```text
> eye-contact@0.1.0 test
> vitest run


 RUN  v5.1.2 .


 Test Files  19 passed (19)
      Tests  107 passed (107)
   Start at  16:53:19
   Duration  5.04s (tests 82%, import 8%, transform 7%, worker 4%)
```

### Non vérifié

Le coupe-bas simule l’atténuation des graves. L’écoute sur les haut-parleurs physiques du téléphone de Laïd et de l’ordinateur du stand reste à faire. Les pannes ont été provoquées dans Chrome. Aucun essai sur Safari ou Firefox. E9.3 n’a pas été commencé.

## Audit E9.2 — ouverture d'E9.2 bis : un vent qu'on entend — 26 décembre 2026

**E9.2 (`d6376b1`, `4df199b`) est accepté** : épaules et capuche stables, cape toujours vivante (96 % de son amplitude), solo au doigt lisible en 360 × 640, score dans la crypte. 104 tests. Deux réglages avant l'essai de Laïd.

### E9.2 bis — à livrer, et rien d'autre

1. **Le vent est trop faible et trop grave.** Mesuré à −48,8 dBFS en moyenne, il passe 24 dB sous le ronronnement, et 91 % de son énergie est entre 60 et 300 Hz : des haut-parleurs de portable ou de téléphone ne le rendront presque pas.
   - Niveau : **−38 à −36 dBFS** en moyenne, rafales jusqu'à −31 environ.
   - Timbre : garder un fond grave, ajouter un souffle moyen (300 à 900 Hz) qui porte la sensation d'air, et un léger sifflement de couloir qui apparaît et disparaît dans les rafales. Montées lentes, jamais régulières.
   - Les pas et les trois sons de l'œil restent clairement identifiables. Relever les niveaux avec une pondération A en plus du RMS, et après un filtre coupe-bas à 250 Hz qui imite un petit haut-parleur.
   - Inchangés : indépendance avec l'œil, fondus, silence à l'accueil, coupure nette à la prise, touche M.
   - Livrer un extrait local de 20 s par mode, vent mélangé aux sons du jeu, dans `docs/video-raw/` (non versionné), pour que Laïd l'écoute.
2. **Écran de score au clavier** : « SPACE Back to title » et « ESC Back to title » font doublon l'un sous l'autre. Les réunir sur une seule ligne, dans le même style. Fonctions inchangées.

3. **Le son ne doit jamais bloquer le jeu.** `sound.update()` est appelé dans la boucle d'affichage sans protection, et crée le vent à ce moment-là. Si un navigateur refuse une de ces opérations audio (tampon à 8 000 Hz, par exemple), l'exception arrête la boucle et le jeu reste figé. Isoler tout l'audio : en cas d'échec, la partie continue, sans le son concerné. Test avec un `AudioContext` qui lève une erreur à la création du vent.

**Essai de Laïd du 26 décembre, vrai téléphone, version en ligne : le solo au doigt fonctionne.** Au premier essai, il n'y avait pas de réaction ; la cause n'est pas établie (page en cache possible).

Preuves : niveaux, spectre, capture du score, `npm test`. Commit, puis arrêt. **E9.3 attend l'accord de Laïd.**

## Livraison E9.2 — solo au doigt, score dans la crypte et vent — 26 décembre 2026

### Vérifié

La correction de marche a son propre commit `d6376b1`. Le [GIF comparatif](docs/proofs/E9.2-equilibre/marche.gif) et les [trajectoires](docs/proofs/E9.2-equilibre/trajectoires.svg) accompagnent le relevé détaillé juste en dessous. Aucun changement dans `src/engine/` ni dans les réglages.

**Solo tactile.** Le [contact](src/booth/contact.ts) agit sur la commande du joueur, Espace en solo ou H en HARD. Le moteur avance jusqu’à l’instant de chaque changement d’appui, comme au clavier. Le lancement par le bouton laisse le joueur immobile. Il faut poser le doigt à nouveau pour avancer. Seul le premier contact commande la marche. Le relâchement, l’annulation, la perte de capture et la sortie de la page arrêtent le joueur, sauf si la touche physique reste enfoncée. Un retour dans la page sans nouvel appui ne relance pas la marche.

Les [tests unitaires](tests/contact.test.ts) vérifient notamment qu’un appui de 7 ms produit exactement 7 ms de marche. Le [script de contrôle](scripts/check-touch.mjs) a réalisé 38 contrôles de déplacement par format en **émulation tactile Chrome** et 6 au clavier en 1080p. Le [relevé](docs/proofs/E9.2/tactile.json) couvre les deux ordres de relâchement des doigts, un déplacement jusqu’à x = −20 px, la perte explicite de capture, les alternances doigt/clavier, le son et les retours à l’accueil. Un toucher sur DUEL affiche « Duel needs a keyboard. » puis Espace lance bien un seul joueur. Les captures n’indiquent aucun défilement, changement de zoom ou texte sélectionné. L’appui long de 650 ms n’a pas ouvert de menu.

| Format | Accueil | Solo | HARD | Contrôle supplémentaire |
| --- | --- | --- | --- | --- |
| 360 × 640 | [Titre](docs/proofs/E9.2/tactile-360x640-accueil.png) · [Duel touché](docs/proofs/E9.2/tactile-360x640-duel.png) | [Move](docs/proofs/E9.2/tactile-360x640-solo-ferme.png) · [Freeze](docs/proofs/E9.2/tactile-360x640-solo-ouvert.png) | [Jeu](docs/proofs/E9.2/tactile-360x640-hard.png) | [Arrivée à 100 m](docs/proofs/E9.2/tactile-360x640-arrivee.png) |
| 844 × 390 | [Titre](docs/proofs/E9.2/tactile-844x390-accueil.png) · [Duel touché](docs/proofs/E9.2/tactile-844x390-duel.png) | [Move](docs/proofs/E9.2/tactile-844x390-solo-ferme.png) · [Freeze](docs/proofs/E9.2/tactile-844x390-solo-ouvert.png) | [Jeu](docs/proofs/E9.2/tactile-844x390-hard.png) | [Arrivée à 100 m](docs/proofs/E9.2/tactile-844x390-arrivee.png) |
| 1 920 × 1 080 | [Titre](docs/proofs/E9.2/tactile-1920x1080-accueil.png) | [Move](docs/proofs/E9.2/tactile-1920x1080-solo-ferme.png) · [Freeze](docs/proofs/E9.2/tactile-1920x1080-solo-ouvert.png) | [Jeu](docs/proofs/E9.2/tactile-1920x1080-hard.png) | Clavier, textes du stand conservés |

**Score.** Les résultats réutilisent la crypte de l’accueil, assombrie, avec brume fixe, sans œil ni personnage. Le [contrôle dans Chrome](scripts/check-results.mjs) confirme qu’Archivo Black est bien la police utilisée pour chaque titre. Les [171 relevés](docs/proofs/E9.2/score-contrastes.json) comparent la couleur des textes au fond sous les glyphes, obtenu en masquant le texte. Ils incluent le champ vide, le tag saisi, les badges, la ligne surlignée, le son et le retour. Le minimum est de **6,21:1** pour un seuil de 4,5:1.

| Format | Saisie puis validation | Autres résultats | Contraste minimal |
| --- | --- | --- | ---: |
| 360 × 640 | [Saisie](docs/proofs/E9.2/score-solo-360x640-tag.png) · [Classement](docs/proofs/E9.2/score-solo-360x640.png) | Retour au toucher | 8,16:1 |
| 844 × 390 | [Saisie](docs/proofs/E9.2/score-solo-844x390-tag.png) · [Classement](docs/proofs/E9.2/score-solo-844x390.png) | Retour au toucher | 7,50:1 |
| 1 920 × 1 080 | [Solo](docs/proofs/E9.2/score-solo-1920x1080-tag.png) · [Classement](docs/proofs/E9.2/score-solo-1920x1080.png) | [Saisie HARD](docs/proofs/E9.2/score-hard-1920x1080-tag.png) · [HARD](docs/proofs/E9.2/score-hard-1920x1080.png) · [Duel 2–0](docs/proofs/E9.2/score-duel-1920x1080.png) | 6,21:1 |

Les parties et les saisies utilisent des profils temporaires. Sur les formats tactiles, Chrome a reçu les touchers sur le champ, la validation et le retour. Le texte a été inséré avec `Input.insertText`. Sur un classement de test rempli, le retour reste accessible avant les dernières lignes et le minimum de contraste sur les dix lignes en 1080p reste à 6,21:1.

**Vent.** Le [souffle stéréo](src/audio/sound.ts) est synthétisé par Web Audio. Un bruit filtré commun aux deux oreilles reçoit une composante latérale plus faible. Le gain et la vitesse varient lentement sur une horloge audio indépendante. Aucun fichier son ajouté. Le [banc de mesure](scripts/check-wind.mjs) utilise la sortie numérique du graphe dans Chrome 159 à 48 kHz. [Niveaux et essais](docs/proofs/E9.2/vent.json) · [Spectre et évolution sur 60 s](docs/proofs/E9.2/vent.svg).

| Son isolé | Niveau RMS en dBFS |
| --- | ---: |
| Vent sur une minute, puis seconde la plus forte | −48,77 et −45,37 |
| Ronronnement | −24,88 |
| Montée du retournement | −23,59 |
| Pulsation des vaisseaux | −20,81 |
| Pas solo et duel, fenêtre de 85 ms | −32,88 et −35,88 |

- Sur 703 fenêtres de 8 192 échantillons, 90,89 % de l’énergie se situe entre 60 et 300 Hz. Le maximum est à 128,91 Hz et la corrélation gauche/droite à 0,89.
- Avec le même bruit de départ et les autres sons isolés sur leur bus, les échantillons du vent sont identiques pendant 16 s en solo, HARD et duel malgré trois suites d’ouvertures différentes. Le vent n’a consommé aucun tirage de `Math.random`.
- Fondu d’entrée de 1,2 s et de sortie de 350 ms. Signal nul à l’accueil, en sourdine et au résultat. À la prise en duel, le souffle est nul dès le premier échantillon et reste coupé jusqu’à la reprise. En solo, l’écart maximal entre le cri et le témoin sans vent est de 1,79 × 10⁻⁷.

**Stand et cadence.** Les 27 contrôles d’inactivité au clavier ont réussi sans requête externe. Les 34 contacts et déclenchements de pas ont les mêmes horodatages que sur `13bea49`. Le [relevé de cadence](docs/proofs/E9.2/cadence.json) porte sur dix secondes après échauffement par essai, dans Chrome 159, Radeon intégrée, en 1 920 × 1 080.

| Mode | CPU dans Chrome | Moyenne en images/s | En déplacement | Seconde la plus lente | Seuil |
| --- | --- | ---: | ---: | ---: | ---: |
| Solo | Normal | 140,49 | 140,23 | 137,00 | 60 |
| Duel | Normal | 137,29 | 134,82 | 127,00 | 60 |
| Solo | Ralenti 4× | 141,49 | 139,92 | 128,00 | 50 |
| Duel | Ralenti 4× | 137,60 | 133,50 | 134,00 | 50 |

`npm run build` et `npm test` réussis. Sortie de `npm test`

```text
> eye-contact@0.1.0 test
> vitest run


 RUN  v5.1.2 .


 Test Files  18 passed (18)
      Tests  104 passed (104)
   Start at  15:43:53
   Duration  5.38s (tests 84%, import 7%, transform 5%, worker 3%)
```

### Non vérifié

Les essais tactiles sont émulés. Le clavier virtuel, le confort sur un vrai téléphone et l’écoute du vent sur les haut-parleurs du stand restent à vérifier par Laïd. E9.3 n’a pas commencé.

## Correction en tête d’E9.2 — équilibre du marcheur — 26 décembre 2026

### Vérifié

[GIF avant/après](docs/proofs/E9.2-equilibre/marche.gif) · [Trajectoires](docs/proofs/E9.2-equilibre/trajectoires.svg) · [Mesures avant](docs/proofs/E9.2-equilibre/avant.json) et [après](docs/proofs/E9.2-equilibre/apres.json). Le [comparatif](scripts/check-balance.mjs) suit deux foulées de 960 ms en 1080p, au même instant et à la même distance sur les deux versions. Les tirets repèrent l’axe fixe du couloir. Le [test automatique](tests/balance.test.ts) vérifie quatre foulées après la première, à 120 Hz, en tenant compte des rotations locales de la capuche et du décalage de la pèlerine.

| Écart maximal à l’axe de repos, en unités de dessin | Avant `13bea49` | Après | Limite |
| --- | ---: | ---: | ---: |
| Bassin | 2,600 | 0,800 | 1 |
| Épaules | 3,832 | 0,272 | 0,6 |
| Bords de la pèlerine, maximum des deux côtés | 3,580 | 0,273 | 0,6 |
| Centre de la capuche | 4,737 | 0,377 | 0,6 |
| Pointe | 5,240 | 0,412 | 0,6 |

Le buste compense le déplacement du bassin avec les coefficients proposés. J’ai réduit le décalage de la pèlerine pour que son bord suive les épaules. Sans compensation, l’ourlet ne parcourait plus que 1,39 à 2,33 unités latéralement par foulée. L’air déplacé par les jambes pousse désormais le pan libre. En moyenne sur les onze fils et les quatre foulées, la course latérale passe de 7,14 à 6,87 unités, la verticale de 2,46 à 2,11 et la profondeur de 2,08 à 1,90. Le test vérifie les deux tiers de l’amplitude initiale sur chaque axe et chaque foulée. Rebond vertical, articulations des bras, pendule, appuis et sons inchangés.

[Physique de la cape](docs/proofs/E9.2-equilibre/physique.json). Sur 72 001 poses simulées, la variation maximale des longueurs est de 0,654 % en colonne et de 0,529 % en rangée, sous les 3 %. Les huit arrêts se stabilisent en 550 ms. Les tests de collision, d’attaches et de pétrification passent. Compilation réussie.

```text
> eye-contact@0.1.0 test
> vitest run


 RUN  v5.1.2 .


 Test Files  17 passed (17)
      Tests  95 passed (95)
   Start at  15:28:04
   Duration  5.08s (tests 85%, import 7%, transform 5%, worker 3%)
```

### Non vérifié

La comparaison a été faite dans Chrome local. L’appréciation de la marche sur l’écran du stand reste à Laïd.

## Audit E9.1 quinquies — ouverture d'E9.2 : jeu au doigt, écran de score et vent — 26 décembre 2026

**E9.1 quinquies (`13bea49`) est accepté.** Flamme conforme au prototype validé par Laïd, bottes lisibles et pieds parallèles, lanterne verte en HARD. 94 tests, 137 images/s en duel. **Le personnage est terminé** : plus aucun changement sans décision de Laïd.

**Validé par Laïd.** Le jeu est en ligne : https://sryo650-sketch.github.io/eye-contact/. Le superviseur y a joué un solo jusqu'à l'écran de score, sans erreur. Deux manques relevés. **À traiter seulement une fois E9.1 et E9.1 bis commités et vus par Laïd.**

### En tête d'E9.2, commit séparé — les épaules ne se balancent plus

Remarque de Laïd : en marchant, les épaules se déplacent de gauche à droite. Dans `drape.ts`, `shift` (±2,6 unités) et `lean` (±0,028 rad) agissent **dans le même sens** : les épaules parcourent ±3,8 unités et la capuche ±4,7, soit environ 21 et 26 px de bord à bord en 1080p. C'est un dandinement.

- Chez un marcheur, le bassin passe d'un appui à l'autre et le buste compense : la tête et les épaules restent presque sur leur ligne. Inverser le signe de `lean` et réduire les deux. Départ proposé : `shift=-0.8*step`, `lean=+0.012*step`.
- **Seuil : déplacement latéral des épaules et de la capuche de ±0,6 unité au plus** sur une foulée, le bassin de ±1 au plus. Test automatique.
- Garder le rebond vertical actuel, la foulée, les contacts et les sons. Bras gauche, bras droit et lanterne conservent leur balancement.
- **La cape doit rester vivante** : son mouvement vient des jambes, de l'air et des plis, plus des épaules. Comparer l'amplitude de l'ourlet avant et après. Si elle baisse de plus d'un tiers, compenser par l'air ou la poussée des genoux, sans remettre de balancement au buste.
- Preuves : trajectoires avant/après, GIF de marche en gros plan côte à côte, longueurs et arrêt de la cape toujours dans les seuils, `npm test`.

### E9.2 — à livrer, et rien d'autre

1. **Solo au doigt.** Aujourd'hui, toucher SOLO lance la partie, mais rien ne permet d'avancer.
   - Doigt posé n'importe où sur la scène : le personnage avance. Doigt levé, annulé ou sorti de la page : il se fige. Même chemin que la touche Espace dans le moteur, sans délai ajouté. Un second doigt ne change rien.
   - Le doigt qui a touché SOLO ne fait pas avancer : il faut le relever d'abord.
   - HARD accessible au doigt par la ligne « HARD solo ». Retour à l'accueil, son, saisie du tag et sortie de l'écran de score utilisables sans clavier.
   - Textes adaptés après un contact tactile : « Hold the screen to move. » Les textes au clavier ne changent pas.
   - DUEL touché au doigt : ne lance rien, affiche « Duel needs a keyboard. »
   - Pas de défilement, de zoom, de sélection ni de menu contextuel pendant la partie.
   - Lisible en portrait et en paysage dès 360 px de large : œil, personnage, signal et ligne d'arrivée visibles ensemble.
   - La détection porte sur le contact tactile lui-même, pas sur le type d'appareil : un PC tactile garde son clavier. **Rien ne change au stand.**
2. **Écran de score.** Remplacer le fond uni par la crypte, sombre et brumeuse, sans l'œil ni les personnages. Rendu fixe ou très lent, plus discret que l'accueil. Titre dans la même police que l'accueil. Tous les textes à au moins 4,5:1. Même traitement pour le résultat du duel. Contenu et fonctionnement inchangés.
3. **Aucun changement** dans `src/engine/` ni dans les réglages.
4. **Vent dans la crypte** (demande de Laïd). Dans `src/audio/sound.ts`, un souffle grave et lointain, synthétisé (bruit filtré, aucun fichier audio) : il monte et retombe lentement, sans boucle audible, avec une légère largeur stéréo.
   - Actif pendant la partie, en solo, HARD et duel. Pas sur l'accueil : le stand doit rester silencieux entre deux joueurs. Fondu à l'entrée et à la sortie, coupé par M.
   - **Aucun lien avec l'œil** : ses variations sont indépendantes de l'état de l'œil et de la partie, pour ne donner ni indice ni faux signal. C'est ce qui le rend acceptable en HARD, qui n'a aucun indice sonore.
   - Toujours en retrait : le ronronnement, la montée du retournement, le battement des vaisseaux et les pas restent clairement audibles. Relever les niveaux.
   - **À la prise, il se coupe net** et ne revient qu'à la partie suivante, ou à la reprise en duel. Le reste de la séquence de peur ne change pas.
   - Preuve : niveaux mesurés, spectre d'une minute, test d'indépendance avec l'œil, test de coupure.

**Commit et arrêt ici.** Laïd essaie au clavier et sur son téléphone avant la suite.

*E9.3 (clôture) est décrit en haut du fichier, dans l'audit d'E9.2 bis.*

## Livraison E9.1 quinquies — flamme, bottes et lanterne verte en HARD — 26 décembre 2026

### Vérifié

**Flamme.** Le [GIF en gros plan](docs/proofs/E9.1-quinquies/flamme.gif) suit la vitre sans corriger son angle. Il montre 800 ms au repos, 1 440 ms de marche, puis 1 360 ms à l’arrêt. Le [script de capture](scripts/check-lantern.mjs) a enregistré 180 images du jeu à 50 images/s. La cage bascule autour du gant. La flamme reste dressée sur la mèche, avec un léger retard lors des changements de direction.

Comme dans la version « Proposée » du [prototype](prototypes/flame-prototype.html), la perturbation monte de la mèche vers la pointe. Un ressort amortit l’inclinaison due à l’accélération de la cage. Le [shader](src/render/cloak.frag) fond la pointe et les bords autour du cœur clair et assombrit la base. Le [repli Canvas](src/render/flame.ts) compense lui aussi la rotation de la cage et du buste. Pour obtenir un retour au calme en 600 ms, j’ai retenu une constante de décroissance de 200 ms. Les [tests](tests/flame.test.ts) vérifient que 95 % du surcroît d’agitation se dissipe dans ce délai à 30, 60 et 144 images/s.

Sur 60 s simulées à 60 images/s, les deux lampes ont des variations indépendantes. Le coefficient lumineux va de 0,85734 à 0,95376, soit une amplitude de **11,25 %** par rapport au minimum, sous la limite de 15 %. Le saut relatif maximal entre deux images atteint 0,552 %.

**Bottes.** La [planche de douze poses](docs/proofs/E9.1-quinquies/bottes.png) montre chaque pas agrandi et à sa taille en 1080p. À 240 et 720 ms, la pointe reste au sol tandis que le talon se soulève et découvre la voûte de la semelle. Les deux pieds suivent l’axe de marche, avec 0° d’ouverture. Le déroulé suit directement `heel` de `gait.ts`. J’ai remonté l’ourlet de 2 unités. La démarche, les règles, les réglages de difficulté et les sons sont inchangés. La [vue avant superposition du tissu](docs/proofs/E9.1-quinquies/bottes-diagnostic.png) montre aussi les deux plis de cheville et la couture qui s’arrête au renfort arrondi. Le [cuir brun mat](src/render/boots.ts) reprend la construction du [prototype](prototypes/boots-prototype.html), sans boucle ni sangle.

**Lanterne HARD.** Les captures [HARD](docs/proofs/E9.1-quinquies/hard-jeu.png) et [solo](docs/proofs/E9.1-quinquies/solo-jeu.png) ont été prises au même instant, à 6 800 ms et 63,36 m. Le [contrôle au clavier](scripts/check-hard-lamp.mjs) relève la base RVB `(0.30, 0.88, 0.42)` de la flamme, du reflet sur les dalles et de la brume éclairée. Les [mesures de pixels](docs/proofs/E9.1-quinquies/hard.json) confirment le vert sur la vitre, le halo, le tissu éclairé et le sol. Le dos reste bleu pétrole. Les scores SOL et HEX ont été obtenus dans un profil temporaire.

| Texte vert `#4de06b` | Contraste minimal sur les fonds mesurés, seuil 4,5:1 |
| --- | ---: |
| [Accueil](docs/proofs/E9.1-quinquies/hard-accueil.png), touche H et badge du classement | 8,45:1 et 11,16:1 |
| [Résultat et classement du jour](docs/proofs/E9.1-quinquies/hard-classement.png) | 11,43:1 pour les deux badges |
| [Écran externe](docs/proofs/E9.1-quinquies/hard-board.png), classement et dernière partie | 11,43:1 et 10,22:1 |

**[Duel](docs/proofs/E9.1-quinquies/duel.jpg) et [pétrification](docs/proofs/E9.1-quinquies/pierre.png).** Les lanternes restent cyan et orange. À 2 480 ms, les deux joueurs sont pris à 39,36 m en WebGL et en repli Canvas. Les flammes et les halos s’éteignent. Les bottes passent en gris.

| Contrôles précédents | Résultat |
| --- | --- |
| [Appuis et sons](docs/proofs/E9.1-quinquies/contacts.json) | Les 34 contacts et déclenchements ont les mêmes horodatages qu’en E9.1 quater, dont 10 en solo, 10 en HARD et 14 en duel. Écart maximal de 2,042 ms entre contact et son mesuré sur le signal audio. Ombres et ancrages inchangés. |
| [Cape après remontée de l’ourlet](docs/proofs/E9.1-quinquies/physique.json) | Sur 72 001 poses en 10 min simulées, la variation maximale des fils atteint 0,634 % en colonne et 0,662 % en rangée, sous les 3 %. Aucune pénétration au-delà de 10⁻⁸ unité. Stabilisation à 550 ms sur huit arrêts, forme figée à la prise et positions identiques aux instants communs à 30, 60 et 144 images/s. |
| [Manche droite](docs/proofs/E9.1-quinquies/masques.json) | 122 masques, aucun débordement au-dessus du coude, 51,61 % de l’avant-bras visible en moyenne. Gant et lanterne intacts. Replis Canvas et `simulateCape=false` exécutés. |

**[Cadence](docs/proofs/E9.1-quinquies/cadence.json).** Chrome 159 sur Radeon intégrée en 1 920 × 1 080. Le [script](scripts/crypt-fps.mjs) mesure dix secondes par essai après échauffement. Toutes les valeurs sont en images/s.

| Mode | CPU dans Chrome | Moyenne | En déplacement | Seconde la plus lente | Seuil |
| --- | --- | ---: | ---: | ---: | ---: |
| Solo | Normal | 140,40 | 140,15 | 136,97 | 60 |
| Duel | Normal | 137,39 | 134,87 | 124,99 | 60 |
| Solo | Ralenti 4× | 141,60 | 139,97 | 133,06 | 50 |
| Duel | Ralenti 4× | 137,90 | 134,44 | 132,00 | 50 |

`npm run build` et `npm test` réussis. Sortie de `npm test` sur la version livrée

```text
> eye-contact@0.1.0 test
> vitest run


 RUN  v5.1.2 .


 Test Files  16 passed (16)
      Tests  94 passed (94)
   Start at  15:01:08
   Duration  4.97s (tests 88%, import 6%, transform 4%, worker 2%)
```

### Non vérifié

Les essais ont été exécutés au clavier dans Chrome local sur le build de production. La lisibilité sur l’écran physique du stand et l’appréciation du rendu des bottes et de la flamme par Laïd restent à vérifier. Aucune vidéo ni endurance lancée pour ce jalon.

## Audit E9.1 quater — ouverture d'E9.1 quinquies : flamme, bottes et lanterne verte — 26 décembre 2026

**E9.1 quater (`0fa0008`) : la carrure est acceptée. La flamme et les bottes sont à reprendre.** Deux prototypes du superviseur, écrits pour ce projet et réutilisables, font référence : `prototypes/flame-prototype.html` (à regarder en mouvement) et `prototypes/boots-prototype.html`.

### E9.1 quinquies — à livrer, et rien d'autre

1. **Flamme crédible** (remarque de Laïd : elle bouge, mais on n'y croit pas). Aujourd'hui, la pointe oscille de gauche à droite comme un métronome, et la flamme penche avec la cage. Reprendre le comportement de la version « Proposée » :
   - **elle reste verticale quand la cage bascule**, car l'air chaud monte ; elle s'incline à peine, avec retard, et revient par un ressort amorti ;
   - l'ondulation **naît près de la mèche et remonte** vers la pointe, au lieu d'incliner toute la forme d'un bloc ;
   - calme à l'arrêt, plus agitée en marche, avec de rares bouffées irrégulières ; l'agitation retombe en 600 ms environ ;
   - cœur clair, enveloppe teintée, base sombre près de la mèche, bords et pointe fondus.
   - Restent valables : 15 % de variation lumineuse au plus, flammes indépendantes en duel, extinction à la pétrification, repli Canvas.
2. **Bottes humaines** (remarque de Laïd : elles ressemblent à des sabots de cheval). Cause : un cylindre large sur une base sombre de même largeur, sans avant-pied. Reprendre la construction du prototype :
   - **pieds parallèles à la marche, 5° d'ouverture au plus** : Laïd a refusé un premier essai où il marchait « en canard » ;
   - contrefort du talon clair et arrondi, cheville **resserrée** au-dessus, talon bas de la même largeur ; l'avant-pied dépasse à peine de chaque côté, plus loin et dans l'ombre ;
   - couture arrière arrêtée au renfort arrondi du talon, deux plis à la cheville ;
   - **à la poussée, le talon se lève et la pointe reste au sol** : on voit la semelle, plus étroite au milieu. Transition continue avec la valeur `heel` de `gait.ts` ;
   - brun foncé et mat, proche du gant. **Ni sangle ni boucle** ;
   - l'ourlet peut remonter de **2 unités au plus** pour laisser lire la forme. Contacts, sons, ombres et ancrage au sol inchangés. En pierre, même forme sans couleur.
3. **Lanterne verte en HARD** (décision de Laïd). Flamme, vitre, halo et lumière sur l'habit et les dalles : vert feu follet, base `(0.30, 0.88, 0.42)`. La cape reste bleu pétrole. Badge HARD des classements et touche H de l'accueil dans le même vert, à 4,5:1 au moins. Solo et duel inchangés.
4. Seuils et tests précédents toujours valables, images/s comprises.

**Preuves** : GIF de la flamme en gros plan, à l'arrêt puis en marche puis à l'arrêt ; planche des bottes sur une foulée, en gros plan et à taille réelle ; HARD en jeu, accueil et classement ; duel ; pétrification ; `npm test`. Ni vidéo ni endurance. Commit, puis arrêt.

## Livraison E9.1 quater — carrure, bottes brunes et flamme vivante — 26 décembre 2026

### Vérifié

**Carrure.** Le [bras gauche](src/render/cape.ts) occupe quatre volumes sous le tissu. L’épaule et le coude sont arrondis, le bras et l’avant-bras suivent deux segments de longueur constante. Le coude reste légèrement fléchi et le balancement est opposé à celui du bras droit. Aucune manche ni main gauche n’est dessinée. Le patron élargi et la pèlerine suivent l’épaule. Un pli sépare le bras du dos et s’atténue vers la taille. La hauteur du personnage, la capuche et la coupe de l’ourlet sont conservées.

[Dos avant/après](docs/proofs/E9.1-quater/dos.png) · [Gros plan des épaules](docs/proofs/E9.1-quater/epaules.png) · [Huit poses sur une foulée](docs/proofs/E9.1-quater/foulee.png) · [GIF de marche, 2,40 s à 25 images/s](docs/proofs/E9.1-quater/marche.gif).

Le [script de capture](scripts/check-shoulders.mjs) compare le build de `5f0081d` et celui de ce jalon, au clavier en 1 920 × 1 080. Les [largeurs](docs/proofs/E9.1-quater/carrure.json) sont mesurées de l’axe du buste à chaque bord, juste sous la pèlerine, à Y = −73. Le masque compte 2,5 pixels par unité de dessin. Les pixels de bord sont pondérés par leur opacité.

| Pose | Avant gauche | Avant droite | Après gauche | Après droite |
| --- | ---: | ---: | ---: | ---: |
| Départ à 0 m | 12,20 | 17,50 | 17,30 | 17,50 |
| Marche à 720 ms, 11,52 m | 12,11 | 17,34 | 17,17 | 17,35 |

L’écart entre les deux côtés ne dépasse pas 0,26 unité sur les huit poses, relevées de 240 à 1 080 ms par pas de 120 ms.

**Bottes.** Le [cuir brun](src/render/boots.ts) est commun aux deux joueurs. La boucle est du côté extérieur. Les reflets reprennent le contre-jour et la couleur de la lanterne. La semelle et le talon restent foncés. La pétrification conserve le relief en gris. La position, la taille au sol et les ombres des bottes sont inchangées.

- [Bottes en jeu, agrandies et à taille réelle en 1080p](docs/proofs/E9.1-quater/bottes.png). L’ourlet recouvre une grande partie de la tige. La sangle et sa boucle se voient surtout sur le pied en appui.
- [Vue de contrôle avant superposition de la cape](docs/proofs/E9.1-quater/bottes-diagnostic.png). Ce prélèvement intermédiaire du canvas montre aussi la couture arrière et les plis de cheville normalement cachés.
- [Duel](docs/proofs/E9.1-quater/duel.jpg) · [Marche et pétrification en WebGL et Canvas](docs/proofs/E9.1-quater/rendus.png). Les deux joueurs sont pris à 2 480 ms, à 39,36 m, dans les deux rendus.

**Flamme.** Le point 4 ajouté pendant le jalon est inclus. [Huit gros plans par joueur à l’arrêt puis huit en marche](docs/proofs/E9.1-quater/flamme.png), espacés de 120 ms. Les deux touches sont enfoncées à 960 ms. La [pointe](src/render/flame.ts) oscille autour d’une mèche fixe, avec un rythme propre à chaque joueur. L’inclinaison s’oppose à la vitesse latérale de la cage, avec une constante de temps de 82 ms. Elle s’amortit à l’arrêt pendant que la flamme continue d’onduler. La vitre limite le dessin dans les deux rendus. À la prise, la flamme et son éclairage s’éteignent.

Les [tests de flamme](tests/flame.test.ts) couvrent le repos, le déphasage, la réponse aux deux sens de déplacement, le retour au repos et l’extinction. Sur 60 s simulées à 60 images/s pour les deux joueurs, le coefficient lumineux commun au tissu, au gant et aux dalles varie de 0,8420 à 0,9580. L’écart du maximum au minimum, rapporté au minimum, est de 13,77 % pour une limite de 15 %. Le plus grand écart relatif entre deux images consécutives est de 1,26 % au plus.

**Contrôles d’E9.1 bis et ter.** [Tests de la cape](tests/cape.test.ts) · [Relevé de physique](docs/proofs/E9.1-quater/physique.json) · [Contrôle de la manche droite](docs/proofs/E9.1-quater/masques.json) · [Appuis et sons](docs/proofs/E9.1-quater/contacts.json).

| Essai | Résultat |
| --- | --- |
| 10 min simulées, 72 001 poses | Les deux attaches de gauche reposent sur l’épaule. Les points du tissu touchent le bras gauche 1 545 fois, le coude 18 882 fois et l’avant-bras 7 071 fois. Aucune pénétration mesurable sur les 110 points, avec une tolérance numérique de 10⁻⁸ unité. |
| Longueur des fils et géométrie | Variation maximale de 0,62 % en colonne et 0,66 % en rangée, sous les 3 %. Aucun triangle inversé sur 720 poses. Écart nul aux attaches. |
| Arrêt et cadence simulée | Stabilisation à 550 ms pour les huit relâchements. Forme figée à la prise. Écart nul aux 31 instants communs à 30, 60 et 144 images/s. |
| Bras droit | Sur 122 masques, la partie visible de l’avant-bras mesure 49,36 % en moyenne. Aucun débordement au-dessus du coude. Gant et lanterne intacts. Replis Canvas et `simulateCape=false` exécutés. |
| Contacts sonores | Les 34 appuis et déclenchements ont les mêmes horodatages qu’en E9.1 ter en solo, HARD et duel. Écart audio maximal de 2,042 ms. |

**[Cadence en duel](docs/proofs/E9.1-quater/cadence.json).** Chrome 159, Radeon intégrée, 1 920 × 1 080. Le [script de mesure](scripts/crypt-fps.mjs) relève dix secondes par essai après échauffement. Les deux seuils sont dépassés, y compris sur la seconde la plus lente.

| Processeur | Moyenne | En déplacement | Seconde la plus lente | Seuil |
| --- | ---: | ---: | ---: | ---: |
| Normal | 137,70 images/s | 134,04 | 133,00 | 60 |
| Ralenti 4× dans Chrome | 137,70 images/s | 133,76 | 134,00 | 50 |

La compilation TypeScript et Vite réussit. Les empreintes des fichiers produits par une seconde compilation concordent avec celles de la version mesurée.

### Sortie de `npm test`

```text
> eye-contact@0.1.0 test
> vitest run


 RUN  v5.1.2 .


 Test Files  16 passed (16)
      Tests  89 passed (89)
   Start at  14:04:15
   Duration  6.38s (tests 87%, transform 6%, import 5%, worker 2%)
```

### Non vérifié

Les essais portent sur Chrome local. La lisibilité sur un autre écran de stand et l’appréciation du mouvement par Laïd restent à vérifier. Aucune vidéo de soumission réenregistrée, aucune endurance lancée. E9.2 reste en attente.

## Ouverture d'E9.1 quater, avant E9.2 — carrure à gauche, bottes brunes et flamme vivante — 26 décembre 2026

Remarques sur la silhouette. Le bras gauche n'a pas à être visible, mais il doit prendre de la place sous la cape : aujourd'hui, le côté gauche tombe à plat depuis l'épaule, comme si le bras manquait. Et le personnage mérite de vraies bottes, brunes et un peu plus détaillées.

### E9.1 quater — à livrer, et rien d'autre

1. **Bras gauche sous la cape.** Ajouter dans `cape.ts` un volume de collision pour l'épaule, le bras, le coude et l'avant-bras gauches : bras détendu le long du corps, coude à peine plié. **Rien de ce bras n'est dessiné**, ni manche ni main.
   - Le tissu repose dessus : épaule plus large, arrondi visible dans le dos et sur le bord gauche, léger creux entre le bras et la colonne, puis la cape retombe. Volume plus discret que la bosse du coude droit, qui porte la lanterne.
   - Balancement faible, opposé à celui du bras droit. Élargir le patron à gauche si le tissu manque, sans l'étirer.
   - **Épaules équilibrées** : largeurs gauche et droite proches sous la pèlerine, qui suit la nouvelle carrure. Le personnage ne doit pas devenir trapu : hauteur, capuche et évasement en A inchangés.
2. **Bottes brunes.** Cuir brun usé, plus sombre vers la semelle, avec : tige et pied distincts, talon et semelle foncés, couture arrière, une sangle avec une petite boucle de métal, un ou deux plis à la cheville.
   - Même brun pour P1 et P2, accordé au gant. Elles prennent le contre-jour et la lumière de la lanterne, comme le reste.
   - Rester sobre : on n'en voit qu'un petit morceau sous la cape. Les détails doivent se lire à la taille du jeu en 1080p, sans fourmiller en marchant.
   - Ne pas raccourcir la cape pour les montrer. Position, taille au sol, ombres et contacts sonores inchangés.
3. **Pétrification** : bottes en pierre comme aujourd'hui, avec leur nouveau relief et sans couleur. Même silhouette dans le repli Canvas. Avec `simulateCape` à `false`, la carrure peut rester celle d'E9.1.
4. **Flamme vivante**. Dans `cloak.frag`, sa forme est fixe : seule son intensité varie un peu.
   - La forme ondule en continu : pointe qui monte, descend et se penche, base stable sur la mèche. Mouvement irrégulier, sans boucle visible.
   - Elle réagit à la marche : elle se couche légèrement à l'opposé du déplacement de la lanterne, avec un petit retard, puis se redresse à l'arrêt.
   - Elle reste dans la vitre et continue de vivre quand le joueur est immobile. Les deux flammes d'un duel ne bougent pas ensemble.
   - La lumière sur le tissu, le gant et les dalles suit la même variation, douce. **Aucun clignotement** : variation d'intensité de 15 % au plus, sans saut brusque.
   - À la pétrification, elle s'éteint comme aujourd'hui. Repli Canvas : une ondulation simple suffit.
   - Preuve : suite de huit images de la vitre en gros plan, à l'arrêt puis en marche.
5. Seuils et tests d'E9.1 bis et ter toujours valables, avec le bras gauche ajouté aux collisions.

**Preuves** : avant/après de dos au départ et en marche, largeur des deux épaules, planche de huit poses, gros plan des bottes, duel, pétrification, GIF court, cadence en duel, `npm test`. Ni vidéo ni endurance. Commit, puis arrêt.

## Livraison E9.1 ter — le bras sous la cape — 26 décembre 2026

### Vérifié

La [manche](src/render/walker.ts) passe sous la cape. La pèlerine, la capuche, la lanterne et le gant restent devant. Le [pan droit](src/render/cape.ts) s’élargit au coude. Une capsule suit le bras et une sphère protège le coude. Le bord arrondi accompagne l’avant-bras et projette une ombre douce sur la manche à la sortie. La lanterne continue d’éclairer les plis voisins. Aucun changement dans la foulée, les longueurs du bras, les couleurs des joueurs, le moteur, les sons ou la difficulté.

**Captures au clavier, en 1 920 × 1 080.** Le [gros plan avant/après](docs/proofs/E9.1-ter/avant-apres.png) compare la version `6764c3f` et la nouvelle cape à 720 ms, à 11,52 m. Le [GIF de marche puis arrêt](docs/proofs/E9.1-ter/marche-arret.gif) dure 2,40 s, soit 60 images à 25 images/s.

| Contrôle | Prise |
| --- | --- |
| [Huit poses sur une foulée](docs/proofs/E9.1-ter/foulee.png) | De 240 à 1 080 ms, tous les 120 ms |
| [Arrêt](docs/proofs/E9.1-ter/arret.png) | Relâchement à 1 600 ms, à 25,60 m, puis 200 et 600 ms après |
| [Duel](docs/proofs/E9.1-ter/duel.jpg) et [pétrification](docs/proofs/E9.1-ter/pierre.png) | P1 et P2 en marche à 720 ms, puis figés à 2 480 ms, à 39,36 m |
| [WebGL et repli Canvas](docs/proofs/E9.1-ter/rendus.png) | Les mêmes poses dans les quatre combinaisons de rendu et de simulation. Une compilation séparée désactive uniquement `simulateCape`. La version livrée le garde actif. |

**Recouvrement.** Le [contrôle des masques](scripts/check-sleeve.mjs) compare les pixels opaques transmis au shader en solo. Pour chaque ligne entre les hauteurs de repos du coude et du poignet, il vérifie si le milieu de la manche d’E9.1 bis reste visible. Sur [122 masques](docs/proofs/E9.1-ter/masques.json), la proportion moyenne est de 49,3 % et varie de 45,9 à 55,3 %. Aucun pixel opaque de manche détecté au-dessus du coude. Les pixels opaques du gant et de la lanterne occupent exactement les mêmes positions avant et après. La planche des rendus permet de vérifier visuellement le repli et les deux statues.

**Physique.** Les [tests de la cape](tests/cape.test.ts) mesurent aussi les distances en 3D à l’axe du bras et au centre du coude, indépendamment de la correction de profondeur. Le [relevé complet](docs/proofs/E9.1-ter/physique.json) provient de `VITE_CAPE_REPORT=1` avec `npm test -- tests/cape.test.ts --reporter=verbose --no-color`.

| Essai | Résultat |
| --- | --- |
| 10 min simulées, 72 001 poses de 110 points | 7 967 contacts ponctuels avec le bras et 28 114 avec le coude. Aucune pénétration mesurable. L’écart numérique minimal vaut −8,9 × 10⁻¹⁶ unité pour une tolérance de 10⁻⁸. Les genoux gauche et droit touchent le drap respectivement 10 951 et 1 068 fois. |
| Longueurs des fils | Variation maximale de 0,76 % sur les colonnes et 0,68 % sur les rangées, sous le seuil de 3 %. Écart nul aux attaches. Aucun des 880 triangles ne se retourne sur les 720 poses contrôlées. |
| Huit arrêts et pétrification | Stabilisation à 550 ms dans les huit cas, sous les 600 ms demandées. À la prise, les coordonnées du tissu restent exactement celles de la dernière pose. |
| Cadences simulées et appuis | Écart nul entre les 31 poses communes à 30, 60 et 144 images/s. Les [34 appuis et déclenchements sonores](docs/proofs/E9.1-ter/contacts.json) ont les mêmes horodatages qu’en E9.1 bis en solo, HARD et duel. |

**[Cadence en duel](docs/proofs/E9.1-ter/cadence.json).** Chrome 159, Radeon intégrée, 1 920 × 1 080. Le [script de mesure](scripts/crypt-fps.mjs) relève dix secondes par essai après échauffement. Les deux seuils sont dépassés, y compris sur la seconde la plus lente.

| Processeur | Moyenne | En déplacement | Seconde la plus lente | Seuil |
| --- | ---: | ---: | ---: | ---: |
| Normal | 138,59 images/s | 135,11 | 133,99 | 60 |
| Ralenti 4× dans Chrome | 138,30 images/s | 134,94 | 132,09 | 50 |

La compilation TypeScript et Vite réussit. Les empreintes des fichiers produits par une seconde compilation concordent avec celles de la version mesurée. Pour reproduire les prises, `node scripts/check-sleeve.mjs` utilise le build d’E9.1 bis dans `SLEEVE_BEFORE`, le build courant dans `dist` et la variante sans simulation dans `SLEEVE_FALLBACK`.

### Sortie de `npm test`

```text
> eye-contact@0.1.0 test
> vitest run


 RUN  v5.1.2 .


 Test Files  15 passed (15)
      Tests  86 passed (86)
   Start at  11:49:42
   Duration  5.03s (tests 88%, import 6%, transform 4%, worker 2%)
```

### Non vérifié

Contrôles effectués sous Chrome local. Pas d’essai sur une autre machine de stand ni de validation visuelle par Laïd. Aucune vidéo de soumission réenregistrée et aucune endurance lancée. E9.2 reste en attente.

## Ouverture d'E9.1 ter, avant E9.2 — le bras passe sous la cape — 26 décembre 2026

Remarque de Laïd : le bras devrait être en partie sous la cape. Aujourd'hui, `walker.ts` peint la manche **après** la cape : elle part de l'épaule et reste posée dessus sur toute sa longueur. Une cape couvre l'épaule et le haut du bras.

### E9.1 ter — à livrer, et rien d'autre

1. **Ordre** : la manche est peinte avant la cape. La pèlerine et la capuche restent au-dessus. **Le bras sort par le bord droit de la cape.** On voit le gant et environ la moitié basse de l'avant-bras. L'épaule, le bras et le coude sont couverts.
2. **Le bras soulève le tissu** : inverser l'ordre ne suffit pas. Le bras et le coude deviennent des volumes de collision dans `cape.ts`, comme les jambes. La cape repose dessus, forme une bosse douce au coude et retombe de l'autre côté. Élargir le patron du côté droit si le tissu manque. Pas de second bras visible à gauche.
3. **Bord de la cape** : il s'écarte autour de l'avant-bras et suit son balancement. Ombre portée douce de la cape sur la manche à l'endroit où elle sort, pour qu'on lise bien ce qui est dessous.
4. **Lanterne et gant** : toujours entièrement visibles, devant la cape. La lanterne éclaire le bord du tissu proche.
5. Même ordre et même silhouette dans le repli Canvas, à la pétrification et avec `simulateCape` à `false`.
6. Longueurs du bras, foulée, sons, couleurs, arrêt en 600 ms au plus et moteur inchangés. Les seuils et les tests d'E9.1 bis restent valables, avec le bras ajouté aux collisions : aucun point de tissu dans le bras, aucun bout de manche qui traverse la cape.

**Preuves** : gros plan avant/après, planche de huit poses sur une foulée, arrêt, pétrification, duel, GIF court, cadence en duel, `npm test`. Ni vidéo ni endurance. Commit, puis arrêt.

## Livraison E9.1 bis — physique de la cape et couleurs du tissu — 26 décembre 2026

### Vérifié

La [simulation](src/render/cape.ts) est activée. Elle utilise 11 colonnes et 10 rangées de points en trois dimensions. Les épaules entraînent la première rangée. Les 99 autres points réagissent à la gravité, à la résistance de l’air, aux tensions du tissu et aux contacts avec le buste, les jambes et le sol. Les genoux repoussent les plis au contact. L’intégration de Verlet avance par pas fixes de 1/120 s. Le [maillage](src/render/cape-mesh.ts) fournit les normales, la courbure et les coordonnées du grain au shader. Son contour sert aussi au repli Canvas.

**Mouvement.** [GIF en gros plan](docs/proofs/E9.1-bis/cape.gif) · [Comparaison synchronisée avec E9.1](docs/proofs/E9.1-bis/comparaison.gif) · [Chronologie](docs/proofs/E9.1-bis/cape.json). Les deux GIF durent 10 s, soit 250 images à 25 images/s. Le jeu est piloté au clavier à 50 images/s. Le montage maintient la première image pendant 0,80 s supplémentaire et la dernière pendant 0,12 s. Les arrêts ont lieu à 32,64 et 61,44 m, la prise à 88,02 m. Dans chaque rendu, dix images de la statue comparées sur 360 ms donnent zéro pixel modifié. Les tests comparent aussi la grille avant la pétrification à celle de la statue.

**Contrôles automatiques.** [Tests de la cape](tests/cape.test.ts) · [Mesures des fils et des collisions](docs/proofs/E9.1-bis/physique.json). Les longueurs mesurées additionnent les distances 3D entre voisins. La variation est le rapport du maximum au minimum, diminué de 1 et exprimé en pourcentage.

| Essai | Résultat |
| --- | --- |
| 10 min simulées, 72 001 poses | Variation maximale de 0,83 % sur les 11 colonnes et 0,17 % sur les 10 rangées. Seuil de 3 %. |
| Épaules et collisions | Écart nul aux attaches. Aucune pénétration du buste ou des jambes. Les deux genoux entrent en contact. Marge minimale de 1,05 unité entre les points et le sol. |
| Huit relâchements | Le corps s’immobilise dès le relâchement. L’ourlet poursuit son mouvement et se pose à 550 ms dans les huit cas, sous les 600 ms demandées. |
| 30, 60 et 144 images/s | Écart nul entre les coordonnées des 110 points aux 31 instants communs, arrêts et reprises compris. Aucun des 880 triangles ne se retourne sur les 720 poses contrôlées. |
| Redémarrages et image tardive | Retour en duel et nouveau niveau identiques à un départ neuf. Un retard de 2 s produit le même état que 50 ms de jeu, y compris pendant les 60 pas suivants. |

**Couleurs.** La capuche, la pèlerine, la manche et la cape sont bleu pétrole en solo, en HARD et pour P1, rouille pour P2. Le gant et la lanterne conservent leurs matériaux. Les couleurs de la colonne A ont été légèrement atténuées. Le fichier de référence est resté intact. La teinture disparaît à la prise et la pierre conserve ses fissures et son éclairage. Les nouveaux plis changent la répartition des ombres.

| Scène en 1 920 × 1 080 | E9.1 | E9.1 bis |
| --- | --- | --- |
| Départ, 0 m | [Avant](docs/proofs/E9.1-bis/laine-avant-depart.jpg) | [Après](docs/proofs/E9.1-bis/laine-apres-depart.jpg) |
| Mi-parcours, 50,13 m | [Avant](docs/proofs/E9.1-bis/laine-avant-milieu.jpg) | [Après](docs/proofs/E9.1-bis/laine-apres-milieu.jpg) |
| Duel, 26,13 et 9,07 m | [Avant](docs/proofs/E9.1-bis/laine-avant-duel.jpg) | [Après](docs/proofs/E9.1-bis/laine-apres-duel.jpg) |
| Prise, 39,61 m | [Avant](docs/proofs/E9.1-bis/laine-avant-pierre.jpg) | [Après](docs/proofs/E9.1-bis/laine-apres-pierre.jpg) |

[Planche des 24 gros plans, WebGL et Canvas](docs/proofs/E9.1-bis/laine.png) · [Médianes RVB sur six zones](docs/proofs/E9.1-bis/laine.json). Les pixels opaques du pan gauche, à l’opposé de la lanterne, donnent en WebGL (37, 64, 76) au départ, (40,5, 71, 85) à mi-parcours, (34, 60, 71) en HARD et (92, 58, 42) pour P2 en duel. À la prise simultanée dans la même pose, les deux joueurs donnent (131, 141, 144). Les teintes ont aussi été contrôlées avec le contexte WebGL du vêtement désactivé.

**Réglage de repli.** Dans `src/render/cape.ts`, passer `simulateCape` à `false` rétablit le mouvement d’E9.1 avec les nouvelles teintes. Une compilation séparée avec ce seul changement a passé les contrôles de couleur. À géométrie identique, la capture de la pierre a la même empreinte SHA-256 qu’en E9.1 et les six médianes de la pierre sont identiques en WebGL et Canvas. Le build livré garde la simulation active.

**Cadence en duel.** Chrome 159 sur Radeon intégrée, 1 920 × 1 080, 10 s par mesure après échauffement. Les deux seuils sont dépassés, y compris sur la seconde la plus lente. [Relevé de cadence](docs/proofs/E9.1-bis/cadence.json).

| Processeur | Moyenne | En déplacement | Seconde la plus lente | Seuil |
| --- | ---: | ---: | ---: | ---: |
| Normal | 137,69 images/s | 135,44 | 130,09 | 60 |
| Ralenti 4× dans Chrome | 138,69 images/s | 134,86 | 124,00 | 50 |

Les [34 contacts et déclenchements sonores](docs/proofs/E9.1-bis/contacts.json) ont les mêmes horodatages qu’en E9.1 en solo, HARD et duel. La projection des bottes reste à 14 %. Aucun changement dans le moteur, les scores, les fichiers audio ou les réglages de difficulté.

La compilation TypeScript et Vite réussit. Les empreintes des fichiers produits par `npm run build` concordent avec celles du build mesuré. Les scripts [de mouvement](scripts/check-cape.mjs) et [de couleur](scripts/check-wool.mjs) utilisent le build de `957d7b2` comme référence, via `CAPE_BEFORE` et `WOOL_BEFORE`. Le relevé physique s’obtient avec `VITE_CAPE_REPORT=1` et `npm test -- tests/cape.test.ts --reporter=verbose --no-color`.

### Sortie de `npm test`

```text
> eye-contact@0.1.0 test
> vitest run


 RUN  v5.1.2 .


 Test Files  15 passed (15)
      Tests  86 passed (86)
   Start at  11:35:53
   Duration  4.61s (tests 86%, import 6%, transform 5%, worker 2%)
```

### Non vérifié et périmètre

L’appréciation du poids de la laine et du glissement éventuel des bottes revient à Laïd. Les dix minutes sont simulées. Le matériel du stand et une session réelle de deux heures n’ont pas été testés ici. Aucun réenregistrement des séquences ni changement du README. E9.2 n’a pas été commencé.

## Livraison E9.1 — bras articulé et cape suspendue aux épaules — 26 décembre 2026

### Vérifié

Le bras et l’avant-bras pivotent autour de l’épaule et du coude. Le gant prend l’angle de l’avant-bras. L’anse reste au poignet et la lanterne garde son retard. Dans le repère du buste, le déplacement maximal de la main passe de 5,12 à 3,14 unités, soit une baisse de 39 %.

L’ourlet monte et descend avec les épaules. Son déplacement latéral atteint 3,90 unités de chaque côté et s’amortit en 260 ms après le relâchement. Le rebond vertical du buste passe de 2,90 à 1,50 unité crête à crête. Les deux genoux soulèvent les plis à tour de rôle. Le shader retrouve les coordonnées du tissu au repos pour calculer ensemble le grain et le relief de la cape, de la pèlerine et de la manche.

**Longueurs.** Le [test automatique](tests/drape.test.ts) parcourt quatre foulées de 960 ms à partir de 8, 32, 56 et 80 m. Il déclenche ensuite 960 arrêts à des phases distinctes et suit chacun de 0 à 260 ms inclus. Pas de mesure de 1 ms, soit 3 840 poses de marche et 250 560 poses d’arrêt. Les seuils sont appliqués à la variation entre le minimum et le maximum, rapportée au minimum. [Mesures E9](docs/proofs/E9.1/avant.json) · [Mesures E9.1](docs/proofs/E9.1/apres.json).

| Mesure dans le repère du buste | E9 en marche, min–max | E9.1 en marche et à l’arrêt | Variation en marche E9 → E9.1 | Pire variation sur un arrêt E9 → E9.1 | Seuil |
| --- | ---: | ---: | ---: | ---: | ---: |
| Bras | 16,95–16,95 | 16,95 | 0 → 0 % | 0 → 0 % | 1 % |
| Avant-bras | 12,66–17,42 | 16,77 | 37,62 → 0 % | 32,50 → 0 % | 1 % |
| Cape à gauche | 70,67–89,83 | 71,40 | 27,10 → 0 % | 27,58 → 0 % | 3 % |
| Cape au milieu | 72,50–87,33 | 71,40 | 20,45 → 0 % | 26,66 → 0 % | 3 % |
| Cape à droite | 70,67–89,83 | 71,40 | 27,10 → 0 % | 27,58 → 0 % | 3 % |

Les mesures sont en unités de dessin, avant les effilochures. E9 n’avait pas d’articulations explicites. Les repères de l’épaule et du coude ont été reconstitués sur le commit `9c6d48b`. Une fois le buste incliné, la hauteur projetée en E9.1 varie au maximum de 0,96 % à gauche, 0,19 % au milieu et 0,92 % à droite. La pointe la plus basse reste à 1,11 unité au-dessus du sol.

**Marche et arrêt.** [Planche de huit poses espacées de 120 ms](docs/proofs/E9.1/foulee.png) · [GIF en gros plan](docs/proofs/E9.1/marche-arret.gif) · [Relevé de Chrome](docs/proofs/E9.1/drape.json). Le GIF montre 1,60 s de marche puis 0,80 s après le relâchement à 25,60 m. Décodage vérifié sur 120 images en 300 × 420. Dans les deux duels de contrôle, les deux statues sont identiques pixel par pixel au sein de chaque rendu, en WebGL puis en Canvas après perte volontaire du contexte de l’habit.

La projection initiale éloignait la botte arrière jusqu’à 19,21 unités sous le bassin. Pour garder les chevilles couvertes, le dessin projette 14 % de l’écart de profondeur entre le pied et le bassin et applique la même projection à l’ombre. La position apparente des appuis sur les dalles change. La foulée, les instants de contact, le moteur, la vitesse et l’audio restent inchangés. Le [contrôle des semelles et du son](docs/proofs/E9.1/contacts.json) retrouve les 34 mêmes contacts et déclenchements qu’en E6.1, dont 10 en solo, 10 en HARD et 14 en duel. Écart maximal avec le premier échantillon sonore de 2,042 ms.

**Cadence en duel.** Chrome 159, Radeon intégrée, 1 920 × 1 080, deux fenêtres de mesure de 10 s après échauffement. Le ralentissement 4× est celui de l’émulation CPU de Chrome. [Relevé complet](docs/proofs/E9.1/cadence.json).

| Processeur | Moyenne | En déplacement | Seconde la plus lente |
| --- | ---: | ---: | ---: |
| Normal | 137,40 images/s | 134,75 images/s | 131,00 images/s |
| Ralenti 4× | 138,09 images/s | 134,21 images/s | 135,08 images/s |

Compilation TypeScript et construction Vite réussies avec `npm run build`.

### Sortie de `npm test`

```text
> eye-contact@0.1.0 test
> vitest run


 RUN  v5.1.2 .


 Test Files  14 passed (14)
      Tests  78 passed (78)
   Start at  11:11:20
   Duration  670ms (tests 61%, import 20%, transform 10%, worker 9%)
```

### Non vérifié et périmètre

Le mouvement de la cape reste lié à la foulée. L’appréciation de son naturel revient à Laïd. Le matériel du stand n’a pas été essayé. Aucun réenregistrement des séquences, aucune modification du README ni nouvelle endurance pour E9.1. Les jalons suivants n’ont pas été commencés.

## Ouverture d'E9.1 bis, après E9.1 et avant E9.2 — une vraie physique pour la cape — 26 décembre 2026

Demande de Laïd : une cape au mouvement plus naturel. E9.1 lui donne une longueur constante, mais son mouvement reste une formule liée à la foulée : elle se balance d'un bloc, toujours pareil. **Finir et commiter E9.1 d'abord** : le bras, le gant et le repère du tissu restent acquis.

**Audit E9.1 (`957d7b2`) : accepté.** Bras, avant-bras et cape à longueur constante, 78 tests, 131 images/s au plus lent. Un point à surveiller par Laïd en jeu : les bottes ne sont plus dessinées à leur profondeur réelle (14 % de l'écart). Elles peuvent donc sembler glisser sur les dalles. Ne rien y changer sans sa demande.

### E9.1 bis — à livrer, et rien d'autre

1. **Tissu simulé.** Petite grille de points reliés (ordre de grandeur : 9 colonnes sur 10 rangs), intégration de Verlet et contraintes de distance, en **trois dimensions**. La première rangée est attachée aux épaules, le reste est libre. Module séparé, sans DOM, sans bibliothèque externe.
2. **Forces** : gravité ; rebond et balancement du buste, transmis par les épaules ; résistance de l'air opposée à la marche, qui pousse la cape vers la caméra ; amortissement. **Collisions** avec le corps, les jambes et le sol : c'est le genou qui pousse le tissu, plus une formule.
3. **Ce qu'on doit voir** : le bas suit avec retard, les plis se forment et se défont, deux pas ne se ressemblent jamais tout à fait. Au départ, la cape traîne puis se gonfle un peu. À l'arrêt, elle continue sur son élan, puis se pose. Laine épaisse et lourde : ni soie, ni drapeau.
4. **Lisibilité du jeu** : à l'arrêt, bottes, buste, bras et capuche sont immobiles tout de suite. Seul le tissu finit sa course, et il est posé en **600 ms au plus**. Un joueur figé ne doit jamais sembler encore en marche.
5. **Pétrification** : la cape se fige dans la forme exacte qu'elle avait à cet instant. L'identité au pixel près des deux joueurs n'est plus exigée ; la matière reste la même.
6. **Rendu** : volumes et plis du shader calculés à partir de la grille. Le grain reste accroché au tissu. Le repli Canvas dessine la même silhouette.
7. **Stabilité** : pas de temps fixe, indépendant de la cadence d'affichage. Remise à zéro propre à chaque départ, retour au départ en duel et changement de niveau. Après une image tardive ou un onglet masqué, aucun sursaut. Mêmes entrées, même résultat. Aucun effet sur le moteur, les pas ou les scores.

8. **Couleur du vivant** (choix de Laïd, car le gris donne l'impression que le personnage est déjà pétrifié). Référence locale, en lecture seule : `docs/style-ref/couleurs-cape.png`, **colonne A**.
   - P1, solo et HARD : **bleu pétrole**. P2 : **rouille**. Capuche, pèlerine, cape et manche ; gant et lanterne inchangés.
   - Teintes un peu plus sourdes que sur la planche : laine teinte et usée, plus sombre vers l'ourlet. Le contre-jour et la lanterne modèlent toujours le tissu.
   - La cape doit rester franchement colorée au départ, à mi-parcours et loin de la lanterne, jamais grise.
   - À la pétrification, toute couleur disparaît : la pierre actuelle ne change pas.
   - Même traitement dans le repli Canvas. Ce point vaut **même si la simulation est abandonnée** au profit de la cape d'E9.1.
   - Preuves : départ, mi-parcours, duel et prise, avant et après.

**Seuils** : longueur du tissu, mesurée dans l'espace simulé, constante à 3 % près ; cela remplace le seuil à l'écran d'E9.1 pour la cape, car un tissu qui recule paraît plus court. Aucun point sous le sol ni dans le corps. 60 images/s en 1080p en duel, 50 avec le processeur ralenti 4×.

**Porte de sortie** : garder la cape d'E9.1 derrière un réglage unique dans le code. Si la simulation tremble, traverse le corps ou ne tient pas la cadence, livrer E9.1 et le dire.

**Preuves** : tests (longueur, stabilité sur 10 minutes simulées, arrêt sous 600 ms, remise à zéro, résultat identique à 30, 60 et 144 images/s), GIF en gros plan de dix secondes avec départ, marche, arrêt et prise, comparaison côte à côte avec E9.1, cadence, `npm test`. Pas de vidéo ni d'endurance ici : elles restent en fin d'E9.2. Commit, puis arrêt.

## Ouverture d'E9.1 — la cape et le bras ne doivent plus s'étirer — 26 décembre 2026

**Décision écrite de Laïd : le gel graphique d'E9 est levé pour ce seul point.** Sa remarque : le poignet et la cape semblent en élastique, ils s'étirent pendant la marche.

**Mesures du superviseur**, en rejouant `gait.ts` et les formules de `walker.ts` sur une foulée complète, en solo, à quatre distances (résultat identique partout) :
- **Avant-bras** : la main bouge, l'épaule et le coude sont fixes. La distance coude-poignet passe de 12,7 à 17,4 unités, soit **38 % d'allongement**. Le gant ne tourne pas avec l'avant-bras.
- **Cape** : le haut suit le rebond du buste, l'ourlet suit les chevilles. La hauteur au milieu passe de 72,5 à 87,3 unités, soit **20 %**, et chaque côté varie de **27 %**.
- **Grain du tissu**, à vérifier : dans `cloak.frag`, il est calculé en coordonnées du buste. Il ne suit donc ni la manche ni l'ourlet, et peut renforcer l'impression de glissement.

### E9.1 — à livrer, et rien d'autre

1. **Bras rigide en deux segments.** Longueurs bras et avant-bras constantes. L'épaule entraîne le balancement, le coude se déduit des deux longueurs, la main suit. Balancement plus faible qu'aujourd'hui : il porte une lanterne. Le gant s'oriente avec l'avant-bras. La lanterne reste suspendue à la main, avec son retard actuel.
2. **Cape de longueur constante.** Elle pend des épaules : l'ourlet monte et descend avec le buste, et ne suit plus les chevilles. Le mouvement vient d'un balancement latéral en retard, plus ample en bas qu'en haut, et des plis poussés par le genou. Les bottes apparaissent et disparaissent sous l'ourlet. Les deux côtés ne montent plus indépendamment.
3. **La matière suit le tissu.** Grain et plis accrochés à la cape et à la manche, sans glisser dessus.
4. **Buste** : si le rebond paraît trop fort une fois la cape rigide, le réduire. Foulée de 960 ms, contacts au sol, pas sonores, règles et vitesse inchangés. Pas d'ourlet qui traverse le sol ni de jambes découvertes au-dessus de la cheville.
5. Même géométrie dans le shader, le repli Canvas et la pierre. À l'arrêt, le tissu se pose sans changer de longueur.

**Seuils, sur une foulée complète et pendant l'arrêt** : longueur du bras et de l'avant-bras constante à **1 %** près ; hauteur de la cape, au milieu et sur chaque côté, constante à **3 %** près. Un test automatique les vérifie.

**Preuves** : tableau des longueurs avant/après, planche de huit images sur une foulée, GIF de marche puis d'arrêt en gros plan, `npm test`, cadence en duel. **Le réenregistrement vidéo, le README et l'endurance de deux heures passent à la fin d'E9.2** : ne pas les faire ici. Commit, puis arrêt.

## Livraison E9 — voile, prises et endurance interrompue — 26 décembre 2026

### Vérifié

Le voile sombre se dissipe autour de « IT SAW YOU ». Seul le fond du texte a changé dans le rendu. Le texte reste devant le globe et chaque personnage pétrifié. Le gel graphique d’E9 s’applique à cette version et aux neuf prises. La durée, les animations, les sons et les règles sont inchangés.

**Peur.** Même protocole qu’en E7.5, à 666,7 ms en 1 440 × 1 080. Le minimum est mesuré sur tous les pixels du fond sous la zone du texte, glyphes rendus transparents. Le contrôle sans priorité d’affichage reproduit le recouvrement par la pierre. [Mesures et ordre d’affichage](docs/proofs/E9/peur.json).

| Capture | Contraste minimal |
| --- | ---: |
| [Solo](docs/proofs/E9/peur-solo.png) | 5,09:1 |
| [Duel, P1](docs/proofs/E9/peur-duel-p1.png) | 5,09:1 |
| [Duel, P2](docs/proofs/E9/peur-duel-p2.png) | 5,09:1 |
| [Duel, les deux](docs/proofs/E9/peur-duel-deux.png) | 5,09:1 |

**Stand et endurance partielle.** Le serveur de stand renvoyait une erreur 404 pour la police embarquée. Après prise en charge de `.ttf`, il répond 200 en `font/ttf` et Chrome charge Archivo Black. Compilation TypeScript et Vite réussie. [Rapport interrompu](docs/proofs/E9/endurance.json) et [mémoire des processus](docs/proofs/E9/memoire-processus.json).

- Chrome 159, Radeon intégrée, 1 920 × 1 080. Début à 10 h 39 min 06 s, arrêt demandé par Laïd à 11 h 01 min 17 s, heure de Paris, après **22 min 11 s**. Le dernier enregistrement complet à 21 min 13 s couvre **16 cycles** au clavier, chacun avec solo, HARD, duel et retour automatique. Aucun appel externe, aucune erreur ni perte de contexte WebGL consignés sur ces cycles.
- À 6 min 42 s puis 16 min, 6 contextes WebGL, 1 document et 52 écouteurs. Après collecte, le tas JavaScript passe de 3 429 076 à 3 471 712 octets. Les 24 mesures de mémoire privée de l’arbre Chrome vont de 615,45 à 855,71 Mio, avec 784,60 Mio au premier relevé et 835,23 Mio au dernier.

**Prises et README.** Les huit prises ont été remplacées dans `docs/video-raw/` et la neuvième ajoutée. Le [manifeste](docs/proofs/E9/video.json) donne les tailles, les empreintes SHA-256 vérifiées après copie et les mesures audio. Les 73 815 355 octets de MP4 restent locaux selon le réglage Git du projet. Chaque prise contient 900 images H.264 en 1 920 × 1 080 à 60 images/s sur 15 s, avec une piste AAC stéréo à 48 kHz. Contrôles par ffprobe, décodage audio et inspection d’images de chaque séquence.

| Séquences | Contenu contrôlé |
| --- | --- |
| `idle.mp4`, `board.mp4` | Accueil animé silencieux, puis classement dans la fenêtre dédiée avec le score et les initiales EYE. |
| `solo.mp4`, `hard.mp4`, `duel.mp4` | Course, arrivée, absence de consignes en HARD, canaux distincts en duel. |
| `turn.mp4`, `feint.mp4`, `caught.mp4` | Indice et retournement, feinte, pétrification et voile. |
| `long-stare.mp4` | Niveau 4, début du retournement à 2,917 s, regard de 3,417 à 7,483 s, œil de dos à 7,733 s. Balayage dans les deux sens et joueur figé à 46,93 m sur 244 images, soit 4,067 s. |

Le [README](README.md) décrit le jeu actuel et le long regard. Les sections JetBrains tools et AI-assisted workflow sont vides. Nouvelle [capture à 60 m](docs/proofs/E9/gameplay.png) et [boucle de cinq secondes](docs/proofs/E9/gameplay.gif) de 50 images en 640 × 360. Liens locaux contrôlés.

### Sortie de `npm test`

```text
> eye-contact@0.1.0 test
> vitest run


 RUN  v5.1.2 .


 Test Files  13 passed (13)
      Tests  75 passed (75)
   Start at  11:01:26
   Duration  410ms (tests 44%, import 29%, transform 15%, worker 12%)
```

### Non vérifié

Les deux heures d’endurance restent à valider. Le cycle interrompu est exclu des compteurs. Aucune conclusion sur la stabilité à deux heures, la mémoire vidéo dédiée ou le matériel physique du stand.

## Audit E8.3 — ouverture d'E9 : gel graphique et prises finales — 26 décembre 2026

**E8.3 est accepté.** La cape anthracite se détache par la lumière, la pierre claire tranche nettement avec le tissu, la lanterne et le gant appartiennent au même rendu que l'habit. 75 tests, 126 images/s au plus lent en duel.

### E9 — à livrer, et rien d'autre

1. **Dernière retouche graphique : le fond de « IT SAW YOU ».** Le rectangle sombre (`#scare strong::before`) fait encadré d'interface. Le remplacer par un voile sombre aux bords évanouis, sans forme rectangulaire perceptible. Texte toujours au premier plan, contraste d'au moins 4,5:1 dans les quatre cas d'E7.5. Durée, animation et son inchangés.
2. **Gel graphique.** Après ce point, plus aucun changement visuel sans décision écrite de Laïd. Seuls les défauts bloquants se corrigent.
3. **Endurance** : relancer le test de deux heures sur la version gelée. Le dernier date d'E7, avant la brume en bancs et le shader du personnage. Relever les erreurs, la mémoire et les pertes de contexte WebGL.
4. **Réenregistrer les huit séquences** de `docs/video-raw/` sur la version gelée, même format qu'E6.1, et **ajouter `long-stare.mp4`** : un long regard complet, au niveau 4 ou au-delà, joueur figé.
5. **README** : refaire la capture et le GIF, qui montrent encore l'ancien décor. Vérifier que le texte décrit bien le jeu actuel, dont le long regard. Laisser vides les sections « JetBrains tools » et « AI-assisted workflow ».

Preuves : les quatre captures de la peur avec leur contraste, le rapport d'endurance, le manifeste des neuf séquences, `npm test`. Commit, puis arrêt.

## Livraison E8.3 — finitions du personnage — 26 décembre 2026

### Vérifié — rendu en jeu

La ceinture a disparu. En duel, la lumière cyan de P1 et la lumière orange de P2 se retrouvent dans la vitre, sur la cape anthracite et sur les dalles. Les plis de la manche se resserrent au creux du coude et s’allongent vers le poignet. Le shader commun à l’habit, à la lanterne et au gant calcule les reflets du métal sombre, le verre lumineux à cœur chaud, le halo et le relief du cuir. À la prise, l’ensemble passe à la pierre claire et la lanterne s’éteint. [Masque animé](src/render/walker.ts) · [Shader](src/render/cloak.frag)

Sur les captures en 1 920 × 1 080, le niveau de gris médian du dos sur 255 passe de **72 à 43 au départ** et de **76 à 45 à mi-parcours**. Les dalles à gauche donnent respectivement 56 et 55. La pierre passe de 102 à 103. Mesure sur les JPEG convertis en niveaux de gris, dans deux rectangles de 44 × 92 pixels partant de (938, 834) pour le dos et de (818, 834) pour le sol.

### Vérifié — captures avant et après

Chrome a rejoué les mêmes commandes avec la même graine sur E8.2 (`18fa55a`) et E8.3. Les temps, distances, postures et états de l’œil concordent dans les sept scènes contrôlées. La hauteur opaque au départ reste de 293,13 px. Sur l’image 68, le centre du verre retrouve exactement les mêmes coordonnées dans le repère du buste. [Relevé avant](docs/proofs/E8.3/avant.json) · [Relevé après](docs/proofs/E8.3/apres.json) · [Script de capture](scripts/check-outfit.mjs)

| Scène | Instant et distance | E8.2 | E8.3 |
|---|---|---|---|
| Solo au départ | 33 ms · 0 m | [Avant](docs/proofs/E8.3/avant-depart.jpg) | [Après](docs/proofs/E8.3/apres-depart.jpg) |
| Solo à mi-parcours | 4 233 ms · 50,13 m | [Avant](docs/proofs/E8.3/avant-milieu.jpg) | [Après](docs/proofs/E8.3/apres-milieu.jpg) |
| Duel en marche | 1 633 ms · 26,13 m et 9,07 m | [Avant](docs/proofs/E8.3/avant-duel.jpg) | [Après](docs/proofs/E8.3/apres-duel.jpg) |
| Première image de pétrification | 2 483 ms · 39,61 m | [Avant](docs/proofs/E8.3/avant-pierre.jpg) | [Après](docs/proofs/E8.3/apres-pierre.jpg) |
| Gros plan en marche, lanterne proche | 1 133 ms · 18,13 m | [Avant](docs/proofs/E8.3/avant-lanterne-proche.png) | [Après](docs/proofs/E8.3/apres-lanterne-proche.png) |

Lors d’une prise simultanée en duel, les rendus RGBA des deux joueurs pétrifiés sont identiques sur les 172 800 pixels, gant et lanterne compris. Pendant un autre duel, la perte forcée du contexte WebGL commun a déclenché le repli Canvas des deux joueurs dès l’image suivante.

### Vérifié — cadence

Quatre passes de dix secondes après échauffement, avec des marches et des arrêts au clavier, en 1 920 × 1 080 sur GPU AMD Radeon intégré dans Chrome 159.0.8154.59. En duel, la seconde complète la plus lente atteint **126,13 im/s** en CPU normal et **126,99 im/s** en CPU ralenti 4×, pour des seuils respectifs de 60 et 50 im/s. [Relevé de cadence](docs/proofs/E8.3/cadence.json)

| Mode | CPU | Moyenne (im/s) | En marche (im/s) | Minimum sur une seconde (im/s) |
|---|---|---:|---:|---:|
| Solo | Normal | 140,10 | 140,06 | 135,97 |
| Duel | Normal | 137,30 | 134,68 | 126,13 |
| Solo | Ralentissement 4× | 141,39 | 139,69 | 136,99 |
| Duel | Ralentissement 4× | 137,29 | 134,65 | 126,99 |

### Vérifié — compilation et tests

La compilation TypeScript et le build de production ont réussi. Le test du repli Canvas vérifie les teintes de la cape, du gant et de la vitre en marche puis en pierre, ainsi que l’apparition des fissures. Les tests de pas contrôlent les contacts des semelles sur cinq secondes de marche et à quatre instants de relâchement. [Test du repli](tests/cloak-fallback.test.ts) · [Tests des pas](tests/footsteps.test.ts)

Sortie de `npm test`

```text
> eye-contact@0.1.0 test
> vitest run


 RUN  v5.1.2 .


 Test Files  13 passed (13)
      Tests  75 passed (75)
   Start at  10:29:14
   Duration  495ms (tests 45%, import 27%, transform 18%, worker 10%)
```

### Non vérifié

La reconnaissance des joueurs depuis la file d’attente et la cadence sur le matériel physique du stand restent à vérifier sur place.

## Audit E8.2 — ouverture d'E8.3 : finir le personnage — 9 décembre 2026

**E8.2 est accepté.** Le saut est net : le volume, les plis et le contre-jour font enfin un personnage du même monde que l'œil et la crypte. 75 tests, 121 images/s au plus lent en duel ralenti 4×, repli Canvas vérifié.

Quatre défauts restent visibles sur les captures.

### E8.3 — à livrer, et rien d'autre

1. **Supprimer la ceinture de couleur** (remarque de Laïd : elle fait motif dessiné sur la cape). En duel, la couleur de la lanterne et sa lumière sur le tissu et le sol suffisent à distinguer les joueurs.
2. **Tissu plus sombre.** La cape est aujourd'hui gris clair, presque blanche : elle fait drap de fantôme, et surtout **elle ressemble trop à la pierre de la pétrification**, qui est elle aussi gris clair. Le tissu devient anthracite (valeur proche de celle des dalles éclairées), et c'est le contre-jour et la lanterne qui le dessinent. La pierre reste claire : le passage du tissu sombre à la pierre claire doit sauter aux yeux.
3. **La manche** est rayée de bandes régulières, comme un bâton. Elle reçoit le même modelé que la cape : plis souples, plus serrés au coude.
4. **La lanterne et le gant sont restés en dessin vectoriel** (aplats et contour noir), et jurent maintenant avec l'habit. Les rendre avec le même shader : armature de métal sombre qui accroche la lumière, vitre lumineuse avec un cœur plus chaud et un léger halo, gant de cuir. À la pétrification, la lanterne devient pierre comme aujourd'hui.

Rien d'autre ne change : silhouette, proportions, animation, pas, ancrage, performances.

Preuves : mêmes captures qu'E8.2 (avant/après, dont la pétrification), gros plan lanterne proche, `npm test`, cadence. Commit, puis arrêt.

## Livraison E8.2 — l’habit éclairé par le shader — 9 décembre 2026

### Vérifié — silhouette et matière

La capuche présente un dos plein, avec une pointe repliée sur le pli central. Le contre-jour froid accroche la pointe, les épaules et des portions du bord de la pèlerine. La cape s’évase jusqu’à l’ourlet et la bande de taille reste visible de dos en duel. La hauteur opaque au départ mesure **293,13 px sur les deux builds**, aux mêmes lignes du canvas. Dans le dessin au repos, la pointe et le bas de la pèlerine sont séparés d’environ 33 unités sur 108, soit 31 % de la hauteur nominale.

Le personnage fournit le masque animé, la phase de foulée, le balancement, la hauteur de l’ourlet et la position du verre. Un seul contexte WebGL sert les deux habits. Le shader calcule les normales des volumes et des plis, le grain de laine, l’usure du bas de cape et la lumière ambiante de la brume. La prise fait passer ce même matériau à la pierre fissurée. Lors d’une prise simultanée à 2 483 ms, les deux rendus de 480 × 360 pixels coïncident sur les **172 800 pixels**. [Masque et animation](src/render/walker.ts) · [Contexte partagé](src/render/cloak.ts) · [Shader de l’habit](src/render/cloak.frag)

### Vérifié — captures et marche

Chrome a rejoué les mêmes commandes avec la même graine en 1 920 × 1 080 sur E8.1 (`f84b6be`) et E8.2. Le contrôle a comparé les temps, les distances, les postures et l’état de l’œil. Les quatre scènes E8.2 utilisent le shader WebGL.

| Scène | Instant | E8.1 | E8.2 |
|---|---|---|---|
| Solo au départ, à l’arrêt | 33 ms · 0 m | [Avant](docs/proofs/E8.2/avant-depart.jpg) | [Après](docs/proofs/E8.2/apres-depart.jpg) |
| Solo à mi-parcours, en marche | 4 233 ms · 50,13 m | [Avant](docs/proofs/E8.2/avant-milieu.jpg) | [Après](docs/proofs/E8.2/apres-milieu.jpg) |
| Duel, les deux joueurs en marche | 1 633 ms · 26,13 m et 9,07 m | [Avant](docs/proofs/E8.2/avant-duel.jpg) | [Après](docs/proofs/E8.2/apres-duel.jpg) |
| Première image de pétrification en solo | 2 483 ms · 39,61 m | [Avant](docs/proofs/E8.2/avant-pierre.jpg) | [Après](docs/proofs/E8.2/apres-pierre.jpg) |

En marche, l’écart horizontal mesuré entre le centre du verre et le bord de la cape à la même hauteur passe de **4,26 à 10,04 unités**. Un troisième gros plan reprend exactement la pose proche et coupe uniquement la contribution ponctuelle au shader. La cage reste allumée, la tache cyan sur le pan droit disparaît. Le GIF couvre 1,33 s de marche puis 1 s après le relâchement, soit 70 images à 30 images/s. [Gros plan en marche](docs/proofs/E8.2/habit-en-marche.png) · [Lanterne proche](docs/proofs/E8.2/lanterne-proche.png) · [Lanterne éloignée](docs/proofs/E8.2/lanterne-eloignee.png) · [Même pose, apport ponctuel coupé](docs/proofs/E8.2/lanterne-sans-apport.png) · [Marche puis arrêt](docs/proofs/E8.2/marche-arret.gif)

### Vérifié — lisibilité sur captures et contraste indicatif

Au départ et à mi-parcours, le sommet éclairé, les épaules puis l’évasement permettent de suivre la silhouette. Des portions de l’ourlet se fondent dans les dalles. En duel, la ceinture et la lumière sur le pan droit distinguent P1 cyan de P2 orange. La méthode E8.1 compare chaque capture au décor seul au même instant. Elle relève le meilleur contraste de bord sur trois unités de dessin, à gauche et à droite de dix hauteurs. Les valeurs suivantes résument ces vingt rapports de luminance par personnage. [Relevé avant](docs/proofs/E8.2/avant.json) · [Relevé après](docs/proofs/E8.2/apres.json)

| Silhouette E8.2 | Minimum | Médiane | Maximum |
|---|---:|---:|---:|
| Solo au départ | 1,15:1 | 1,55:1 | 3,39:1 |
| Solo à mi-parcours | 1,14:1 | 1,60:1 | 5,62:1 |
| Duel P1 | 1,06:1 | 2,05:1 | 2,86:1 |
| Duel P2 | 1,03:1 | 2,26:1 | 3,25:1 |

### Vérifié — cadence

Quatre passes de dix secondes après échauffement, avec des marches et des arrêts au clavier, en 1 920 × 1 080 sur GPU AMD Radeon intégré dans Chrome 159.0.8154.59. En duel, la seconde complète la plus lente atteint **134,07 im/s** en CPU normal et **120,98 im/s** en CPU ralenti 4×, pour des seuils respectifs de 60 et 50 im/s. [Relevé de cadence](docs/proofs/E8.2/cadence.json)

| Mode | CPU | Moyenne (im/s) | En marche (im/s) | Minimum sur une seconde (im/s) |
|---|---|---:|---:|---:|
| Solo | Normal | 139,89 | 140,27 | 126,00 |
| Duel | Normal | 138,19 | 134,43 | 134,07 |
| Solo | Ralentissement 4× | 141,60 | 140,07 | 127,00 |
| Duel | Ralentissement 4× | 137,29 | 134,63 | 120,98 |

### Vérifié — repli et tests

Le test Vitest refuse la création du contexte WebGL et vérifie que le rendu Canvas compose l’habit, applique la couleur de ceinture puis dessine les fissures à la prise. Dans Chrome, la perte forcée du contexte de l’habit pendant un duel fait passer les **deux joueurs** de WebGL à Canvas dès l’image suivante. La compilation TypeScript et le build de production ont réussi. [Test du repli](tests/cloak-fallback.test.ts) · [Contrôle en navigateur](scripts/check-outfit.mjs)

Sortie de `npm test`

```text
> eye-contact@0.1.0 test
> vitest run

 RUN  v5.1.2 .

 Test Files  13 passed (13)
      Tests  75 passed (75)
   Start at  22:00:15
   Duration  491ms (tests 41%, import 27%, transform 23%, worker 10%)
```

### Non vérifié

La lisibilité depuis la file d’attente, l’appréciation de Laïd en jeu et la cadence sur le matériel physique du stand restent à vérifier sur place.

## Audit E8.1 — ouverture d'E8.2 : le personnage rendu comme l'œil — 9 décembre 2026

**E8.1 est accepté techniquement** (74 tests, 139 images/s, joueurs distincts, pétrification identique), **mais Laïd trouve le rendu étrange.** Diagnostic du superviseur sur le gros plan et les captures :

1. **Le contour clair autour de la silhouette** fait un autocollant posé sur un décor peint. C'est la cause principale. Il vient en partie de l'exigence de contraste de 3:1 posée par le superviseur, qui est retirée sous cette forme.
2. **La capuche montre son ouverture noire alors que le personnage est vu de dos.** L'œil ne sait plus s'il le voit de face ou de dos.
3. **Les proportions de figurine** : la capuche et la pèlerine occupent près de la moitié de la hauteur, la cape descend en rectangle à bords verticaux, sans épaules.
4. **Le rendu en aplats à bords nets** jure avec le décor peint et l'œil réaliste.

### E8.2 — le personnage rendu comme l'œil, et rien d'autre

**Décision de Laïd (9 décembre) : l'habit passe d'un dessin vectoriel Canvas 2D à un rendu WebGL par pixel, sur le modèle de `globe.frag`.** Objectif : un seul langage visuel pour l'œil et le personnage, et un personnage détaché du décor par la lumière, pas par un contour.

**Architecture imposée**
- La **silhouette et l'animation restent calculées comme aujourd'hui** dans `walker.ts` et `gait.ts` : démarche, foulée, contacts et pas sonores, balancement et ourlet de cape, pli, bras, lanterne, ancrage au sol, pétrification. Elles produisent un masque et des paramètres (phase de foulée, balancement, côté de la lanterne, état pierre).
- Un **shader de fragment** (par exemple `src/render/cloak.frag`) calcule l'intérieur du masque pixel par pixel :
  - **volume** : normales d'un corps sous une cape (cône évasé pour la cape, ellipsoïde pour la capuche, arrondi des épaules sous la pèlerine) ;
  - **plis** : relief procédural vertical qui part des épaules et s'élargit vers l'ourlet, animé par la phase de foulée et le balancement, et qui se pose à l'arrêt comme le fait l'ourlet aujourd'hui ;
  - **matière** : grain de laine usée par bruit procédural, plus sombre et plus élimé vers le bas ;
  - **lumières** : (a) contre-jour froid venu du fond, qui dessine un liseré sur la capuche, les épaules et le bord de la pèlerine ; (b) lanterne en lumière ponctuelle, cyan pour P1 et orange pour P2, atténuée avec la distance et qui suit son balancement ; (c) faible lumière ambiante reprise de la brume ;
  - **pierre** : à la pétrification, le même shader passe en matériau pierre (grain minéral, fissures), éclairé par les mêmes lumières, sans couleur de joueur. Les deux joueurs pétrifiés dans la même pose restent identiques.
- **Un seul contexte WebGL** pour tous les personnages, ou une solution qui ne multiplie pas les contextes. Repli SVG/Canvas si WebGL échoue, comme pour l'œil.

**Corrections de forme (silhouette)**
1. **Aucun contour.**
2. **Capuche vue de dos** : pleine, pointe qui retombe vers l'arrière. Aucune ouverture ni zone noire visible de dos.
3. **Proportions** : capuche et pèlerine sur environ 30 % de la hauteur, épaules lisibles, cape **évasée en A** jusqu'à l'ourlet effiloché. Hauteur totale à l'écran inchangée.
4. Ceinture de couleur du joueur conservée, un peu plus fine, éclairée par le shader comme le reste.

**Contraintes** : 60 images/s tenues en 1080p et au moins 50 images/s en CPU ralenti 4×, en duel ; aucune image ni texture externe ; aucune modification de `src/engine/` ; pas de réenregistrement vidéo. La silhouette doit se lire au premier coup d'œil au départ, à mi-parcours et en duel (jugement sur captures, plus contraste mesuré à titre indicatif).

**Preuves** : mêmes captures qu'E8.1 (avant/après aux mêmes instants, dont la pétrification), gros plan en marche avec et sans lanterne proche du tissu, séquence de marche puis d'arrêt, cadence normale et ralentie, `npm test` avec un test du repli. Commit, puis arrêt.

## Livraison E8.1 — le nouvel habit du personnage — 9 décembre 2026

### Vérifié — habit et mouvement

La cape en tissu anthracite porte cinq plis verticaux et deux déchirures dans l’ourlet effiloché. La pèlerine couvre le haut des bras. Son col reste fixé aux épaules tandis que son bord libre suit le buste avec un léger retard. La pointe de la capuche se replie sur le dos et laisse voir sa doublure noire. À la taille, la bande est cyan pour P1 et ocre orangé pour P2. Le liseré côté main suit le verre de la lanterne et la teinte se diffuse au bas de la cape.

La séquence couvre 1,33 s de marche au clavier puis 1 s après le relâchement. Les 70 images du GIF à 30 images/s montrent les bottes, l’appui du genou sur le tissu et la retombée des deux épaisseurs. Les tests de pas comparent les sons aux contacts des semelles sur cinq secondes de marche et à quatre instants de relâchement. [Gros plan en marche](docs/proofs/E8.1/habit-en-marche.png) · [Marche puis arrêt](docs/proofs/E8.1/marche-arret.gif)

### Vérifié — captures avant et après

Chrome a rejoué les mêmes commandes avec la même graine sur le build E8 (`fa43e24`) et sur E8.1, en 1 920 × 1 080. Le contrôle compare l’image de simulation, le temps, la distance et la posture de chaque joueur ainsi que l’état de l’œil.

| Scène | Temps et position | E8 | E8.1 |
|---|---|---|---|
| Solo au départ | 33 ms · 0 m, à l’arrêt | [Avant](docs/proofs/E8.1/avant-depart.jpg) | [Après](docs/proofs/E8.1/apres-depart.jpg) |
| Solo à mi-parcours | 4 233 ms · 50,13 m, en marche | [Avant](docs/proofs/E8.1/avant-milieu.jpg) | [Après](docs/proofs/E8.1/apres-milieu.jpg) |
| Duel | 1 633 ms · P1 à 26,13 m, P2 à 9,07 m, tous deux en marche | [Avant](docs/proofs/E8.1/avant-duel.jpg) | [Après](docs/proofs/E8.1/apres-duel.jpg) |
| Première image de la prise en solo | 2 483 ms · 39,61 m, pétrifié | [Avant](docs/proofs/E8.1/avant-pierre.jpg) | [Après](docs/proofs/E8.1/apres-pierre.jpg) |

En duel, une prise simultanée à 2 483 ms fige P1 et P2 à 39,47 m. Le contrôle compare les deux rendus RGBA en pierre, lanterne éteinte et fissures comprises. Les **172 800 pixels** sont identiques, y compris ceux de la ceinture, du liseré et de la pèlerine. [Relevé E8.1](docs/proofs/E8.1/apres.json)

### Vérifié — contraste sur le décor réel

Pour chaque pose, le contrôle prend deux captures PNG de la même image de jeu, l’une avec les personnages, l’autre avec le décor seul. Dix coupes horizontales vont de la capuche au bas de la cape. Sur chaque bord, le contrôle relève le contraste de luminance le plus élevé dans les trois unités de dessin qui suivent le contour opaque. Le tableau donne le **minimum de ces vingt mesures** par silhouette. La valeur la plus basse en E8.1 est **3,011:1** en solo à mi-parcours. [Mesures E8](docs/proofs/E8.1/avant.json) · [Mesures E8.1](docs/proofs/E8.1/apres.json) · [Script de vérification](scripts/check-outfit.mjs)

| Pose | Minimum E8 | Minimum E8.1 |
|---|---:|---:|
| Solo au départ | 1,045:1 | 3,874:1 |
| Solo à 50,13 m | 1,033:1 | 3,011:1 |
| Duel au départ, P1 / P2 | 1,062 / 1,027 | 4,996 / 3,913 |
| Duel à 50,13 m, P1 / P2 | 1,031 / 1,102 | 4,379 / 4,662 |
| Duel à deux distances, P1 / P2 | 1,008 / 1,117 | 4,307 / 4,467 |

### Vérifié — cadence

Quatre passes de dix secondes après échauffement, en 1 920 × 1 080, avec Chrome 159.0.8154.59 et le GPU AMD Radeon intégré. La colonne de droite donne la seconde complète la plus lente. [Relevé de cadence](docs/proofs/E8.1/cadence.json)

| Mode | CPU | Moyenne (im/s) | En marche (im/s) | Minimum sur une seconde (im/s) |
|---|---|---:|---:|---:|
| Solo | Normal | 139,79 | 140,33 | 129,40 |
| Duel | Normal | 139,89 | 137,54 | 135,07 |
| Solo | Ralentissement 4× | 141,29 | 140,14 | 125,99 |
| Duel | Ralentissement 4× | 139,79 | 137,41 | 137,00 |

### Vérifié — compilation et tests

`npm run build` a compilé TypeScript et produit les deux pages du jeu. Sortie de `npm test` :

```text
> eye-contact@0.1.0 test
> vitest run

 RUN  v5.1.2 .

 Test Files  12 passed (12)
      Tests  74 passed (74)
   Start at  21:37:56
   Duration  458ms (tests 44%, import 24%, transform 23%, worker 9%)
```

### Non vérifié

La lisibilité depuis la file d’attente, la reconnaissance immédiate des joueurs par le public et la cadence sur le matériel physique du stand restent à vérifier sur place.

## Audit E8 — ouverture d'E8.1 : le personnage — 9 décembre 2026

**E8 est accepté.** Les trois cibles de simulation sont tenues (26,40 s pour le joueur hardi, médiane de 67,40 s, 2 parties sur 6 000 au-delà de 180 s), l'œil ne donne aucun faux signal pendant un long regard, et 74 tests passent. Les robots ne s'impatientent pas : l'effet voulu (le joueur qui repart trop tôt) se vérifiera avec de vrais joueurs.

### E8.1 — habiller le personnage, et rien d'autre

Validé par Laïd. Ne changent pas : la démarche, la foulée de 960 ms, les contacts et les pas sonores, le pli, la lanterne, la pétrification, la taille à l'écran et l'ancrage au sol. On ne touche qu'à l'habit et à sa lumière.

1. **Tissu** : sombre, mat et désaturé (gris anthracite tirant sur le brun ou le bleu nuit), avec des plis verticaux ombrés qui suivent le mouvement de la cape. Bas effiloché conservé, plus deux ou trois déchirures irrégulières.
2. **Silhouette en deux couches** : une courte pèlerine sur les épaules, jusqu'à mi-bras environ, par-dessus la longue cape. Elle a son propre léger retard de mouvement.
3. **Capuche** : plus profonde et pointue, la pointe retombant légèrement vers l'arrière. L'intérieur est noir.
4. **Lumière de la lanterne sur l'habit** : un liseré de lumière cyan (P1) ou orange (P2) sur le côté qui porte la lanterne, qui suit le balancement de la lanterne. Le bas de la cape prend la teinte de la brume éclairée.
5. **Couleur du joueur** : une bande de tissu cyan (P1) ou orange (P2) à la taille, visible de dos, assez sombre pour rester dans le ton.
6. **Pétrification** : la nouvelle silhouette (pèlerine, capuche, bande) se pétrifie comme le reste, sans couleur de joueur une fois en pierre.
7. **Lisibilité** : en duel, les deux personnages se distinguent au premier coup d'œil, de dos et en mouvement. Le personnage reste détaché du décor sombre : contraste de sa silhouette d'au moins 3:1 sur le fond réel, au départ et à mi-parcours.

Contraintes d'E7 valables : rendu procédural, aucune image générée, performances, pas de réenregistrement vidéo.

Preuves : captures avant/après aux mêmes instants (solo au départ, solo à mi-parcours, duel, prise avec pétrification), un gros plan du personnage en marche, une courte séquence de marche puis d'arrêt, le contraste de la silhouette, la cadence et `npm test`. Commit, puis arrêt.

## Livraison E8 — le long regard — 9 décembre 2026

### Vérifié — règle et équité

Réglage retenu après simulation : **1 chance sur 8** à chaque ouverture admissible, pour **4 000 à 5 000 ms** de regard. En solo et en HARD, le tirage commence au niveau 4. En duel, le moteur compte les ouvertures complètes de la manche : la troisième est la première admissible. Une feinte ne fait pas avancer ce compteur. Une prise le conserve et une nouvelle manche le remet à zéro. Après un long regard, trois ouvertures normales sont requises, y compris si le niveau ou la manche change entre-temps. [Réglage](src/engine/settings.ts) · [Transitions du moteur](src/engine/game.ts)

Le test de fréquence sélectionne 1 000 longs regards sur 8 000 tirages admissibles régulièrement espacés. Les tests couvrent les bornes de durée, l’espacement, le passage du niveau 3 au niveau 4, la reprise après une prise en duel et le début de la manche suivante. Pendant un long regard immobile, les compteurs du Nerve, son pourcentage et le score conservent leurs valeurs. [Tests du long regard](tests/long-stare.test.ts)

### Vérifié — séquence en jeu

En solo au niveau 8, Chrome a rendu environ **4,20 s d’œil ouvert**. Après 2,6 s commence un balayage horizontal lent, jusqu’à environ **8,4° de chaque côté** dans cette séquence. La pupille se resserre légèrement, puis retrouve sa respiration ordinaire. Le mouvement de recherche se termine 160 ms avant la vraie fermeture. Sur toutes les images ouvertes du relevé WebGL, le pivot de fermeture et l’indice vasculaire sont à zéro. Le GIF dure 4,50 s à 20 images/s et inclut le vrai retournement final. [Séquence du long regard](docs/proofs/E8/long-regard.gif) · [Capture en jeu](docs/proofs/E8/long-regard.png) · [Relevé image par image](docs/proofs/E8/sequence.json)

### Vérifié — simulation avant et après

Les deux versions ont joué les six profils du simulateur, avec les mêmes graines, 1 000 parties par profil et un pas de 25 ms. La colonne « > 180 s » donne le nombre de parties qui dépassent strictement trois minutes. Toutes les parties sont allées jusqu’au résultat. [Simulation avant E8](docs/proofs/E8/simulation-avant.json) · [Simulation E8](docs/proofs/E8/simulation-apres.json)

| Réaction | Profil | Durée médiane avant | Durée médiane après | Niveau médian avant / après | > 180 s avant / après |
|---|---|---:|---:|---:|---:|
| 180 ms | Prudent | 116,01 s | 119,40 s | 9 / 9 | 3 / 2 |
| 180 ms | Audacieux | 58,23 s | 58,29 s | 6 / 6 | 0 / 0 |
| 250 ms | Prudent | 94,96 s | 98,33 s | 7 / 7 | 0 / 0 |
| 250 ms | Audacieux | 46,70 s | 47,19 s | 5 / 5 | 0 / 0 |
| 350 ms | Prudent | 88,50 s | 90,51 s | 7 / 7 | 0 / 0 |
| 350 ms | Audacieux | 26,40 s | 26,40 s | 3 / 3 | 0 / 0 |

Les trois cibles sont atteintes. Le joueur audacieux à 350 ms tient **26,40 s** en médiane, pour un minimum de 20 s. Sur les 2 000 parties à 250 ms réunies, la médiane passe de **66,17 à 67,40 s**, dans la plage de 60 à 120 s. Enfin, **2 parties sur 6 000 (0,033 %)** dépassent 180 s, contre 3 (0,050 %) avant E8, pour un plafond strict de 5 %.

### Vérifié — npm test

```text
> eye-contact@0.1.0 test
> vitest run

 RUN  v5.1.2 .

 Test Files  12 passed (12)
      Tests  74 passed (74)
   Start at  21:26:33
   Duration  395ms (tests 50%, import 27%, transform 14%, worker 10%)
```

### Non vérifié

L’effet du long regard sur l’impatience de joueurs réels et leur lecture de la fermeture depuis la file restent à évaluer sur le stand.

## Ouverture d'E8 — le long regard — 9 décembre 2026

Décision de Laïd (arbitrage du superviseur, donc réglage autorisé). Aujourd'hui, l'œil ouvert observe entre 1,1 s et au plus 2,6 s (`levelParams().stare`, appliqué dans `src/engine/eye.ts`, ligne 63). C'est trop court pour créer le doute. On ajoute un **long regard** rare : l'œil fixe beaucoup plus longtemps, et le piège devient l'impatience du joueur.

### E8 — à livrer, et rien d'autre

1. **Règle**, dans `settings.ts` sous un nom explicite (par exemple `LONG_STARE`) :
   - à partir du **niveau 4**, solo et HARD ;
   - probabilité de **1/8** à chaque ouverture ;
   - durée tirée entre **4 000 et 5 000 ms**, à la place de la durée normale ;
   - jamais deux longs regards de suite : au moins trois ouvertures normales entre deux ;
   - en duel, même règle à partir de la troisième ouverture de la manche (le duel n'a pas de niveau qui monte). Codex indique comment il l'a branché.
2. **Équité** : rien pendant un long regard ne doit ressembler au signal de fermeture ni à l'indice des vaisseaux. Les paupières ne bougent pas avant la vraie fermeture, et la fermeture garde exactement les mêmes indices qu'aujourd'hui.
3. **Animation** : passé 2,6 s, l'œil montre qu'il cherche. Un lent balayage du regard de faible amplitude, et la pupille qui se resserre un peu, puis revient avant la fermeture. Rendu seulement, sans effet sur les règles.
4. **Nerve et score** : inchangés. Le temps où l'œil regarde ne compte déjà pas dans le Nerve, c'est à vérifier par un test.
5. **Simulation** : relancer `scripts/simulation.mjs` (6 profils × 1 000 parties), avec un tableau avant/après. Cibles inchangées : joueur hardi à 350 ms ≥ 20 s ; médiane du joueur moyen entre 60 et 120 s ; **moins de 5 % des parties au-delà de 180 s**. Si une cible saute, réduire d'abord la probabilité (1/10), puis la durée (3,5 à 4,5 s), et rendre compte du réglage retenu.
6. **Tests** : niveau minimal, fréquence sur un tirage déterministe, absence de deux longs regards consécutifs, durée bornée, Nerve inchangé.

Preuves : simulation avant/après, une courte séquence d'un long regard (balayage et pupille), `npm test`. Pas de réenregistrement vidéo. Commit, puis arrêt.

## Décision après essai — 9 décembre 2026

Le superviseur conserve la boucle de jeu et les indices visuels d’E7.5. La séquence de peur reste inchangée en attendant d’autres essais.

## Audit E7.5 — 9 décembre 2026

**E7.5 est accepté.** « IT SAW YOU » passe devant l'œil et les personnages pétrifiés dans les quatre cas (contraste minimal de 4,75:1), et le sillage ne s'ouvre plus devant la botte (0 px sur 483 observations). 67 tests.

Remarque pour une passe de finition, à ne pas traiter seule : le fond sombre derrière le texte est un rectangle aux bords visibles, qui fait encadré d'interface. Il deviendra un voile flou aux bords évanouis lors de la prochaine retouche graphique.

Pas de nouveau jalon tant que Laïd n'a pas joué la version en ligne.

## Livraison E7.5 — texte de la peur au premier plan et départ du sillage sous les pieds — 9 décembre 2026

### Vérifié — quatre prises et contraste de « IT SAW YOU »

Dans Chrome, les quatre prises ont été déclenchées au clavier. Chaque capture mesure **1 440 × 1 080** et montre la peur **667 ms après le surgissement de l’œil**, une fois le texte entièrement apparu. Le test interroge le navigateur aux points où le texte chevauche l’œil et chacun des canvas pétrifiés. Dans les quatre cas, le texte est devant. Rétablir temporairement son ancien ordre d’empilement reproduit le défaut pour chaque personnage pris. [Test d’empilement et de contraste](scripts/check-scare.mjs) · [Relevé des quatre prises](docs/proofs/E7.5/peur.json)

| Prise | Contraste minimal sur le fond réel | Capture |
|---|---:|---|
| Solo | 4,75:1 | [Solo](docs/proofs/E7.5/peur-solo.png) |
| Duel, P1 pris | 4,86:1 | [P1](docs/proofs/E7.5/peur-duel-p1.png) |
| Duel, P2 pris | 4,86:1 | [P2](docs/proofs/E7.5/peur-duel-p2.png) |
| Duel, les deux pris | 4,86:1 | [P1 et P2](docs/proofs/E7.5/peur-duel-deux.png) |

Le changement d’empilement seul donnait encore **1,00:1** sur certaines zones de l’œil. Un fond sombre limité au lettrage et un halo rouge atténué portent le minimum au-dessus de 4,5:1. Le relevé compare la couleur rouge aux pixels du rectangle de texte, glyphes masqués, fond et ombres conservés à la même image. La pétrification, le mouvement de l’œil, l’animation du texte, les durées et le son gardent les paramètres d’E7.4.

### Vérifié — cause de l’ouverture anticipée

Avant correction, la texture marquait à pleine intensité une tranche située jusqu’à **0,392 m devant** la position parcourue. À cela s’ajoutaient le filtrage linéaire et la lecture de la profondeur du banc en hauteur, qui peut projeter la trace devant les bottes. Une éclaircie circulaire autour des pieds se déplaçait aussi vers l’avant. Deux rendus du même instant ont permis d’isoler leurs effets. En solo, la trace seule avançait jusqu’à **20,29 px** et l’éclaircie jusqu’à **32,68 px**. En duel côte à côte, ces maxima étaient de **31,88 px** et **15,04 px**. Le contrôle indépendant de la projection de la dalle au pied du personnage donnait un écart inférieur à **0,04 px** sur les trois parcours. [Mesure avant correction en solo](docs/proofs/E7.5/sillage-avant-solo.json) · [Duel côte à côte](docs/proofs/E7.5/sillage-avant-duel.json) · [Duel avec écart](docs/proofs/E7.5/sillage-avant-duel-ecart.json)

### Vérifié — bord avant, déplacement latéral et fermeture

Chaque voie date le franchissement des tranches déjà parcourues. L’effet monte en **200 ms**, écarte les filets et les resserre sur les côtés, puis la tranche se referme à **1,65 s**. Le rendu utilise la profondeur de la dalle sous le pixel et la position projetée de la semelle avant, avec une marge pour le filtrage. À 23,20 m en solo, le maximum de la trace se situe **3,20 m derrière** le personnage. Au même instant, le banc s’épaissit sur 1 311 des 2 660 pixels modifiés. [Tests de franchissement, de montée et de fermeture](tests/mist-wake.test.ts)

Le contrôle à 1 280 × 720 lit la hauteur des semelles au moment où elles sont tracées. Il compare le tampon de brume réel à celui du même instant avec l’action d’une seule voie neutralisée. Le bord mesuré inclut l’extension possible du filtrage à l’écran. Sur **483 observations** en marche, entre 0,27 m et 99,20 m, **aucun pixel affecté ne précède la botte avant**. Le contrôle détecte un changement d’opacité sur 419 observations. Les autres tombent dans des trouées ou à des instants sans différence d’opacité mesurable. Sur les planches, le trait blanc repère la semelle et le trait cyan le bord du sillage. [Marche en solo](docs/proofs/E7.5/marche-solo.jpg) · [Marche en duel](docs/proofs/E7.5/marche-duel.jpg)

| Parcours | Observations | Avance maximale avant | Avance maximale après |
|---|---:|---:|---:|
| Solo | 100 | 32,68 px | [0 px](docs/proofs/E7.5/sillage-apres-solo.json) |
| Duel, deux voies côte à côte | 200 | 31,88 px | [0 px](docs/proofs/E7.5/sillage-apres-duel.json) |
| Duel, changement de meneur | 183 | 28,55 px | [0 px](docs/proofs/E7.5/sillage-apres-duel-ecart.json) |

### Vérifié — npm test

```text
> eye-contact@0.1.0 test
> vitest run

 RUN  v5.1.2 .

 Test Files  11 passed (11)
      Tests  67 passed (67)
   Start at  08:20:31
   Duration  345ms (tests 45%, import 28%, transform 17%, worker 10%)
```

### Non vérifié

La lisibilité depuis la file d’attente et la perception du sillage sur l’écran physique du stand restent à vérifier sur place.

## Audit E7.4 — ouverture d'E7.5 : « IT SAW YOU » passe derrière le personnage — 9 décembre 2026

**E7.4 est accepté.** La brume est enfin juste : basse, gris bleuté, on devine les dalles à travers, et la ligne d'arrivée reste lisible (perte de contraste maximale de 1,86 %).

**Défaut signalé par Laïd : pendant la peur, le texte « IT SAW YOU » passe derrière le personnage pétrifié.** Cause relevée par le superviseur : dans `#scare`, les canvas `.walker` des joueurs pris sont ajoutés après `<strong>` (`play.ts`, ligne 64) et portent `z-index:1` (`style.css`, ligne 51), alors que `#scare strong` n'a pas de `z-index`. Le personnage est donc peint par-dessus le texte.

### E7.5 — à livrer, et rien d'autre

- Le texte « IT SAW YOU » passe toujours au premier plan de la peur, devant l'œil géant et devant les personnages pétrifiés, en solo comme en duel, pour P1, pour P2 et pour les deux joueurs pris ensemble.
- Si le texte chevauche un personnage, il reste lisible : contraste d'au moins 4,5:1 sur le fond réel, mesuré comme en E7.
- Rien d'autre ne change dans la séquence de peur : durée, animation, son, pétrification.
- Un test vérifie l'ordre d'empilement (texte au-dessus des personnages).

**Deuxième point d'E7.5, remarque de Laïd : la brume disparaît avant le passage du personnage.** Le sillage s'ouvre devant lui au lieu de s'ouvrir sous ses pieds et derrière lui. Pistes relevées par le superviseur, à confirmer par mesure avant de corriger :
- `mist-wake.ts` marque les tranches jusqu'à `Math.ceil(current)`, et l'ouverture y est immédiatement totale ; le filtrage linéaire de la texture étale encore cette ouverture vers l'avant ;
- la conversion distance → `ground.y` dans `ground-mist.frag` est peut-être décalée par rapport à la projection de la caméra de poursuite (`back` et `follow`, modifiés en E7.1), surtout en duel.

Attendu :
- **rien ne s'ouvre devant la botte avant.** L'ouverture commence sous les pieds, grandit en 150 à 250 ms pendant le passage (la brume est poussée de côté, pas effacée), atteint son maximum juste derrière le personnage, puis se referme comme aujourd'hui ;
- même comportement en solo, en duel (deux voies) et à toute distance de la piste.

Preuve : sur une suite d'images en marche, solo et duel, la position à l'écran du bord avant de l'ouverture comparée à celle de la botte avant. Écart toléré : 0 px devant la botte, quelle que soit la distance. Plus un test automatique sur `MistWake` (aucune tranche marquée au-delà de la position courante).

Preuves du premier point : captures de la peur en solo, en duel avec P1 pris, avec P2 pris et avec les deux pris, au moment où le texte est entièrement apparu ; contraste ; `npm test`. Commit, puis arrêt.

## Livraison E7.4 — dosage de la brume et lisibilité de l’arrivée — 9 décembre 2026

### Vérifié — même instant, mêmes positions

Le scénario E7.3 a été rejoué dans Chrome en 1 280 × 720, avec la même graine et les mêmes entrées clavier. À **1,40 s**, P1 se trouve à **16 m** et P2 au départ. Les bancs restent visibles contre les banquettes. Leur base est gris bleuté, leur crête plus claire, et les dalles se distinguent à travers les amas. [Capture E7.3](docs/proofs/E7.3/bancs.png) · [Capture E7.4](docs/proofs/E7.4/bancs.png)

| Opacité à cet instant | E7.3 | E7.4 |
|---|---:|---:|
| Maximum dans la zone de sol relevée en E7.3 | 98,82 % | 49,98 % |
| 99ᵉ percentile dans cette zone | 90,59 % | 37,48 % |
| 95ᵉ percentile dans cette zone | 73,73 % | 22,02 % |
| Maximum dans le cinquième inférieur de l’écran | 68,63 % | 2,75 % |

Les valeurs incluent l’opacité finale du calque. La hauteur maximale possible d’une crête représente **25,6 % de la hauteur du personnage**, sous le pli du genou situé au moins à **26,9 %**. Le réglage porte sur la hauteur dessinée, la couleur et l’opacité. La dérive, les trouées dans chaque banc et la trace laissée par les deux voies conservent les calculs d’E7.3. [Relevé E7.3](docs/proofs/E7.4/capture-e73.json) · [Relevé E7.4](docs/proofs/E7.4/capture.json)

### Vérifié — contraste de la ligne d’arrivée

En 1080p, le contrôle a suivi la course de **0 à 100 m**, avec 101 positions par mode et trois phases de dérive par position. Pour chaque pixel de la bande projetée, sur toute sa largeur à l’écran, il compare la luminance de la ligne à celle de la dalle de part et d’autre. Le rapport de contraste est mesuré sur le décor seul, puis avec la brume au même instant. La plus forte perte observée est de **1,86 %**, pour un plafond de 20 %. [Méthode](scripts/check-mist-finish.mjs) · [Relevé par distance](docs/proofs/E7.4/contraste.json)

| Mode | Comparaisons | Distance de la pire mesure | Contraste sans / avec brume | Contraste conservé |
|---|---:|---:|---:|---:|
| Solo | 9 983 376 | 53,07 m | 2,419:1 / 2,375:1 | 98,19 % |
| Duel | 6 445 116 | 58,13 m | 1,975:1 / 1,939:1 | 98,14 % |

### Vérifié — cadence

Quatre passes de dix secondes après échauffement, en 1 920 × 1 080 sur le GPU AMD Radeon intégré, avec marche et arrêts au clavier dans Chrome 159. [Mesures de cadence](docs/proofs/E7.4/cadence.json)

| CPU | Mode | Moyenne (images/s) | Pendant la marche | Seconde la plus lente |
|---|---|---:|---:|---:|
| Normal | Solo | 140,39 | 140,49 | 132,00 |
| Normal | Duel | 140,20 | 138,77 | 123,99 |
| Ralenti 4× | Solo | 141,59 | 140,06 | 127,00 |
| Ralenti 4× | Duel | 140,00 | 137,54 | 135,00 |

### Vérifié — npm test

```text
> eye-contact@0.1.0 test
> vitest run

 RUN  v5.1.2 .

 Test Files  11 passed (11)
      Tests  66 passed (66)
   Start at  00:29:14
   Duration  306ms (import 34%, transform 29%, tests 24%, worker 13%)
```

### Non vérifié

La lisibilité depuis la file d’attente et la cadence sur le matériel physique du stand restent à vérifier sur place.

## Audit E7.3 — ouverture d'E7.4 : doser la brume — 9 décembre 2026

**E7.3 est accepté sur le principe** : bancs, trouées, dérive, sillage qui se referme en 1,13 s, 66 tests, 122 images/s au plus lent. Mais sur la capture fixe, la brume est passée d'un extrême à l'autre. Elle ressemble à des **nuages de ciel**, blancs, opaques et bombés, et non plus à une brume de crypte. Surtout, **elle masque en partie la ligne d'arrivée**, qui est une information de jeu.

### E7.4 — réglage seul, sans nouvelle technique

1. **Opacité** : diviser par deux environ celle des amas les plus denses. On doit deviner les dalles à travers presque partout.
2. **Hauteur** : la nappe reste basse, sous le genou des personnages. Pas de dômes qui montent jusqu'aux hanches.
3. **Teinte** : un gris bleuté pris dans le contre-jour, plus sombre que le blanc actuel. Le haut des bancs, éclairé par le fond, est plus clair que leur base. Les teintes de lanterne et d'arrivée restent.
4. **Ligne d'arrivée toujours lisible** : aucune portion masquée à plus de 20 % de son contraste, à toute distance.
5. **Premier plan dégagé** : pas d'amas épais dans le dernier cinquième bas de l'écran, pour ne pas voiler MOVE/FREEZE ni le bas des personnages proches.
6. Le mouvement, les trouées et le sillage d'E7.3 restent tels quels.

Preuves : la capture fixe d'E7.3 refaite au même instant, la mesure de contraste de la ligne d'arrivée, la cadence et `npm test`. Commit, puis arrêt.

## Livraison E7.3 — bancs de brume et sillage des personnages — 8 décembre 2026

### Vérifié — bancs et trouées

Au pied des piliers, le long des banquettes et près de l’arrivée, des volutes de hauteurs différentes se chevauchent. Des langues plus basses débordent sur la piste et laissent les dalles apparaître entre les amas. Chaque banc dérive en travers et vers la caméra à sa propre vitesse, tandis que sa crête ondule. La ligne d’arrivée et les lanternes teintent la vapeur à proximité. Sur la capture, à 1,40 s, au moins 10 % des pixels de la zone de sol mesurée sont entièrement dégagés et les 5 % les plus denses atteignent au moins 73,7 % d’opacité. [Capture fixe, 1 280 × 720](docs/proofs/E7.3/bancs.png) · [Prélèvements](docs/proofs/E7.3/passage.json)

### Vérifié — dérive, sillage et visibilité des personnages

Dans le duel filmé, P2 reste au départ, ce qui garde la caméra fixe. À 0,40 s, P1 commence à marcher dans la voie gauche. Il s’arrête à 1,53 s, à 18,13 m. Le sillage se referme tandis que les bancs continuent à dériver des deux côtés. Le GIF dure 4,34 s, avec 65 images. [Séquence de la marche et de l’arrêt](docs/proofs/E7.3/derive-sillage.gif)

Pour isoler le sillage, le contrôle redessine le même instant avec le même éclairage en neutralisant uniquement la trace du passage. À 1,40 s, le passage éclaircit de plus de trois points d’opacité **1 923 pixels** de la zone suivie dans le tampon de brume. Il en reste **297** à 0,47 s après l’arrêt et **aucun** à 1,13 s après l’arrêt. À droite, entre 3,33 et 4,07 s, l’écart absolu moyen d’opacité atteint encore **3,49 points** alors que les deux joueurs sont immobiles. Les tests couvrent aussi l’effacement complet de la trace en 1,65 s et le retour d’un seul joueur au départ. [Relevé horodaté](docs/proofs/E7.3/passage.json) · [Scénario de capture](scripts/check-mist.mjs) · [Tests du sillage](tests/mist-wake.test.ts)

Sur les sept instants prélevés, l’opacité moyenne dans un carré de 5 × 5 pixels centré au contact des pieds atteint au maximum **6,04 %**. Après la séquence, Chrome a affiché P1 pétrifié à 68,53 m, devant la brume. [Relevé des pieds et de la pétrification](docs/proofs/E7.3/passage.json)

### Vérifié — cadence

Build de production, Chrome 159, GPU AMD Radeon intégré. Chaque passe dure dix secondes en 1 920 × 1 080, après échauffement, avec des marches et des arrêts au clavier. Les quatre passes dépassent les seuils E7 de 60 images/s en CPU normal et 50 images/s en CPU ralenti 4×. [Cadence par seconde](docs/proofs/E7.3/cadence.json)

| CPU | Mode | Moyenne (images/s) | Pendant la marche | Seconde la plus lente |
|---|---|---:|---:|---:|
| Normal | Solo | 138,79 | 138,61 | 133,00 |
| Normal | Duel | 138,30 | 134,25 | 122,00 |
| Ralenti 4× | Solo | 140,09 | 138,39 | 125,99 |
| Ralenti 4× | Duel | 136,60 | 133,35 | 127,11 |

### Vérifié — npm test

```text
> eye-contact@0.1.0 test
> vitest run

 RUN  v5.1.2 .

 Test Files  11 passed (11)
      Tests  66 passed (66)
   Start at  23:53:14
   Duration  306ms (import 37%, tests 26%, transform 22%, worker 15%)
```

### Non vérifié

La lisibilité depuis la file d’attente et la cadence sur le matériel physique du stand restent à vérifier sur place.

## Audit E7.2 — ouverture d'E7.3 : la brume au sol doit vivre — 8 décembre 2026

**E7.2 est accepté.** Les flaques reflètent au lieu de faire des trous, et l'accueil reprend la planche avec un œil vivant et grand, les deux cartes de mode et le top 3. Rien à reprendre.

Remarque de Laïd : la brume au sol fait un film droit. Il la voulait mouvante, et plus épaisse par endroits. Corrections attendues :
- des **bancs** de brume plutôt qu'une couche continue : des amas aux bords flous et irréguliers, dont la hauteur varie (bosses, volutes qui roulent), avec des trouées où la dalle réapparaît ;
- des amas épais au pied des piliers, le long des banquettes et autour de la ligne d'arrivée, plus clairsemés au centre de la piste ;
- un mouvement visible : chaque banc dérive lentement en travers et vers la caméra, et les couches n'ont pas la même vitesse, ce qui donne du volume. Le bord supérieur des bancs ondule ;
- **le joueur trouble la brume** : quand un personnage marche, la nappe s'écarte légèrement autour de ses pieds et se referme derrière lui en une à deux secondes ;
- la lanterne et la ligne d'arrivée teintent les bancs qu'elles touchent ;
- les bottes restent lisibles : la brume peut lécher le bas de la cape, sans jamais masquer les pieds ni la pétrification.

Piste d'implémentation, au choix de Codex : des volutes procédurales générées une fois au chargement, posées dans le monde au ras des dalles, projetées avec la perspective et animées, plutôt qu'une couche plein écran. Le budget de performances d'E7 reste valable. Preuves : une capture fixe montrant des amas épais et des trouées, une courte séquence (GIF ou suite de 5 images) montrant la dérive et le sillage d'un personnage, et la cadence.

## Livraison E7.2 — reflets des flaques et écran d’accueil — 8 décembre 2026

### Vérifié — flaques

L’eau laisse transparaître la pierre et renvoie le bleu du chevet, l’orange de la ligne d’arrivée et la lumière de la lanterne à sa position dans le couloir. Un liseré fin accroche les rives orientées vers le chevet. Sur le prélèvement de départ utilisé en E7.1, la luminance moyenne de l’eau passe de **0,00946 à 0,01812**. Son déficit par rapport à la dalle voisine, calculé par `1 − luminance de l’eau / luminance de la dalle`, passe de **71,1 % à 47,2 %**, soit une réduction relative de **33,6 %**. Cette mesure porte sur les mêmes rectangles de l’image de départ. [Coordonnées et valeurs](docs/proofs/E7.2/flaques.json)

Les six paires ont été capturées dans Chrome. Le numéro d’image, les distances, la phase de l’œil et l’intensité du signal vasculaire concordent pour chaque paire. Pendant la prise, le sursaut occupe l’écran. [États E7.1](docs/proofs/E7.2/avant.json) · [États E7.2](docs/proofs/E7.2/apres.json)

| Situation | Instant | E7.1 | E7.2 |
|---|---:|---|---|
| Départ solo | 33 ms | [Avant](docs/proofs/E7.2/avant-depart.jpg) | [Après](docs/proofs/E7.2/apres-depart.jpg) |
| Solo à 50,13 m | 4 233 ms | [Avant](docs/proofs/E7.2/avant-milieu.jpg) | [Après](docs/proofs/E7.2/apres-milieu.jpg) |
| Duel à 26,13 m et 9,07 m | 1 633 ms | [Avant](docs/proofs/E7.2/avant-duel.jpg) | [Après](docs/proofs/E7.2/apres-duel.jpg) |
| Frisson en HARD | 1 133 ms | [Avant](docs/proofs/E7.2/avant-hard.jpg) | [Après](docs/proofs/E7.2/apres-hard.jpg) |
| Œil ouvert | 2 117 ms | [Avant](docs/proofs/E7.2/avant-ouvert.jpg) | [Après](docs/proofs/E7.2/apres-ouvert.jpg) |
| Prise | 2 883 ms | [Avant](docs/proofs/E7.2/avant-prise.jpg) | [Après](docs/proofs/E7.2/apres-prise.jpg) |

### Vérifié — accueil et commandes

Le titre tient sur deux lignes, avec CONTACT en rouge. L’œil du jeu occupe un canevas de **346 × 346 px** dans la crypte animée. Les deux cartes de mode et le classement restent visibles pendant ses gestes. Les captures en **1 920 × 1 080** montrent l’état de repos, puis trois scores de démonstration chargés dans un profil de navigateur temporaire. [Accueil au repos](docs/proofs/E7.2/accueil-repos.png) · [Accueil avec trois scores](docs/proofs/E7.2/accueil-top3.png)

Sur le build Pages servi localement sous `/eye-contact/`, Espace ouvre le solo, H le HARD, A seul ou L seul le duel. Les deux boutons de mode, la variante D ou flèche droite, Échap, M et F ont été exercés dans Chrome. À 360 px de large, la page tient sans défilement horizontal. Le contrôle a bloqué tout accès HTTP externe et confirmé le chargement local d’Archivo Black. Le fichier de police et sa licence accompagnent le build. [Contrôle de l’accueil](scripts/check-title.mjs) · [Licence OFL 1.1](public/fonts/OFL.txt)

### Vérifié — contrastes

Le relevé compare la couleur de chaque texte au fond rendu sous son emplacement, glyphes masqués, dans les deux états du classement. Le contraste le plus faible mesuré est de **4,59:1** sur l’indication HARD. CONTACT atteint **5,46:1**, SOLO et DUEL dépassent **8:1**. En 1080p, le titre mesure 129,6 px, les noms de mode 60,5 px et les lignes du classement 27,3 px. [Mesures par texte](docs/proofs/E7.2/accueil.json)

### Vérifié — cadence de l’accueil

Chrome 159, GPU AMD Radeon intégré, fenêtre de 1 920 × 1 080. Après échauffement, chaque passe a duré 12 secondes avec le top 3 rempli et les gestes du globe actifs. [Échantillons par seconde et gestes observés](docs/proofs/E7.2/accueil.json)

| CPU | Images rendues | Moyenne | Seconde la plus lente |
|---|---:|---:|---:|
| Normal | 1 720 | 143,33 images/s | 136,06 images/s |
| Ralenti 4× | 1 728 | 143,99 images/s | 143,99 images/s |

### Vérifié — tests

```text
> eye-contact@0.1.0 test
> vitest run

 RUN  v5.1.2 .

 Test Files  10 passed (10)
      Tests  64 passed (64)
   Start at  23:39:49
   Duration  315ms (import 35%, tests 29%, transform 21%, worker 13%)
```

### Non vérifié

La lisibilité à trois mètres sur l’écran physique du stand reste à valider sur place. Les mesures de contraste et de cadence ont été prises sur la machine de développement.

## Audit E7.1 — ouverture d'E7.2 (écran d'accueil) — 8 décembre 2026

**E7.1 est accepté.** Le meneur de duel monte deux fois moins vite à l'écran (de 204 à 105 px en 2 s), et le retardataire reste visible. Le contre-jour détache le globe, la brume du fond se lit, les joints ne sont plus des traits d'encre. 64 tests, 122 images/s au plus lent en CPU ralenti 4×.

**Un reste, à traiter en tête d'E7.2 : les flaques.** Elles sont maintenant sombres, mais ce sont des aplats presque noirs aux bords nets, qui font penser à des taches d'huile ou à des trous. Une flaque doit **refléter** : le bleu froid du contre-jour au loin, la ligne d'arrivée orange, la lanterne quand le personnage passe à côté. Ajouter aussi un liseré clair très fin sur le bord tourné vers la lumière. Leur noirceur moyenne doit baisser d'environ un tiers.

Ensuite, E7.2 tel que décrit dans la note sur l'écran d'accueil ci-dessous. Preuves : avant/après des flaques aux mêmes instants qu'E7.1, captures de l'accueil en 1080p (repos, puis avec un top 3 rempli), contrastes, cadence de l'accueil, `npm test`. Commit, puis arrêt.

## Livraison E7.1 — cadrage du duel et retouches de la crypte — 8 décembre 2026

### Vérifié — trajectoire du meneur

Dans Chrome en 1 920 × 1 080, P1 a maintenu A deux secondes et parcouru **32 m** dans les deux builds. P2 a relâché L au départ et est resté à 0 m. La caméra de duel garde désormais un recul de 80 m par rapport à P2 pendant cette course. La montée des pieds de P1 passe de **204,0 à 104,9 pixels**, soit **48,6 % de moins**. Les pieds de P2 restent au point (1 446,6 ; 907,2) pendant tout le relevé E7.1. Le test de projection couvre aussi les écarts jusqu’à 100 m et les deux voies. [Relevé E7](docs/proofs/E7.1/trajectoire-avant.json) · [Relevé E7.1](docs/proofs/E7.1/trajectoire-apres.json) · [Tests de cadrage](tests/corridor.test.ts)

| Temps | Distance de P1 | Pieds de P1 dans E7 (x, y en px) | Pieds de P1 dans E7.1 (x, y en px) |
|---:|---:|---:|---:|
| 0 s | 0 m | 351,7 / 999,0 | 473,4 / 907,2 |
| 0,5 s | 8 m | 453,1 / 922,5 | 517,6 / 873,8 |
| 1 s | 16 m | 525,5 / 867,9 | 554,5 / 846,0 |
| 1,5 s | 24 m | 579,8 / 826,9 | 585,7 / 822,5 |
| 2 s | 32 m | 622,1 / 795,0 | 612,4 / 802,3 |

### Vérifié — brume, contre-jour et sol

Au fond, derrière l’arrivée, l’opacité moyenne de la nappe passe de **19,18 % à 50,89 %**. Au pied du pilier, elle passe de **18,15 % à 32,53 %**. Les prélèvements de 5 × 5 pixels portent sur les mêmes points du couloir, reprojetés avec chaque caméra. Près des bottes, l’opacité mesurée est de **1,55 % pour P1 et 2,59 % pour P2**. [Mesures E7](docs/proofs/E7/brume.json) · [Mesures E7.1](docs/proofs/E7.1/brume.json) · [Gros plan des bottes](docs/proofs/E7.1/bottes-brume.png)

Le contre-jour froid éclaire le fond derrière le globe. Sur la capture de départ, la luminance relative médiane d’une zone du chevet passe de 0,027 à 0,082. Sur le mur latéral, elle descend de 0,012 à 0,008. Le mortier reprend la teinte de la pierre et les bords des dalles se rejoignent plus étroitement. Les flaques portent un reflet étiré et un bord discret. Sur trois zones de cette même image, la luminance médiane atteint 0,009 dans l’eau à l’écart de la lumière, 0,033 sur la dalle et 0,157 dans le reflet de la lanterne. [Coordonnées des prélèvements et luminances](docs/proofs/E7.1/luminance.json)

### Vérifié — six paires aux instants d’E7

Les captures ont été rejouées sur le build E7 `index-DOesTVKB.js` et sur le build E7.1 `index-DvXVaarW.js`. Les numéros d’image, les distances, les phases de l’œil et l’intensité du signal vasculaire correspondent au relevé E7 pour chaque paire. [États avant](docs/proofs/E7.1/avant.json) · [États après et contrastes](docs/proofs/E7.1/apres.json)

| Situation | Instant | E7 | E7.1 |
|---|---:|---|---|
| Solo au départ | 33 ms | [Avant](docs/proofs/E7.1/avant-depart.jpg) | [Après](docs/proofs/E7.1/apres-depart.jpg) |
| Solo à 50,13 m | 4 233 ms | [Avant](docs/proofs/E7.1/avant-milieu.jpg) | [Après](docs/proofs/E7.1/apres-milieu.jpg) |
| Duel à 26,13 m et 9,07 m | 1 633 ms | [Avant](docs/proofs/E7.1/avant-duel.jpg) | [Après](docs/proofs/E7.1/apres-duel.jpg) |
| HARD, frisson | 1 133 ms | [Avant](docs/proofs/E7.1/avant-hard.jpg) | [Après](docs/proofs/E7.1/apres-hard.jpg) |
| Œil ouvert | 2 117 ms | [Avant](docs/proofs/E7.1/avant-ouvert.jpg) | [Après](docs/proofs/E7.1/apres-ouvert.jpg) |
| Prise | 2 883 ms | [Avant](docs/proofs/E7.1/avant-prise.jpg) | [Après](docs/proofs/E7.1/apres-prise.jpg) |

### Vérifié — cadence, contraste et tests

Dans Chrome 159 sur le GPU AMD Radeon intégré, la fenêtre et le tampon du couloir font 1 920 × 1 080. Le scénario alterne marche et arrêts au clavier pendant dix secondes par mode. La seconde la plus lente mesurée atteint **135,99 images/s en CPU normal** et **122,00 images/s en CPU ralenti 4×**. [Relevé de cadence](docs/proofs/E7.1/cadence.json)

| CPU | Mode | Moyenne (images/s) | Pendant la marche | Seconde la plus lente |
|---|---|---:|---:|---:|
| Normal | Solo | 139,80 | 139,19 | 135,99 |
| Normal | Duel | 140,49 | 138,14 | 137,00 |
| Ralenti 4× | Solo | 141,09 | 138,87 | 135,00 |
| Ralenti 4× | Duel | 139,09 | 137,25 | 122,00 |

Sur le fond réel, le contraste minimal atteint **12,12:1 pour MOVE** et **5,38:1 pour FREEZE**. Le minimum pour le niveau, la manche, les mètres ou les points est de 12,99:1. L’habillage utilise les ressources procédurales du projet sous licence MIT. Les huit séquences vidéo locales concordent avec les empreintes SHA-256 du manifeste E6.1.

`npm run build` a compilé les deux pages. Sortie de `npm test` :

```text
> eye-contact@0.1.0 test
> vitest run

 RUN  v5.1.2 .

 Test Files  10 passed (10)
      Tests  64 passed (64)
   Start at  23:31:10
   Duration  335ms (import 34%, transform 28%, tests 25%, worker 13%)
```

### Non vérifié

La lisibilité depuis la file d’attente et la sensation de vitesse au clavier restent à valider sur le stand. L’essai d’endurance de deux heures documenté plus bas porte sur E7.

## Audit E7 — ouverture d'E7.1 (cadrage du duel et retouches du décor) — 8 décembre 2026

**E7 est accepté.** La crypte est là : voûte maçonnée, piliers, dalles humides, flaques, lanternes qui éclairent le sol, cape effilochée. 63 tests, 107 images/s au plus lent, 68,52 en CPU ralenti 4×, endurance de 2 h sans erreur, aucune ressource externe. Le gain sur l'avant est net.

Comparé à la planche d'ambiance, quatre écarts restent visibles sur les captures. Ils passent dans E7.1, avec le cadrage du duel, puisque ce sont les mêmes fichiers.

### E7.1 — à livrer, et rien d'autre

1. **Cadrage du duel** (voir l'additif ci-dessous) : reculer la caméra en duel pour que le meneur ne « file » plus quand l'autre est arrêté, sans que le retardataire sorte jamais du cadre. Preuve : la position à l'écran du meneur sur 2 s, avant et après, quand P2 est immobile.
2. **La brume au sol ne se voit pas.** 1,7 à 3 % autour des joueurs, c'est voulu, mais au-delà de la ligne d'arrivée et au fond, la nappe doit être nettement visible sur un écran de stand, comme sur la planche. Visée : une bande laiteuse lisible au fond et le long des piliers, qui laisse toujours voir les bottes.
3. **Le contre-jour derrière l'œil.** Le fond du couloir est gris uniforme. Sur la planche, une lumière froide et brumeuse derrière le globe le détache du décor. À ajouter **derrière** le globe, en lumière de décor, sans toucher au rendu du globe ni recréer de liseré. Renforcer aussi le clair-obscur : centre plus clair, côtés et voûte plus sombres.
4. **Les joints des dalles sont trop noirs.** Ils ressemblent à des traits d'encre. Ce sont des joints et des fissures : moins de contraste, une épaisseur et une teinte qui varient, quelques-uns à peine visibles.
5. **Les flaques sont des taches bleu clair.** Une flaque est plus sombre que la dalle et brillante : un reflet étiré de la lanterne ou de la ligne d'arrivée, un liseré clair discret, pas d'aplat clair.

Les contraintes d'E7 restent valables : performances, contrastes, interdits, aucune image générée, pas de réenregistrement vidéo. Preuves : captures avant/après aux mêmes instants que pour E7, mesure de la brume au fond, cadence, `npm test`. Commit, puis arrêt.

## Livraison E7 — la crypte de pierre humide — 8 décembre 2026

### Vérifié — décor et captures comparées

La voûte relie des arches en voussoirs biseautés. Leurs piliers reposent sur des socles avec banquettes et éclats de pierre. Un puits de lumière froide descend vers l’œil, la brume augmente avec la profondeur et la poussière dérive lentement. Les dalles fendues portent des flaques qui reprennent la lumière de la ligne d’arrivée et des lanternes. Les fils du bas de cape suivent la déformation de l’ourlet.

Les deux builds ont reçu les mêmes touches, les mêmes tirages et les mêmes pas de temps à 60 images/s. Le contrôle a comparé, pour chaque paire, le numéro d’image, les distances, l’état de l’œil et l’intensité de l’indice vasculaire. La capture HARD montre l’indice avant le retournement, à une intensité de 0,758 sur 1. [Positions avant](docs/proofs/E7/avant.json) · [Positions et contrastes après](docs/proofs/E7/apres.json)

| Situation | Instant | E6.2 | E7 |
|---|---:|---|---|
| Solo au départ, 0 m | 33 ms | [Avant](docs/proofs/E7/avant-depart.jpg) | [Après](docs/proofs/E7/apres-depart.jpg) |
| Solo à mi-parcours, 50,13 m | 4 233 ms | [Avant](docs/proofs/E7/avant-milieu.jpg) | [Après](docs/proofs/E7/apres-milieu.jpg) |
| Duel, 26,13 m et 9,07 m | 1 633 ms | [Avant](docs/proofs/E7/avant-duel.jpg) | [Après](docs/proofs/E7/apres-duel.jpg) |
| HARD, frisson à 18,13 m | 1 133 ms | [Avant](docs/proofs/E7/avant-hard.jpg) | [Après](docs/proofs/E7/apres-hard.jpg) |
| Œil ouvert, 33,87 m | 2 117 ms | [Avant](docs/proofs/E7/avant-ouvert.jpg) | [Après](docs/proofs/E7/apres-ouvert.jpg) |
| Prise, apparition de « IT SAW YOU » | 2 883 ms | [Avant](docs/proofs/E7/avant-prise.jpg) | [Après](docs/proofs/E7/apres-prise.jpg) |

En duel, P2 s’est arrêté à 7,47 m pendant que P1 avançait jusqu’à 14,13 m. La caméra a gardé la profondeur de P2 et seuls les paramètres de la lumière de P1 ont avancé. Une fois les deux joueurs arrêtés, le compteur du décor est resté à 54 dessins sur les 42 images suivantes. La poussière poursuivait sa dérive. La texture minérale est calculée une fois sur un canvas hors écran, le maillage reste en mémoire GPU, et le décor projeté est conservé entre deux changements de vue ou de lumière. [Relevé de caméra, de lanternes et de dessins](docs/proofs/E7/ancrage.json)

### Vérifié — additif de brume au sol

Trois strates transparentes suivent la projection des dalles. Leur densité varie avec un bruit continu qui dérive dans deux directions. La nappe s’épaissit vers le fond et contre les piliers. Son dessin est indépendant de la géométrie mise en cache. En duel arrêté, sur des échantillons de 5 × 5 pixels, son opacité atteint 1,66 % près de la lanterne de P1 et 3,14 % près de celle de P2, contre 18,15 % au pied d’un pilier et 19,18 % au fond. Les couleurs mesurées tirent vers le cyan chez P1, vers l’orange chez P2 et près de l’arrivée. L’écart maximal d’alpha entre deux images consécutives du relevé est de 1 sur 255. Après dix secondes, il atteint 21 sur 255. [Duel sans la nappe](docs/proofs/E7/duel-sans-nappe.jpg) · [Même image avec la nappe](docs/proofs/E7/apres-duel.jpg) · [Gros plan des bottes, des ombres de contact et du reflet](docs/proofs/E7/bottes-brume.png) · [Mesures de la nappe](docs/proofs/E7/brume.json)

### Vérifié — contraste sur le fond réel

Pour chaque texte visible, le navigateur a masqué le texte et son ombre, puis relevé la luminance de chaque pixel du rectangle qu’occupaient les caractères. Les minima mesurés sont **11,00:1 pour MOVE**, **5,14:1 pour FREEZE**, 11,47:1 pour le niveau ou la manche et 11,61:1 pour les mètres ou le score. Parmi les autres libellés, le minimum est de 6,21:1 pour le rappel de retour à l’accueil. Tous dépassent 4,5:1. [Mesures par capture](docs/proofs/E7/apres.json) · [Script de comparaison](scripts/check-crypt.mjs)

### Vérifié — cadence en mouvement et endurance

Chrome 159 a affiché le jeu dans une fenêtre de 1 920 × 1 080, avec un tampon de **1 920 × 1 080** pour le couloir, sur le GPU AMD Radeon intégré. Chaque mesure dure dix secondes après échauffement, avec des déplacements et des arrêts au clavier. La dernière colonne donne la plus faible cadence sur une fenêtre d’une seconde. [Mesures brutes](docs/proofs/E7/cadence.json) · [Scénario de mesure](scripts/crypt-fps.mjs)

| CPU | Mode | Moyenne (images/s) | Pendant la marche | Seconde la plus lente |
|---|---|---:|---:|---:|
| Normal | Solo | 123,71 | 116,01 | 112,99 |
| Normal | Duel | 121,80 | 110,65 | 107,00 |
| Ralenti 4× | Solo | 118,40 | 108,76 | 90,00 |
| Ralenti 4× | Duel | 108,00 | 89,86 | 68,52 |

**Endurance terminée sur le build avec brume `index-DOesTVKB.js`.** Du 8 décembre à 21 h 22 min 22 s à 23 h 23 min 12 s (Paris), Chrome a enchaîné **2 h 00 min 50 s et 91 cycles complets**, soit 91 solos, 91 HARD, 91 duels et 91 retours automatiques. Le processus s’est terminé avec le code 0, sans erreur JavaScript, plantage ni requête externe observés. Du premier au dernier relevé après collecte, le tas JavaScript est passé de 3,11 à 3,23 Mio, les nœuds DOM de 410 à 426, avec un document et 46 écouteurs à chaque relevé. La cadence en jeu à l’arrêt était de 144,09 puis 144,14 dessins/s. Le contrôle de visibilité du scénario E4 attend désormais le canvas du jeu, car la section de ses éléments en position fixe n’a pas de hauteur propre. [Rapport final d’endurance](docs/proofs/E7/endurance.json) · [Scénario exécuté](scripts/endurance.mjs)

### Vérifié — ressources, périmètre et tests

**Ressources externes ajoutées au jeu : aucune.** Géométrie, grain minéral, masques d’humidité, éclairage et poussière sont procéduraux et relèvent de la licence MIT du projet. Les JPG du suivi sont des captures du jeu. La planche d’ambiance a été consultée localement. Git confirme son exclusion du dépôt. Les huit MP4 locaux concordent, octet pour octet par SHA-256, avec leur manifeste E6.1. Le diff E7 ne touche ni au moteur, ni aux réglages, ni à la caméra de poursuite, ni à la synthèse audio, ni au rendu de l’œil et de la peur. [Licence](LICENSE) · [Empreintes des prises E6.1](docs/proofs/E6.1/video.json)

`npm run build` et les 63 tests passent. Sortie de `npm test` :

```text
> eye-contact@0.1.0 test
> vitest run

 RUN  v5.1.2 .

 Test Files  10 passed (10)
      Tests  63 passed (63)
   Start at  21:23:24
   Duration  345ms (transform 36%, import 32%, tests 21%, worker 11%)
```

### Non vérifié

La lisibilité à distance, en salle éclairée et auprès de visiteurs, reste à éprouver sur le stand. L’endurance mesure le tas JavaScript et les nœuds DOM du navigateur. La mémoire vidéo native ne figure pas dans ce relevé.

## Additif du superviseur à E7, et E7.1 réservé — 8 décembre 2026

**À intégrer à E7 en cours (demande de Laïd) : une brume au ras du sol.**
- Une nappe basse et translucide qui colle aux dalles, plus dense vers le fond et au pied des piliers, comme sur la planche d'ambiance.
- Elle dérive lentement et en continu, sans clignotement ni boucle visible.
- Autour des personnages, elle reste mince : bottes, ombres de contact et pétrification restent lisibles. La lumière de la lanterne la teinte (cyan pour P1, orange pour P2), et la ligne d'arrivée la colore en orange.
- Elle défile avec le sol et respecte le budget de performances d'E7.
- Preuve : la comparaison avant/après montre la nappe, et une capture rapprochée montre les bottes dans la brume.

**E7.1, à faire après E7, pas avant : le cadrage du duel.** Remarque de Laïd : en duel, quand un seul joueur avance, il paraît plus rapide. Le superviseur a vérifié qu'il ne s'agit pas de la vitesse, identique dans le moteur. C'est l'effet de la caméra, qui suit le retardataire immobile : le meneur monte à l'écran, et la perspective grossit ses premiers mètres. Piste à chiffrer dans E7.1 : reculer la caméra en duel pour adoucir cette montée, sans jamais sortir le retardataire du cadre. Ne pas traiter dans E7.

**E7.2, après E7.1 : l'écran d'accueil**, d'après `docs/style-ref/title-mood.png`. Comme pour l'autre planche, c'est une référence de lecture seule, jamais intégrée au jeu.
- **À reprendre de la planche :**
  - le titre EYE CONTACT sur deux lignes, avec CONTACT en rouge ;
  - l'accroche « Move while it sleeps. / Freeze when it turns. » ;
  - deux cartes de mode : SOLO en cyan avec la touche SPACE, DUEL en orange avec A + L. Les couleurs sont celles des lanternes ;
  - le top 3 du jour sous les cartes, avec rang, tag, niveau, Nerve et score.
- **À changer par rapport à la planche :**
  - **l'œil est vivant** : c'est le vrai rendu du globe dans une vraie mini-scène du couloir, avec les gestes variés de l'écran d'attente. Pas de vidéo ni d'image fixe. Il doit être plus grand que sur la planche : c'est lui qui accroche le passant ;
  - le fond quadrillé façon tableau de bord laisse la place à l'obscurité et à la brume de la crypte ; la typographie reste.
- **À ne pas reprendre :**
  - l'engrenage et l'icône de compte (le stand n'a ni souris obligatoire ni comptes ; le réglage des touches reste sur Ctrl+Shift+K) ;
  - le badge de version ;
  - la pastille en double à côté du tag ;
  - la mention PREVIEW.
- **Contraintes :**
  - la police est sous licence libre (OFL) et embarquée dans le dépôt, car le stand fonctionne sans réseau ;
  - lisible à 3 m sur un écran 1080p ;
  - Espace lance le solo, A ou L lancent le duel, comme aujourd'hui.

## Livraison E6.2 — EYE CONTACT — 8 décembre 2026

**Vérifié.** Chrome a ouvert le build Vite en mode Pages sous `/eye-contact/`, démarré une partie au clavier et ouvert directement `/eye-contact/board.html`. Les deux titres et les marques affichent EYE CONTACT. La nouvelle accroche est « Move while it sleeps. ». Le contrôle des réponses HTTP et des erreurs JavaScript est passé. [Capture de l’accueil](docs/proofs/E6.2/accueil.jpg) · [Contrôle des deux pages](scripts/check-pages.mjs)

La recherche Git des deux anciennes graphies, hors prototypes, preuves et historique des décisions du brief et du suivi, ne trouve que les deux clés de stockage et le test de la clé de classement. Le nom du paquet est `eye-contact` dans les deux manifestes.

```text
> eye-contact@0.1.0 test
> vitest run

 RUN  v5.1.2 .

 Test Files  10 passed (10)
      Tests  63 passed (63)
   Start at  20:51:35
   Duration  326ms (transform 56%, import 23%, tests 13%, worker 7%)
```

**Non vérifié.** Le déploiement distant sur GitHub Pages reste à effectuer lors de la publication.

## Audit E6.1 — ouverture d'E6.2 (nom) puis d'E7 (habillage du couloir) — 8 décembre 2026

**E6.1 est accepté.** Les pas partent du contact de la botte (écart maximal de 2,042 ms au premier échantillon, seuil de 20 ms), le duel est en stéréo, le retour automatique prévient 5 s avant et toute touche l'annule. 63 tests verts. Les huit séquences de `docs/video-raw/` sont désormais **provisoires** : elles seront refaites une seule fois, après le gel graphique. **Ne pas les réenregistrer pendant E6.2 et E7.**

Le superviseur a ajouté `docs/style-ref/` à `.gitignore` et y a déposé `corridor-mood.png`, la planche d'ambiance validée par Laïd. **Cette image est une référence de lecture seule : elle ne doit jamais être copiée, découpée, recalquée ni intégrée au jeu ou au dépôt.**

### E6.2 — le jeu s'appelle EYE CONTACT (commit séparé, avant E7)

Décision de Laïd du 8 décembre. Accroche : **« Move while it sleeps. »**

- Titre affiché partout où apparaît `THE EYE` : barre du jeu, écran titre, `board.html`, balises `<title>`, workflow Pages (`name:`). Graphie à l'écran : `EYE CONTACT`.
- `package.json` et `package-lock.json` : nom `eye-contact`. Chemin Pages : `/eye-contact/` (workflow, configuration Vite, README, scripts de vérification).
- README : titre, accroche et liens au nouveau nom.
- **Ne pas changer** les clés `localStorage` (`the-eye:day:`, `the-eye:duel-layout`) : ce sont des identifiants internes, les renommer effacerait le classement sans bénéfice. Ne pas toucher aux prototypes ni aux preuves déjà versées.
- Preuves : recherche de `THE EYE` et `the-eye` dans les fichiers suivis (seules restent les clés de stockage, les prototypes et les preuves anciennes), build sous `/eye-contact/`, `npm test`. Commit.

### E7 — habillage du couloir d'après la planche d'ambiance

Objectif : rapprocher le couloir de `docs/style-ref/corridor-mood.png` **en le dessinant**, sans rien changer aux règles, aux réglages, à la caméra ni au personnage (hors bord de cape). Le rendu actuel (arches en bandes plates, sol uniforme, lumière égale) devient une crypte de pierre sombre, brumeuse et humide.

1. **Pierre** : arches et piliers maçonnés (blocs irréguliers, joints, arêtes éclairées par le haut), socles et banquettes au pied des piliers, voûte en pierre au-dessus de l'œil. Textures procédurales de préférence. Si une texture externe sert, elle doit être **CC0** (Poly Haven ou ambientCG), notée ici avec son adresse et sa licence, et l'ensemble des fichiers ajoutés reste **sous 2 Mo**.
2. **Lumière et air** :
   - ambiance générale plus sombre, avec un vignettage sur les bords ;
   - une lumière froide qui tombe de la voûte derrière l'œil, et un léger halo de brume autour du globe, **sans toucher au rendu du globe ni recréer de liseré** ;
   - un brouillard qui s'épaissit avec la profondeur ;
   - des poussières en suspension qui dérivent lentement, sans aucun clignotement.
3. **Sol** : dalles irrégulières, fissures, quelques débris au pied des piliers, flaques. **La lanterne éclaire le sol autour du personnage** (cyan pour P1, orange pour P2) et se reflète dans les flaques. La ligne d'arrivée luit et se reflète aussi sur la dalle.
4. **Mouvement** : arches, dalles, flaques et débris défilent avec la caméra de poursuite. Le joueur doit sentir qu'il avance, et rien ne doit glisser à une autre vitesse que le sol (pas de parallaxe incohérente).
5. **Personnage** : seul changement admis, le bas de la cape devient effiloché, à la manière de la planche. Démarche, pli, lanterne et pétrification restent tels quels.
6. **Lisibilité** : FREEZE, MOVE et les textes du HUD gardent un contraste d'au moins 4,5:1 sur leur fond réel. L'état de l'œil (fermé, frisson, ouvert) se lit au premier coup d'œil. En duel, les deux personnages et leurs lumières restent distincts. La peur (« IT SAW YOU ») n'est pas modifiée.
7. **Performances** : les couches statiques sont dessinées une fois dans des canvas hors écran et redessinées seulement au redimensionnement ou quand la caméra l'exige. 60 images/s tenues en 1080p sur le poste de Laïd, et au moins 50 images/s dans Chrome avec le processeur ralenti 4×. Relancer le test d'endurance d'E4.
8. **Interdits** : aucune image générée par IA dans le dépôt, aucune modification de `src/engine/` ni de `settings.ts`, aucun flash, aucune référence à une œuvre existante.

### Preuves d'E7

- Captures avant/après aux mêmes instants : solo au départ, solo à mi-parcours, duel, HARD, œil ouvert, prise.
- Mesures d'images/s (normal et ralenti 4×) et résultat de l'endurance.
- Contrastes relevés pour FREEZE, MOVE et le HUD.
- Liste des ressources ajoutées avec leur licence (ou « aucune »).
- `npm test`. Commit, puis arrêt.

## Livraison Codex — E6.1, pas synchronisés et retour du stand — 8 décembre 2026

### Vérifié — contacts et son sur cinq secondes

Chaque personnage déclenche son propre pas quand sa semelle passe de l’air à la dalle pendant la marche. Le son varie légèrement en hauteur (±4 %) et en volume (±7 %). Le rangement des bottes au relâchement reste silencieux. Le test couvre un relâchement juste avant, exactement sur et juste après le contact. [Test des appuis et du relâchement](tests/footsteps.test.ts)

Dans Chrome, une trajectoire continue de cinq secondes a été appliquée au rendu de jeu à 60 images/s. Le contact a été relevé quand la semelle dessinée rejoint son ombre. Le deuxième horodatage vient de l’horloge Web Audio au déclenchement. Le troisième est le premier échantillon de sortie dont l’amplitude dépasse 0,00001 à 48 kHz. Les temps ci-dessous sont en millisecondes depuis le départ du relevé solo. [Relevé complet des trois modes](docs/proofs/E6.1/contacts.json) · [Script de mesure](scripts/check-footsteps.mjs)

| Botte | Contact dessiné | Déclenchement du son | Début du signal PCM | Écart signal − contact |
|---|---:|---:|---:|---:|
| Droite | 250 | 250,667 | 250,688 | 0,688 |
| Gauche | 733,333 | 733,333 | 733,354 | 0,021 |
| Droite | 1200 | 1200 | 1200,021 | 0,021 |
| Gauche | 1683,333 | 1685,333 | 1685,354 | 2,021 |
| Droite | 2166,667 | 2168 | 2168,021 | 1,354 |
| Gauche | 2650 | 2650,667 | 2650,688 | 0,688 |
| Droite | 3133,333 | 3133,333 | 3133,354 | 0,021 |
| Gauche | 3600 | 3600 | 3600,021 | 0,021 |
| Droite | 4083,333 | 4085,333 | 4085,375 | 2,042 |
| Gauche | 4566,667 | 4568 | 4568,021 | 1,354 |

En solo et en HARD, les dix appuis alternent et donnent dix sons centrés dans chaque mode, à raison de deux par cycle de 960 ms. En duel, P2 part 150 ms après P1. P1 s’arrête à 2 s après quatre pas, P2 poursuit jusqu’à 5 s et en fait dix. Le niveau RMS gauche/droit est de 1,78 pour P1 et de 0,56 pour P2. Sur les 34 contacts, l’écart maximal entre le contact dessiné et le déclenchement est de 2 ms. Il atteint **2,042 ms** au premier échantillon sonore, sous le seuil de 20 ms.

### Vérifié — retour automatique au clavier

Le build local a passé 27 contrôles dans Chrome avec une horloge pilotée. En solo, HARD et duel, le bandeau apparaît à 40 s et le retour a lieu à 45 s d’inactivité. Espace, Échap et F ont chacun annulé un avertissement sans déplacement, sortie de partie ni passage en plein écran. À la saisie du tag, le bandeau apparaît à 35 s et le retour à 40 s. La lettre utilisée pour le réveil n’entre pas dans le tag. Après enregistrement du tag, le résultat avertit à 15 s et revient à 20 s. L’accueil était toujours affiché après 120 s. Le test unitaire couvre également les cinq chiffres du décompte et la répétition de la touche de réveil. [Capture du bandeau](docs/proofs/E6.1/bandeau.png) · [Relevé des 27 contrôles](docs/proofs/E6.1/stand.json) · [Tests du stand](tests/stand.test.ts)

### Vérifié — huit séquences réenregistrées

Le script de capture a enregistré chaque prise en 1 920 × 1 080. FFprobe a confirmé pour chacune 900 images H.264, 60 images/s, 15 s et une piste AAC stéréo à 48 kHz. Après décodage, les sept prises de jeu et de classement contiennent du son. La piste d’accueil est silencieuse. Les huit MP4 totalisent 67 621 136 octets et restent dans le dossier local `docs/video-raw/`, conformément au seuil de 50 Mo d’E6. Le manifeste versionné contient leurs empreintes SHA-256. [Manifeste des séquences](docs/proofs/E6.1/video.json)

| Fichier | Contenu |
|---|---|
| `idle.mp4` | Accueil et gestes de l’œil |
| `solo.mp4` | Marche, arrivée et recul de l’œil |
| `turn.mp4` | Indice des vaisseaux et retournement |
| `feint.mp4` | Fausse alerte au niveau 3 |
| `caught.mp4` | Prise, pétrification et peur |
| `hard.mp4` | Parcours en HARD avec pas de marche |
| `duel.mp4` | Départs et arrêts des joueurs, pas en stéréo et fin de manche |
| `board.mp4` | Actualisation de `board.html` après la saisie du tag EYE |

### Vérifié — compilation et sortie de `npm test`

TypeScript et Vite ont compilé le chemin Pages `/the-eye/` et le build relatif du stand. Les tests au clavier du build relatif ont abouti sans erreur JavaScript ni requête externe. [Script de vérification au clavier](scripts/check-stand-idle.mjs)

```text
> the-eye@0.1.0 test
> vitest run

 RUN  v5.1.2 .

 Test Files  10 passed (10)
      Tests  63 passed (63)
   Start at  20:43:43
   Duration  300ms (import 37%, tests 30%, transform 16%, worker 15%)
```

### Non vérifié

La latence physique entre l’écran et les haut-parleurs du stand, ainsi que l’écoute sur place du panoramique, restent à mesurer sur le matériel de l’événement. Les horodatages ci-dessus portent sur le dessin et la sortie numérique du navigateur.

## Audit E6 (à commiter) — ouverture d'E6.1 : les pas en rythme — 8 décembre 2026

**E6 est accepté sur le fond, mais pas encore commité.** Dépôt nettoyé (zéro secret ni chemin personnel), README en anglais, workflow GitHub Pages testé sous `/the-eye/` (jeu et `board.html`), liseré du globe supprimé, huit séquences vidéo en 1080p à 60 images/s. **Commite E6 tel quel avant de commencer E6.1.**

**Remarque de Laïd, arrivée après la livraison** : le bruit des pas est complètement désynchronisé du nouveau rythme de marche. Les séquences vidéo brutes ont donc été enregistrées avec ce défaut, et devront être refaites.

### E6.1 — à livrer, et rien d'autre

1. **Synchroniser le bruit des pas avec la démarche** (remarque de Laïd du 8 décembre). Les pas sonnent encore à l'ancien rythme, alors que la marche furtive fait maintenant deux pas par cycle de 960 ms. Correction :
   - **une seule source de vérité** : le son d'un pas est déclenché par l'événement « la botte touche la dalle » du cycle d'animation, et plus par une minuterie séparée ;
   - un son par contact, donc deux par cycle, avec une légère variation aléatoire de hauteur et de volume ;
   - aucun pas après le relâchement ; si le relâchement arrive au moment d'un contact, au plus un son ;
   - **en duel**, chaque joueur a ses propres pas, légèrement placés à gauche (P1) et à droite (P2) dans le son stéréo ;
   - en HARD, même règle.
   - Preuve : un relevé horodaté des contacts de botte et des déclenchements de son sur 5 s de marche, avec un écart inférieur à 20 ms, et un test automatique de cette synchronisation.
2. **Retour automatique à l'accueil plus clément** (remarque de Laïd : « le jeu quitte au bout de 25 s d'inactivité »). Le retour automatique sert au stand, quand un joueur s'en va. Mais il coupe aujourd'hui sans prévenir, y compris en pleine partie.
   - **Pendant une partie** (solo, HARD, duel) : retour après **45 s** sans aucune touche. Pendant les **5 dernières secondes**, un bandeau discret « Still there? Press any key · 5… 4… » s'affiche. N'importe quelle touche l'annule sans effet sur la partie.
   - **Écran de résultat** : retour après 20 s. **Saisie du tag** : après 40 s, avec le même avertissement.
   - **Accueil** : aucun délai.
   - Valeurs regroupées dans `settings.ts`, avec des tests pour l'avertissement, l'annulation et le retour.
3. **Réenregistrer les huit séquences vidéo** de `docs/video-raw/` avec le son corrigé et ces changements, selon le même script et le même format.

### Preuves

Relevé horodaté des contacts et des sons, test automatique, `npm test`, liste des nouvelles séquences. Commit, puis arrêt.

## Livraison Codex — E6, préparation locale de la soumission — 8 décembre 2026

### Vérifié — dépôt public et README

Le README en anglais présente le jeu en trois phrases, puis donne les commandes de jeu, le calcul du Nerve, l’installation hors ligne et les consignes pour les deux écrans du stand. Il comporte une capture du build E6 et un GIF de cinq secondes (50 images). Le lien public, le témoignage sur WebStorm et la description du travail assisté par IA restent à compléter par leurs responsables. [README](README.md) · [Capture](docs/proofs/E6/gameplay.png) · [GIF](docs/proofs/E6/gameplay.gif)

Les 86 preuves antérieures sont dans `docs/proofs/`. Leurs contenus ont été comparés aux objets Git d’E5.5 et sont identiques. Les liens du suivi et les trois scripts qui écrivent des preuves utilisent le nouveau dossier. La licence MIT est présente. [Licence](LICENSE)

L’inventaire contient 148 fichiers suivis. Une recherche dans leurs noms et leur contenu a donné zéro correspondance pour les formats de jetons reconnus, clés privées, affectations de secrets, identifiants dans une URL, chemins de poste et nom du compte local. Les anciennes sorties Vitest utilisent désormais `.` pour la racine du dépôt. Dans les versions historiques contrôlées, seul l’ancien chemin générique du dépôt apparaît dans le suivi ; il ne contient pas de nom de compte. Les fichiers d’environnement, les clés locales et les vidéos brutes sont exclus de Git. [Inventaire Git](docs/proofs/E6/git-files.txt) · [Résultat de la recherche](docs/proofs/E6/public-audit.json)

### Vérifié — build et accès direct sous le chemin Pages

`npm run build -- --base=/the-eye/` a produit les deux pages HTML et leurs ressources. Dans Chrome, le jeu a été ouvert sous `/the-eye/` et le classement directement sous `/the-eye/board.html`, dans le même profil. Après une partie au clavier, le tag **EYE** est apparu dans la seconde fenêtre et y figurait encore après rechargement. Toutes les requêtes observées étaient sous ce préfixe local. Le build relatif destiné au stand a également été reconstruit. [Accès direct](docs/proofs/E6/board-direct.png) · [Classement actualisé](docs/proofs/E6/board-updated.png) · [Requêtes observées](docs/proofs/E6/subpath-and-edge.json)

Le workflow installe les dépendances du fichier de verrouillage, exécute les tests et construit `dist/`. Il utilise le chemin fourni par Pages, avec surcharge par `PAGES_BASE_PATH`. Le dépôt et le workflow restent locaux. [Workflow GitHub Pages](.github/workflows/pages.yml)

### Vérifié — bord du globe

À 58,11 m, les deux builds ont été capturés au même emplacement et sous le même éclairage, de dos puis de face. Le bord est assombri progressivement et ses pixels anticrénelés sont composés en alpha prémultiplié. Pour chaque vue, la luminance de 1 024 pixels partiellement couverts a été comparée à celle du tissu situé cinq pixels plus à l’intérieur, après correction de l’alpha. Le nombre de pixels de bord plus clairs passe de **49 à 0 de dos** et de **18 à 0 de face**. [Gros plans avant et après](docs/proofs/E6/globe-edge.png) · [Relevés du shader](docs/proofs/E6/subpath-and-edge.json)

### Vérifié — séquences vidéo brutes

Le script a tourné le build local image par image avec le clavier et le graphe Web Audio du jeu. Chacune des huit prises comporte 900 images H.264 en 1 920 × 1 080, à 60 images/s, et une piste AAC à 48 kHz. Les sept prises de jeu ou de classement contiennent du signal audio ; l’accueil conserve son silence. Le classement filmé réagit à une partie jouée dans l’autre fenêtre. [Script de capture](scripts/capture.mjs) · [Durées, pistes, tailles et empreintes des fichiers](docs/proofs/E6/video.json)

| Fichier local dans `docs/video-raw/` | Contenu des 15 secondes |
|---|---|
| `idle.mp4` | Accueil, cinq gestes du globe et alternance des panneaux |
| `solo.mp4` | Départ, progression, franchissement et recul de l’œil |
| `turn.mp4` | Indice vasculaire, frisson et retournement |
| `feint.mp4` | Fausse alerte au niveau 3, puis retour au repos |
| `caught.mp4` | Prise, pétrification et peur |
| `hard.mp4` | Partie HARD avec les signaux visuels et sonores de ce mode |
| `duel.mp4` | Deux joueurs dans leurs voies et victoire de manche |
| `board.mp4` | Classement en attente, dernier résultat, puis inscription du tag |

Total des rushes : **61 546 299 octets**. Ils sont conservés sur le poste, hors dépôt, conformément au seuil de 50 Mo.

### Sortie de `npm test`

```text
> the-eye@0.1.0 test
> vitest run


 RUN  v5.1.2 .


 Test Files  8 passed (8)
      Tests  53 passed (53)
   Start at  20:27:57
   Duration  245ms (import 36%, transform 32%, tests 18%, worker 13%)
```

### Non vérifié

Le déploiement sur un véritable dépôt GitHub Pages, l’URL publique et la recette sur le matériel physique du stand restent à vérifier. Aucun push ni déploiement distant n’a été effectué.

## Audit E5.5 accepté — ouverture du jalon E6 : préparer la soumission — 8 décembre 2026

**E5.5 est accepté** (commit `a232820`) : des plis fins et nets se tendent avec la jambe avant, sans halo, et la cape reste droite à l'arrêt. **Le chapitre du personnage est clos.** Aucune nouvelle fonctionnalité de jeu d'ici la remise, sauf bug ou retour de joueurs arbitré.

### E6 — à livrer par Codex

1. **Dépôt prêt à être public** :
   - aucun secret, aucun chemin personnel ni nom de compte dans le code ou les fichiers suivis ; `.gitignore` à jour ;
   - `LICENSE` MIT présent ;
   - `preuves/` déplacé en `docs/proofs/`, en conservant les fichiers ; les liens de `SUIVI.md` sont mis à jour.
2. **README en anglais, complet pour les juges** :
   - le jeu en 3 phrases, une capture et un GIF de 5 s ;
   - **Play online** (lien à compléter) et **Run locally** (`npm install`, `npm run dev`) ;
   - **Booth setup** : PC hors ligne, Node.js, `npm run stand`, second écran `board.html`, plein écran (F), commandes opérateur, retour automatique ;
   - **How to play** : solo, HARD, duel, score Nerve ;
   - **How it was built** : TypeScript, Vite, WebGL fait main, Web Audio synthétisé, moteur pur testé (nombre de tests), simulation de difficulté, endurance de 2 h ;
   - **JetBrains tools** : une section laissée **à compléter par Laïd** (ce qu'il a réellement fait dans WebStorm) — n'invente rien ;
   - **AI-assisted workflow** : une section laissée **à compléter par le superviseur**.
3. **Version en ligne pour les juges** : un workflow GitHub Actions qui construit et publie `dist/` sur **GitHub Pages**, avec un chemin de base configurable. Vérifier que le jeu et `board.html` fonctionnent sous un sous-chemin (`/nom-du-depot/`) et qu'un lien direct vers `board.html` marche. Aucun appel réseau externe à l'exécution.
4. **Matière pour la vidéo** : un script de capture qui enregistre en 1080p à 60 images/s, avec le son, des séquences propres d'environ 15 s chacune : accueil (attente variée), solo du départ à l'arrivée avec l'œil qui recule, un retournement avec l'indice des vaisseaux, une fausse alerte, une prise avec pétrification et peur, une partie HARD, un duel, `board.html` qui se met à jour. Fichiers dans `docs/video-raw/`, exclus du dépôt s'ils dépassent 50 Mo au total.
5. **Exception arbitrée (remarque de Laïd du 8 décembre) : supprimer le liseré clair autour du globe.** Un fin contour blanc détoure l'œil sur le fond sombre, comme un autocollant. Causes probables : mélange alpha non prémultiplié au bord, ou éclairage de bord trop clair. Correction :
   - bord du globe **assombri** (le blanc de l'œil se fonce vers la silhouette, comme une vraie sphère dans la pénombre), sans aucun pixel plus clair que l'intérieur proche sur le pourtour ;
   - alpha prémultiplié et anticrénelage propre, sans halo clair ni sombre sur le décor ;
   - éventuellement, un reflet de bord **très faible et teinté** par la lanterne la plus proche (cyan ou orange), jamais blanc.
   - Preuve : gros plan du bord du globe avant et après, de dos et de face, sur le fond du couloir.
6. **Aucune autre modification du jeu** en dehors du chemin de base nécessaire à GitHub Pages.

### Preuves

`npm test` ; build avec le chemin de base ; build servi localement sous `/the-eye/` (jeu et `board.html`) ; liste des fichiers suivis par git ; résultat d'une recherche de secrets ou de chemins personnels ; liste des séquences vidéo produites. Commit, puis arrêt. **Ne pousse rien sur GitHub** : c'est Laïd qui crée le dépôt et pousse.

## Livraison Codex — E5.5, pli du genou — 8 décembre 2026

### Vérifié — pli en marche et au repos

Le dégradé rond du genou a été remplacé par deux traits fins, une arête gris bleu et son ombre juste en dessous. La courbe descend vers l’ourlet, s’allonge quand le genou tend le tissu, puis s’efface quand la jambe repart en arrière. À 560 ms, le pli droit est le plus tendu des trois gros plans. [Cape à 320, 560 et 800 ms](docs/proofs/E5.5/cape-320-560-800ms.png)

Le solo a été joué au clavier sur le build de production dans Chrome 159, avec les requêtes externes bloquées. Les douze poses ont été capturées tous les 80 ms sur une foulée de 960 ms. À 320 ms après le relâchement, le relevé des commandes de dessin confirme que le pli du genou a disparu. La vidéo cadrée sur le personnage contient 90 images décodées à 25 images/s, soit 3,60 s de marche puis d’arrêt. [Bande des douze poses](docs/proofs/E5.5/cycle-12-poses.png) · [Vidéo](docs/proofs/E5.5/marche-et-arret.webm)

### Vérifié — build et tests

`npm run build` passe. La seule modification du code du jeu depuis E5.4 porte sur le dessin du pli dans `src/render/walker.ts`.

Sortie de `npm test`

```text
> the-eye@0.1.0 test
> vitest run


 RUN  v5.1.2 .


 Test Files  8 passed (8)
      Tests  53 passed (53)
   Start at  20:16:18
   Duration  283ms (import 43%, tests 21%, transform 20%, worker 15%)
```

### Non vérifié

Le contraste du pli à distance de la file reste à apprécier sur l’écran du stand.

## Ouverture du superviseur — E5.5 : remplacer la tache du genou par un pli — 8 décembre 2026

**Constat de Laïd** : la tache claire et floue au milieu de la cape, censée montrer le genou qui pousse le tissu, « n'est pas folle ». À corriger.

### À livrer, et rien d'autre

1. **Supprimer le dégradé rond clair** qui figure le genou.
2. **Le remplacer par un pli** : deux traits fins et nets (une arête claire très discrète et une ombre fine juste en dessous), en forme de V ouvert ou de courbe, qui partent de la hauteur du genou et descendent vers l'ourlet. Ce pli **se déplace et se tend** avec la jambe qui avance, puis s'efface quand elle repasse en arrière.
3. Mêmes teintes que les plis existants de la cape, sans halo ni flou. Contraste faible : le pli doit se remarquer en mouvement, pas à l'arrêt.
4. À l'arrêt, aucun pli de genou : la cape pend droite.
5. Le reste d'E5.4 est inchangé. Aucune règle, aucun réglage, aucun son ne change.

### Preuves

Bande de 12 poses ; gros plan de la cape à 320, 560 et 800 ms ; vidéo courte cadrée sur le personnage ; `npm test`. Commit, puis arrêt.

## Audit du superviseur — E5.4 accepté — 8 décembre 2026

**E5.4 est accepté** (commit `6e2da31`). La cape forme une cloche étroite jusqu'aux chevilles. Les bottes, avec leurs ombres de contact, apparaissent à tour de rôle sous l'ourlet. À l'arrêt, les semelles se rangent côte à côte. Il n'y a plus de jambes en « O » ni de pied qui flotte. 53 tests, 143 images/s.

**Point à faire juger par Laïd** : le relief du genou qui pousse le tissu se lit, sur certaines poses (de 320 à 880 ms), comme une **tache claire floue** au milieu de la cape. Si Laïd la remarque, la remplacer par un pli net qui se déplace (ombre et lumière fines) plutôt qu'un dégradé rond.

## Livraison Codex — E5.4, des jambes qui touchent le sol — 8 décembre 2026

### Vérifié — marche et arrêt

La cape tombe jusqu’aux chevilles en cloche étroite. Le genou qui avance dessine un relief sous le tissu. Au fil du pas, l’ourlet découvre la pointe d’une botte, puis de l’autre. À l’arrêt, le pied libre se range le premier, le pied d’appui le rejoint et la cape retombe droite. Le solo filmé comprend 2,08 s de marche suivies de 1,52 s d’arrêt. La vidéo est recadrée sur le personnage depuis le jeu en 1080p. Ses 90 images ont été décodées en 576 × 432 à 25 images/s. [Vidéo de la marche et de l’arrêt](docs/proofs/E5.4/marche-et-arret.webm)

Les douze poses sont espacées de 80 ms sur la foulée de 960 ms. Le balancement du buste et de la lanterne, le hochement de la capuche et le retard de la cape reprennent le mouvement d’E5.3. [Bande des douze poses](docs/proofs/E5.4/cycle-12-poses.png)

### Vérifié — bottes et ombres de contact

- **En marche.** Les bottes restent parallèles sous le bassin. Sur les douze poses, l’écart entre leurs centres varie de 27,9 à 29,0 px en 1080p. Chaque semelle en appui est à la même ordonnée que son ombre. L’autre se soulève au maximum de 4,4 px sur la bande. Son ombre s’atténue et reste sur la dalle. [Gros plan des deux appuis et de l’arrêt](docs/proofs/E5.4/bottes-et-ombres.png)
- **À l’arrêt.** Espace est relâchée à 33,28 m. À 260 ms, les deux semelles ont la même taille et la même ordonnée (Y = 997,6 px). Leurs centres sont à 14,1 px de part et d’autre de l’axe du personnage. Ces valeurs sont identiques à 320 et 360 ms. L’empreinte des pixels du décor reste identique dès le relâchement. Les relevés proviennent des commandes de dessin des semelles et des ombres dans Chrome, avec l’horloge pilotée pour viser chaque pose. [Relevés du cycle et de l’arrêt](docs/proofs/E5.4/mesures.json)

### Vérifié — cadence

Mesure sur le même build dans Chrome 159 en 1 920 × 1 080, avec l’horloge réelle du navigateur et l’accélération AMD Radeon (ANGLE/D3D11).

| Mode | Images en 14 s | Moyenne | Pendant le défilement |
|---|---:|---:|---:|
| [Solo](docs/proofs/E5.4/cadence-solo.json) | 1 997 | 142,6 images/s | 143,2 images/s |
| [Duel](docs/proofs/E5.4/cadence-duel.json) | 2 016 | 144,0 images/s | 144,0 images/s |

### Vérifié — build et tests

`npm run build` passe. Le solo et le duel ont été joués au clavier sur le serveur de stand local avec les requêtes externes bloquées. Le test ajouté vérifie le retour des deux bottes au sol pour des arrêts tous les 0,5 m de 0 à 100 m. La comparaison avec E5.3 confirme que le moteur, ses réglages et l’audio sont identiques.

Sortie de `npm test`

```text
> the-eye@0.1.0 test
> vitest run


 RUN  v5.1.2 .


 Test Files  8 passed (8)
      Tests  53 passed (53)
   Start at  20:06:22
   Duration  248ms (import 41%, tests 23%, transform 20%, worker 16%)
```

### Non vérifié

La perception du contact des bottes depuis la file et la cadence sur le matériel physique du stand restent à valider sur place.

## Ouverture du superviseur — E5.4 : des jambes qui touchent le sol — 8 décembre 2026

**Constat de Laïd sur E5.3** : « les jambes sont **arquées**, et quand un pied est devant l'autre, **on dirait qu'il flotte** ».

**Diagnostic du superviseur** :
- **Arquées** : les jambes partent en biais vers l'extérieur, avec les genoux écartés, et les pieds s'éloignent de l'axe du corps. On obtient des jambes en « O ».
- **Pied qui flotte** : vu de dos, le pied avant est plus loin de la caméra, donc dessiné plus haut à l'écran. Mais rien ne montre qu'il touche le sol : pas d'ombre de contact sous lui, et pas de réduction de taille liée à la perspective. Le cerveau le lit comme un pied en l'air.
- De dos, des jambes articulées en 2D sont difficiles à rendre crédibles, et elles attirent l'œil sur leurs défauts.

### Décision : la cape longue, qui cache les jambes

1. **Robe jusqu'aux chevilles.** La cape descend presque jusqu'au sol. On ne voit plus de jambes en tiges, seulement :
   - **le bout des bottes**, qui apparaît alternativement sous l'ourlet à chaque pas ;
   - **le relief du genou** qui pousse le tissu vers l'avant à chaque foulée, comme une bosse qui se déplace dans la cape.
2. **Ancrage au sol** :
   - chaque botte posée a une **ombre de contact** nette, collée à sa semelle ;
   - la botte avant est dessinée **plus haut et légèrement plus petite**, selon la perspective du sol, avec son ombre de contact. La botte qui passe se soulève de quelques pixels seulement, et son ombre reste au sol en s'atténuant ;
   - **les pieds restent dans l'axe**, sous le bassin, l'écart entre eux ne dépassant pas la largeur des hanches. Aucun angle vers l'extérieur.
3. **Posture d'arrêt** (la capture de Laïd montre le personnage **à l'arrêt**) : on voit encore une jambe grise en avant et l'autre en arrière, avec des bottes décalées, ce qui donne une pose bancale et instable. À l'arrêt :
   - les **deux bottes** reviennent côte à côte sous l'axe de la capuche, à peine visibles sous l'ourlet, chacune avec son ombre de contact ;
   - la cape **pend droite et calme**, sans pan relevé ;
   - le retour à cette pose se fait dans l'amorti prévu (200 à 300 ms).
   **Silhouette de la cape** (même capture) : le pan gauche s'évase comme une aile, et ce sont des jambes grises qui dépassent dessous. La cape doit tomber de façon à peu près symétrique, en forme de cloche étroite, avec un pan opposé qui ne s'écarte pas plus que le bras porteur.
4. On garde le reste d'E5.3 : rythme de 960 ms, poids, hochement de capuche, cape en retard, arrêt amorti, capuche et poing ganté.
5. Aucune règle, aucun réglage, aucun son ne change.

### Preuves

Vidéo de 3 à 4 s (marche puis arrêt), **cadrée sur le personnage** pour qu'il soit lisible ; bande de 12 poses ; gros plan des bottes avec leurs ombres de contact ; `npm test` ; cadence. Commit, puis arrêt.

## Audit du superviseur — E5.3 accepté — 8 décembre 2026

**E5.3 est accepté** (commit `7be7a71`). Bande de 12 poses : genou qui plie, pied qui se soulève puis se repose, bascule du poids, ourlet de cape en retard. Arrêt amorti en 260 ms, décor figé net. Trapèze sombre remplacé par des plis de capuche ; poing ganté sur l'anse. 52 tests, 143 images/s.

**À juger par Laïd** sur la vidéo `docs/proofs/E5.3/marche-et-arret.webm` et en jeu : naturel de la démarche, vitesse apparente des pas par rapport au défilement du sol.

**Point d'attention pour la vidéo de présentation (E6)** : sur la vidéo de preuve, la silhouette paraît petite dans le cadre. À vérifier sur l'écran du jeu en 1080p, où elle devrait mesurer environ 28 % de la hauteur.

## Livraison Codex — E5.3, démarche furtive et finitions du personnage — 8 décembre 2026

### Vérifié — marche et arrêt

Dans le solo filmé, le personnage avance pendant 2,08 s. Au relâchement d’Espace, il s’arrête à 33,28 m, genoux fléchis. Le décor se fige dès cette image. La cape poursuit son mouvement, rebondit légèrement et se stabilise à 260 ms. Le WebM de 3,60 s contient 90 images décodées en 1 920 × 1 080, à 25 images/s. [Vidéo de la marche et de l’arrêt](docs/proofs/E5.3/marche-et-arret.webm)

Une foulée complète dure **960 ms**, soit deux pas de 480 ms à la vitesse du jeu. Le bassin descend à la prise d’appui, puis le buste et la capuche basculent vers la jambe chargée. La bande montre le talon qui se soulève, le genou qui se replie et l’ourlet qui suit avec retard. Hors balancement de caméra, le sommet de la capuche monte de **9,4 px** entre le contact et le milieu d’appui, soit environ 3,1 % de la hauteur du personnage. Le test des semelles vérifie que chaque pied d’appui conserve la même position sur la dalle. [Cycle en douze poses espacées de 80 ms](docs/proofs/E5.3/cycle-12-poses.png)

Les captures proviennent du build de production joué au clavier sur le serveur local. L’horloge des images a été pilotée pour échantillonner une foulée entière. Les empreintes des pixels du décor sont identiques du relâchement à 360 ms. Sur la partie gauche de la cape, l’empreinte change encore entre 240 et 260 ms, puis reste identique aux relevés de 280, 320 et 360 ms. [Mesures de la foulée et de l’arrêt](docs/proofs/E5.3/mesures.json)

### Vérifié — capuche et gant

Des plis de tissu se rejoignent dans la nuque. Sous la manche, les doigts du gant sombre se referment sur l’anse, qui reste visible de part et d’autre du poing. La lanterne oscille sous la main pendant le pas. [Gros plans de la capuche de dos et du poing ganté](docs/proofs/E5.3/capuche-et-gant.png)

### Vérifié — cadence

Mesure distincte de la vidéo, avec l’horloge réelle de Chrome 159 en 1080p, sur AMD Radeon (ANGLE/D3D11). Chaque partie a duré 14 s. Les touches étaient maintenues pendant les phases de marche.

| Mode | Images comptées | Moyenne | Pendant le défilement |
|---|---:|---:|---:|
| [Solo](docs/proofs/E5.3/cadence-solo.json) | 2 001 | 142,9 images/s | 143,6 images/s |
| [Duel](docs/proofs/E5.3/cadence-duel.json) | 2 016 | 144,0 images/s | 144,0 images/s |

### Vérifié — build et tests

`npm run build` passe. Le build filmé et les deux mesures de cadence portent la même empreinte Vite. Les parties au clavier se sont déroulées avec les requêtes externes bloquées. Le moteur, les réglages et l’audio sont identiques au commit E5.2.

Sortie de `npm test`

```text
> the-eye@0.1.0 test
> vitest run


 RUN  v5.1.2 .


 Test Files  8 passed (8)
      Tests  52 passed (52)
   Start at  13:25:23
   Duration  288ms (transform 42%, import 33%, tests 13%, worker 12%, environment 1%)
```

### Non vérifié

Le naturel perçu de la démarche et sa lisibilité depuis la file restent à apprécier sur place. La cadence sur le matériel physique du stand reste à mesurer.

## Ouverture du superviseur — E5.3 : une démarche naturelle, et finitions du personnage — 8 décembre 2026

**Constat de Laïd** : « la démarche du personnage n'est pas très naturelle ».

**Diagnostic du superviseur** (bande de marche d'E5.2) :
- seules **deux tiges** bougent sous une **cape rigide** : le corps, la capuche et l'ourlet restent figés ;
- **aucun poids** : pas de rebond vertical, pas de bascule latérale vers la jambe d'appui ;
- foulée **courte et rapide** (360 ms pour un cycle complet), qui fait un piétinement plutôt qu'une marche ;
- **jambes droites**, sans flexion du genou ni décollement du pied.

**Direction retenue : une démarche furtive**, cohérente avec le jeu (on s'approche en douce d'un œil qui peut se retourner). Légèrement accroupie, prudente et pesée.

### À livrer — animation seulement, aucune règle ni réglage ne change

1. **Cycle plus lent et plus ample** : un cycle complet entre 0,9 et 1,1 s à la vitesse de jeu, avec des pas plus longs. La distance parcourue par pas doit **correspondre au défilement du sol**, sans glissement des pieds.
2. **Poids du corps** :
   - rebond vertical de 2 à 4 % de la hauteur, le point bas au contact du pied ;
   - légère bascule latérale du buste et de la capuche vers la jambe d'appui ;
   - **petit hochement de capuche** à chaque pas.
3. **Jambes** : flexion du genou visible sous la cape, le pied qui se décolle (talon d'abord), passe et se repose. Posture légèrement fléchie (marche furtive).
4. **Cape** : l'ourlet **se balance en retard** sur les jambes (inertie), les plis suivent la jambe avant, et la cape se tasse quand le personnage s'arrête.
5. **Bras** : la lanterne garde son balancement. Le bras libre, s'il est visible, balance en opposition.
6. **Arrêt** : le personnage se fige en posture d'arrêt furtif (genoux fléchis, immobile), et la cape termine son mouvement en 200 à 300 ms avec un léger rebond amorti. Le décor, lui, s'arrête toujours net.
7. **Finitions** :
   - remplacer le **trapèze sombre** visible dans le dos, sous la capuche, par des plis de tissu (l'ouverture du visage ne se voit pas de dos) ;
   - la **main** devient un poing ganté sombre refermé sur l'anse.

### Preuves

Une **vidéo courte** (WebM ou GIF, 3 à 4 s) d'un solo vu de la caméra de jeu, avec une marche puis un arrêt ; une **bande de 12 images** d'un cycle ; un gros plan de la capuche de dos et de la main ; `npm test` ; cadence. Commit, puis arrêt.

## Audit du superviseur — E5.2 accepté — 8 décembre 2026

**E5.2 est accepté** (commit `567071c`). La caméra suit le joueur : la silhouette garde 303 px tandis que la ligne et l'œil s'approchent. Le décor s'arrête au relâchement, vérifié au pixel. En duel, le retardataire est suivi et la plus petite silhouette mesure 109 px. Les jambes alternent avec un appui vertical et reviennent sous le corps en 100 ms ; la manche rejoint la main et la lanterne se balance. 50 tests, 143 images/s.

**Finitions notées pour plus tard, non bloquantes** :
- un **trapèze sombre** reste visible au dos, sous la capuche (l'ouverture du visage ne devrait pas se voir de dos) : le remplacer par des plis de capuche ;
- la **main** est une simple pastille beige : lui donner une forme de poing refermé sur l'anse, dans la teinte de la manche ou en gant sombre.

**Prochaine étape** : recette de Laïd sur la version E5.2 (solo, HARD, duel, à deux si possible). Ensuite, ouverture d'E6 : finitions ci-dessus si Laïd les confirme, puis préparation de la soumission.

## Livraison Codex — E5.2, caméra de poursuite et marche — 8 décembre 2026

### Vérifié — caméra et arrivée en solo

La caméra avance derrière le personnage. Le point d’appui reste à la même hauteur à 1,4 px de balancement près. Les arches, les joints, la ligne et le globe sont projetés depuis leurs positions dans le couloir. Entre 0 et 95 m, la silhouette au repos garde une hauteur de 303 px (28,0 % de l’écran), tandis que la ligne descend de 276 px.

Captures du build de production dans Chrome 159, au clavier, en 1 920 × 1 080. L’horloge des images est pilotée pour atteindre les distances exactes. Les hauteurs des silhouettes sont lues entre la capuche et les bottes, hors ombre et halo. L’ordonnée Y part du haut de l’écran. [Mesures détaillées](docs/proofs/E5.2/mesures.json)

| Capture solo | Hauteur du personnage | Y des bottes | Diamètre visible de l’œil | Y de la ligne |
|---|---:|---:|---:|---:|
| [0 m](docs/proofs/E5.2/solo-00m.png) | 303 px | 1 001 px | 323 px | 672 px |
| [25 m](docs/proofs/E5.2/solo-25m.png) | 303 px | 1 002 px | 365 px | 702 px |
| [50 m](docs/proofs/E5.2/solo-50m.png) | 303 px | 1 000 px | 419 px | 744 px |
| [75 m](docs/proofs/E5.2/solo-75m.png) | 303 px | 1 001 px | 491 px | 824 px |
| [95 m](docs/proofs/E5.2/solo-95m.png) | 303 px | 1 001 px | 569 px | 948 px |

À 100 m, il reste 110 px entre le globe et la capuche, et 402 px entre le globe et la ligne. Le recul de l’œil ramène son diamètre de 593 à 187 px en 800 ms. Au niveau suivant, le joueur repart à 0 m et la ligne retrouve son ordonnée initiale de 672 px.

### Vérifié — cadrage en duel

La caméra reste au milieu des voies, à la hauteur du retardataire. Au-delà de 45 m d’écart, elle recule progressivement en conservant la taille du retardataire. Les deux joueurs partagent les mêmes joints et la même dalle fendue.

| Capture | P1, cyan | P2, orange | Espace entre l’œil et la capuche de P2 |
|---|---:|---:|---:|
| [40 m contre 60 m](docs/proofs/E5.2/duel-40m-60m.png) | 303 px (28,0 %) | 202 px (18,7 %) | 68 px |
| [20 m contre 80 m](docs/proofs/E5.2/duel-20m-80m.png) | 303 px (28,0 %) | 127 px (11,8 %) | 30 px |

Rôles inversés, P2 au départ et P1 entre 93,6 et 100 m, la plus petite hauteur mesurée sur 28 positions est de **109,03 px** (10,10 %), pour un seuil de 97,2 px. Lors d’une capture par l’œil, le pétrifié reste visible pendant la peur. À la reprise, P2 revient à 0 m et la caméra le suit, tandis que P1 reste à 20 m. [Capture de la peur](docs/proofs/E5.2/peur-petrifie.png)

### Vérifié — marche, manche et arrêt du décor

Les huit poses espacées de 45 ms couvrent une foulée de 360 ms. Les jambes alternent tous les 180 ms. La jambe d’appui reste verticale et sa semelle garde le même point sur la dalle pendant le passage du bassin. Sur la bande, la silhouette en mouvement mesure de 287 à 314 px. La manche rejoint la main sous la capuche, avec un pli au coude. La cage oscille depuis l’anse et revient à la verticale à l’arrêt. [Bande des huit poses](docs/proofs/E5.2/bande-marche.png) · [Gros plan du bras et de la lanterne](docs/proofs/E5.2/gros-plan-lanterne.png)

À 12,24 m, l’empreinte SHA-256 de tous les pixels du décor change pendant la marche, puis reste identique au relâchement, à 100 ms et à 400 ms. À 100 ms, les deux jambes sont revenues sous le corps et les bottes ont retrouvé leur ordonnée de repos (Y = 1 002 px). [90 ms avant l’arrêt](docs/proofs/E5.2/arret-avant.png) · [Relâchement](docs/proofs/E5.2/arret-0ms.png) · [100 ms](docs/proofs/E5.2/arret-100ms.png) · [400 ms](docs/proofs/E5.2/arret-400ms.png)

### Vérifié — cadence, build et tests

En duel, Chrome 159 avec accélération AMD Radeon (ANGLE/D3D11) a rendu 2 000 images en 14,001 s, soit **142,9 images/s** en 1080p. Sur les périodes où le retardataire avance et où le couloir défile, 1 120 images en 7,785 s donnent **143,9 images/s**. Cette mesure utilise l’horloge réelle du navigateur. [Rapport de cadence](docs/proofs/E5.2/cadence.json)

`npm run build` passe. Le duel au clavier a également été joué sur le serveur de stand local avec les requêtes externes bloquées. Le navigateur n’en a émis aucune. La comparaison Git avec E5.1 confirme que le moteur, ses réglages et le code audio sont identiques.

Sortie de `npm test`

```text
> the-eye@0.1.0 test
> vitest run


 RUN  v5.1.2 .


 Test Files  8 passed (8)
      Tests  50 passed (50)
   Start at  09:05:23
   Duration  262ms (import 39%, transform 32%, tests 16%, worker 13%)
```

### Non vérifié

La sensation de marche, la lisibilité depuis la file et la cadence sur le matériel physique du stand restent à valider sur place.

## Audit du superviseur — E5.1 accepté comme étape ; ouverture d'E5.2 — 8 décembre 2026

**E5.1 est accepté** : la projection à caméra fixe répartit maintenant le parcours (50 m à 50,1 % du trajet), les silhouettes ne descendent pas sous 10 % de l'écran, et l'œil ne masque rien. 49 tests.

**Mais deux remarques de Laïd, arrivées pendant E5.1, changent la caméra :**
1. Avec la caméra fixe, **on a l'impression que c'est l'œil qui avance vers nous**, et pas nous qui avançons.
2. **Les jambes sont obliques** pendant la marche.

**E5.2** : la section « E5.2 — caméra de poursuite et marche du personnage », dans l'entrée d'audit E5 plus bas, a été réécrite. Elle remplace la caméra fixe par une caméra qui suit le joueur, et corrige le cycle de marche. Elle prévaut sur la projection d'E5.1 pour le rendu de course. L'écran d'accueil peut garder sa vue fixe.

## Livraison Codex — E5.1, projection du couloir — 8 décembre 2026

À **50 m**, les pieds du personnage sont à **50,1 %** du trajet vertical entre le départ et la ligne d’arrivée. La même projection place les silhouettes, les joints et la dalle fendue. Elle réserve **124 px** à la seconde moitié du parcours, dont **12,4 px** pour les cinq derniers mètres, en 1080p.

### Vérifié — captures et mesures

Build de production joué au clavier dans Chrome 159 en 1 920 × 1 080. L’horloge des images a été pilotée pour atteindre les distances indiquées par le moteur. L’ordonnée Y part du haut de l’écran. La hauteur va du sommet de la capuche au bas des bottes, par lecture des pixels opaques du corps. Le halo et l’ombre au sol sont exclus. L’écart mesure la distance verticale libre entre le bas visible du globe et la capuche. Valeurs arrondies au pixel. [Mesures détaillées](docs/proofs/E5.1/mesures.json)

| Capture | Personnage | Distance | Y des bottes | Hauteur visible | Écart sous l’œil |
|---|---|---:|---:|---:|---:|
| [Départ](docs/proofs/E5.1/solo-00m.png) | Solo | 0 m | 1 038 px | 314 px | 92 px |
| [Premier quart](docs/proofs/E5.1/solo-25m.png) | Solo | 25 m | 976 px | 267 px | 78 px |
| [Mi-parcours](docs/proofs/E5.1/solo-50m.png) | Solo | 50 m | 913 px | 220 px | 65 px |
| [Troisième quart](docs/proofs/E5.1/solo-75m.png) | Solo | 75 m | 851 px | 173 px | 51 px |
| [Approche de l’arrivée](docs/proofs/E5.1/solo-95m.png) | Solo | 95 m | 801 px | 135 px | 40 px |
| [Duel](docs/proofs/E5.1/duel-40m-60m.png) | P1 cyan, arrêté | 40 m | 938 px | 239 px | 72 px |
| Même capture | P2 orange, en marche | 60 m | 892 px | 171 px | 93 px |

- **Taille minimale.** De 95 à 99,75 m, un relevé de marche tous les 25 cm, complété à 99,99 m, donne un minimum de **109,65 px** (10,15 % de l’écran). Le seuil demandé est de 97,2 px. À 100 m, la silhouette debout mesure 130 px.
- **Dégagement.** Le diamètre visible du globe passe de 323 px à 593 px (29,95 % à 54,91 %). À 100 m, il reste 33 px entre le globe et la capuche et 164 px jusqu’à la ligne, située à Y = 789 px. Le test de projection vérifie également que le canevas entier de chaque silhouette passe sous l’enveloppe maximale du globe à chaque mètre du parcours, en formats paysage et portrait.
- **Périmètre.** Le rendu de course utilise la nouvelle projection. L’accueil continue d’utiliser la projection E5. Les règles, les réglages de difficulté et les sons sont identiques au commit E5 `d330418`. Le build TypeScript/Vite passe.

### Sortie de `npm test`

```text
> the-eye@0.1.0 test
> vitest run


 RUN  v5.1.2 .


 Test Files  8 passed (8)
      Tests  49 passed (49)
   Start at  08:49:35
   Duration  300ms (import 40%, transform 29%, worker 15%, tests 15%)
```

### Non vérifié

La lisibilité depuis la file d’attente sur le matériel physique du stand reste à vérifier sur place.

## Audit du superviseur — E5 accepté avec une correction (E5.1) — 8 décembre 2026

**E5 est accepté sur le fond** (commit `d330418`). La qualité visuelle est nettement au-dessus du prototype : nef voûtée, lanternes qui éclairent les joints, pétrification très lisible, recul de l'œil. Moteur identique à E4, 48 tests, 144 images/s en solo et 102 en duel.

**Un défaut de lisibilité, visible sur les captures** : la perspective écrase la seconde moitié du parcours.
- À **49 m**, le personnage est déjà presque sur la ligne d'arrivée, et minuscule. De 50 à 100 m, il ne parcourt plus que quelques dizaines de pixels.
- En duel, à 50 et à 60 m, les deux silhouettes sont toutes petites, juste sous la ligne : depuis la file, on ne voit pas qui mène, et l'essentiel de la course se joue dans une zone illisible.

### E5.2 (réécrit le 8 décembre après la livraison d'E5.1) — caméra de poursuite et marche du personnage, rien d'autre

**Décision de Laïd (8 décembre) : c'est le joueur qui doit avancer, pas l'œil.** Avec la caméra fixe, l'œil qui grossit donne l'impression que c'est lui qui vient vers nous. On remplace donc la caméra fixe par une **caméra qui suit le joueur**. Ça règle aussi l'écrasement de la seconde moitié du parcours.

1. **Caméra de poursuite**, basse, derrière le personnage, légèrement au-dessus de son épaule :
   - le personnage reste **à position et taille constantes** à l'écran (bas du tiers central, environ 25 à 30 % de la hauteur) ;
   - c'est **le couloir qui défile** : arches, joints et dalles passent de part et d'autre de la caméra, avec un vrai effet de profondeur ;
   - **l'œil grossit naturellement** parce que la caméra s'en approche, selon la perspective réelle, et on supprime l'agrandissement artificiel ;
   - **quand le joueur s'arrête, tout le décor s'arrête net** : c'est le retour visuel le plus clair possible pour lui ;
   - un léger balancement de caméra pendant la marche, de 1 à 2 pixels, et aucun pendant l'arrêt.
2. **Duel** : la caméra suit le joueur **le plus en retard** (milieu entre les deux voies). Le meneur apparaît plus loin, plus petit, dans sa voie. La dalle fendue et les joints communs permettent toujours de comparer. Le meneur ne doit jamais faire moins de 9 % de la hauteur de l'écran : si l'écart est trop grand, la caméra recule ou s'élève progressivement pour garder les deux silhouettes lisibles.
3. **Arrivée** : la ligne lumineuse s'approche réellement. Le recul « blessé » de l'œil est conservé. L'œil ne masque jamais un personnage ni la ligne. Le pétrifié reste visible pendant la peur. Au niveau suivant, la caméra revient à l'entrée du couloir.
4. **Marche du personnage (remarque de Laïd)** : en déplacement, les jambes paraissent **obliques**, comme figées en biais, au lieu de marcher. Corriger le cycle de marche :
   - les jambes partent de sous le bassin et **alternent** (une en avant, une en arrière), avec un balancement de la cape synchronisé ;
   - au contact du sol, la jambe d'appui est **verticale** sous le corps ; aucune pose fixe en biais, aucun effet de patin qui glisse ;
   - la cadence des pas suit la vitesse d'avance ; l'inclinaison du buste reste légère ;
   - à l'arrêt, les deux jambes reviennent sous le corps en moins de 150 ms.
   - **Bras porteur de la lanterne (remarque de Laïd, capture du 8 décembre)** : aujourd'hui, c'est un **panneau plat et rigide** qui sort de l'épaule, avec un coin sombre anguleux à la jonction de la capuche, et il n'est pas relié de façon crédible à la main. Le refaire en **manche de cape** :
     - elle naît sous le bord de la capuche, sans arête ni triangle sombre à l'épaule ;
     - elle a la même matière et le même éclairage que la cape ;
     - elle est **légèrement pliée au coude**, et se termine par une main qui tient l'anse de la lanterne ;
     - la lanterne pend sous la main et **se balance** avec les pas (pendule amorti), puis s'immobilise à l'arrêt ;
     - le bras opposé, s'il est visible, suit la même logique.
   - Preuve : une **bande de 8 images** d'un cycle de marche complet, plus une capture de l'arrêt, avec un **gros plan** du bras et de la lanterne.
5. Aucun changement de règle, de réglage, de son ni d'écran d'attente.

### Preuves

Captures en 1080p : solo à 0, 25, 50, 75 et 95 m (le personnage reste à la même place, le couloir et l'œil changent) ; duel à 40 contre 60 m et à 20 contre 80 m, avec la hauteur mesurée de chaque silhouette ; courte vidéo ou série d'images montrant l'arrêt net du décor ; mesure de cadence en duel. `npm test`. Commit, puis arrêt.

## Livraison Codex — E5, le couloir — 8 décembre 2026

Le solo, le HARD et le duel se jouent dans le couloir à caméra fixe. Les deux voies du duel partagent les mêmes joints et la dalle fendue à mi-parcours. La lumière de chaque lanterne suit les joints sous les pieds du personnage. Le globe E4 garde son pivot et son indice vasculaire. Le [prototype de composition](prototypes/corridor-prototype.html) accompagne la livraison.

### Vérifié

1. **Progression et arrivée.** Traversée du premier niveau au clavier sur le build de production. Le globe occupe environ 30 % de la hauteur au départ et 54 % à 95 m. À 100 m, il recule dans le noir et ses vaisseaux pâlissent. Au niveau 2, le personnage revient à 0 m et l’œil retrouve sa taille de départ. [Départ](docs/proofs/E5/01-solo-depart.png) · [49 m](docs/proofs/E5/02-solo-milieu.png) · [95 m](docs/proofs/E5/03-solo-arrivee.png) · [Recul](docs/proofs/E5/04-recul.png)
2. **Duel sans son.** Les deux joueurs ont atteint ensemble le joint précédant la dalle fendue. Après relâchement de A, la lanterne cyan est restée à 50,25 m tandis que la silhouette orange, penchée en avant, a franchi le joint et dépassé 60 m. Le son était coupé avec M pendant tout le duel. [Repères communs](docs/proofs/E5/05-duel-reperes.png) · [Cyan arrêté, orange en marche](docs/proofs/E5/05-duel-sans-son.png)
3. **Prise.** Le personnage pris devient gris et craquelé, sa lanterne s’éteint. En duel, **397,5 ms** ont séparé la première pose de pierre de l’apparition de la peur plein écran. Après la peur, le joueur pris était à 0 m et l’autre toujours à 50,25 m. La capture rapprochée provient d’une deuxième prise, à l’entrée du couloir. [Pétrification](docs/proofs/E5/06-petrification.png)
4. **Attente et HARD.** Les six séquences d’attente ont été observées dans le navigateur. Les tests vérifient l’exclusion du geste précédent, la variation de durée et l’immobilité de la pause. En HARD, l’empreinte d’une zone de brume de 96 × 64 px est identique de dos, pendant le pivot et de face. Seuls le titre, le niveau et les mètres apparaissent comme texte pendant le jeu. [Pause](docs/proofs/E5/attente-rest.png) · [Coup d’œil](docs/proofs/E5/attente-glance.png) · [Rotation](docs/proofs/E5/attente-turn.png)
5. **Règles et exécution hors ligne.** Comparaison Git avec E4 (`02753fd`) sur tout `src/engine/` : fichiers identiques. Le build TypeScript/Vite passe. Chrome a chargé le jeu depuis le serveur de boucle locale, avec les requêtes externes bloquées. Aucune erreur de page ni tentative d’accès externe pendant la recette principale. [Relevé de recette](docs/proofs/E5/recette.json)

### Cadence en jeu

Chrome 159, WebGL ANGLE/D3D11 sur AMD Radeon intégré, fenêtre de **1 920 × 1 080**, facteur de pixels 1. Le relevé compte les rappels d’animation du navigateur pendant le déplacement, captures comprises.

| Parcours | Durée | Images d’animation | Cadence moyenne |
|---|---:|---:|---:|
| Solo, du départ à 95 m | 10,65 s | 1 533 | **144,0 images/s** |
| Duel sans son, jusqu’au passage de la dalle fendue | 8,53 s | 875 | **102,5 images/s** |

### Sortie de `npm test`

```text
> the-eye@0.1.0 test
> vitest run


 RUN  v5.1.2 .


 Test Files  8 passed (8)
      Tests  48 passed (48)
   Start at  08:31:53
   Duration  318ms (import 42%, transform 28%, worker 15%, tests 14%)
```

### Non vérifié

La cadence sur le PC physique du stand et la capacité d’un spectateur dans la file à reconnaître, sans son, le joueur arrêté restent à vérifier sur place. Les mesures de cadence portent sur les deux parcours ci-dessus.

## Audit E4 accepté — ouverture du jalon E5 : le couloir — 8 décembre 2026

**E4 est accepté** (commit `02753fd`). Tolérance arbitrée appliquée ; les trois critères de simulation sont atteints (débutant audacieux : 26 s et niveau 3 ; joueur moyen : 66 s ; 0,05 % de parties au-delà de 180 s). Endurance de 2 h et 123 cycles sans erreur. Tas JavaScript stable (2,9 Mo), nœuds DOM et écouteurs stables : aucune fuite. La cadence passe de 144 à 131 images/s vers la première heure, puis se stabilise ; ça reste très au-dessus de 60. À surveiller sur le PC du stand.

### E5 — à livrer

Lis l'entrée « Décisions de Laïd pour le jalon E5 » (plus bas) et les propositions « Slow Roads ». Référence de composition : `prototypes/corridor-prototype.html` (à commiter avec ce jalon). Le globe reste celui d'E3.1 et E4.

1. **Couloir en perspective.**
   - Caméra fixe, point de fuite sous l'œil. Sol de dalles avec des joints transversaux, murs latéraux, brume vers le fond.
   - **Lisibilité** (propositions Slow Roads retenues) :
     - joints nets au premier plan, contraste qui s'estompe vers le fond ; seuls l'œil et la ligne d'arrivée gardent des contours nets au loin ;
     - **la lanterne éclaire les joints** autour du personnage, pour voir qui avance et qui s'est arrêté ;
     - **repères communs aux deux couloirs** en duel : quelques joints remarquables qui traversent les deux voies, dont une dalle fendue à mi-parcours.
   - **Ligne d'arrivée** lumineuse sous l'œil.
   - En HARD, la brume garde une teinte constante pendant le retournement, pour ne pas donner d'indice supplémentaire.
2. **L'œil dans le couloir** : sa taille grandit avec la progression du joueur de tête (de 30 % à 55 % de la hauteur de l'écran environ). Quand un joueur franchit l'arrivée, l'œil **recule, blessé** (il rapetisse dans le noir, veines qui pâlissent), puis revient au niveau suivant.
3. **Personnage calculé** : silhouette encapuchonnée avec une lanterne (cyan pour P1, orange pour P2).
   - Marche procédurale courbée quand il avance, immobile quand il s'arrête, la lanterne vacille.
   - Taille selon la perspective ; même éclairage que le globe ; la lanterne éclaire le sol.
   - **Pris : il se pétrifie** (gris, craquelures, lanterne éteinte) pendant environ 400 ms, puis la peur se déclenche. Ce délai ne change pas la règle de prise du moteur.
   - En duel, le joueur pris repart de l'entrée de son couloir après la peur.
4. **Écran d'attente varié** : bibliothèque d'au moins 6 séquences (regard lent vers la file, coup d'œil brusque, faux retournement, pause immobile, rotation par un côté au hasard, tremblement d'impatience), avec des durées tirées au hasard ; jamais deux fois la même séquence de suite. Le couloir, vide, est visible à l'accueil.
5. **Aucune règle de jeu ni aucun réglage de difficulté ne change.** Le moteur fournit déjà la position de chaque joueur : le couloir n'est qu'un nouveau rendu.

### Preuves

`npm test` ; captures en 1080p (solo au départ, à mi-parcours, près de l'arrivée ; duel avec les repères communs ; pétrification ; recul de l'œil ; trois séquences d'attente différentes) ; mesure de cadence en jeu ; test sans son d'un duel : capture où l'on voit clairement qu'un joueur avance et que l'autre est arrêté. Sépare « vérifié (comment) » et « non vérifié ». Commit, puis arrêt.

## Clôture E4 — 8 décembre 2026

La tolérance après ouverture complète suit désormais `max(90, 420 − 45 × niveau)` ms en solo, HARD et duel. Elle vaut 375 ms au niveau 1, 105 ms au niveau 7 et 90 ms dès le niveau 8. La vitesse reste de 16 m/s.

### Vérifié — les trois critères de difficulté

| Critère arbitré | Mesure sur le moteur final | Verdict |
|---|---|---|
| Audacieux à 350 ms, médiane ≥ 20 s ou niveau ≥ 2 | 26,40 s et niveau 3, contre 4,25 s et niveau 1 avant arbitrage | Atteint |
| Mélange à 250 ms, médiane de 60 à 120 s | 66,17 s sur 2 000 parties, avec 1 000 de chaque stratégie | Atteint |
| Moins de 5 % de parties au-delà de 180 s | 3 sur 6 000, soit 0,05 % | Atteint |

Simulation relancée avec les mêmes graines et les mêmes stratégies. Les 6 000 parties se sont terminées. Le niveau médian du mélange à 250 ms est 6. [Rapport final de simulation](docs/proofs/E4/simulation-finale.json) · [Script de reproduction](scripts/simulation.mjs)

| Réaction | Stratégie | Durée médiane | Niveau médian | Parties > 180 s sur 1 000 |
|---:|---|---:|---:|---:|
| 180 ms | Prudente | 116,01 s | 9 | 3 |
| 180 ms | Audacieuse | 58,23 s | 6 | 0 |
| 250 ms | Prudente | 94,96 s | 7 | 0 |
| 250 ms | Audacieuse | 46,70 s | 5 | 0 |
| 350 ms | Prudente | 88,50 s | 7 | 0 |
| 350 ms | Audacieuse | 26,40 s | 3 | 0 |

### Rapport final d’endurance

**2 h 00 min 44 s réelles**, du 7 décembre à 23 h 53 au 8 décembre à 1 h 54 (Paris). Chrome 159, GPU AMD Radeon intégré sous ANGLE/D3D11, fenêtre de 1 920 × 1 080. Le même onglet a achevé **123 solos, 123 HARD, 123 duels et 123 retours par inactivité**. Le scénario a franchi minuit. Il s’est terminé avec un code de sortie 0, sans erreur de page, plantage ni requête externe observés. [Relevés du navigateur](docs/proofs/E4/endurance.json) · [Mémoire des processus](docs/proofs/E4/memoire-processus.json)

| Mesure | Après échauffement | Fin |
|---|---:|---:|
| Dessins WebGL/s en solo, canevas de 637 px | 143,97 | 130,58 |
| Dessins WebGL/s à l’accueil, canevas de 324 px | 137,24 | 130,98 |
| Tas JavaScript après collecte | 2,73 Mio | 2,85 Mio |
| Documents / nœuds DOM / écouteurs | 1 / 403 / 44 | 1 / 431 / 44 |
| Mémoire privée des 9 processus Chrome | 517,14 Mio | 488,50 Mio |

Les relevés WebGL couvrent cinq secondes par scène. La cadence en jeu baisse d’environ 9,3 % entre les deux extrémités. À partir du relevé de la 45ᵉ minute, elle reste comprise entre 130,33 et 131,25 dessins/s. Le nombre de nœuds reste alors à 431 et le tas reste proche de 2,85 Mio sur les trois derniers relevés. Les 125 mesures de mémoire privée, de la 7ᵉ minute aux dix dernières secondes, varient de 482,50 à 652,45 Mio.

### Vérifié — jeu et tests

Le build final passe `npm run build`. Les tests couvrent la progression de la tolérance jusqu’au plancher, la prise juste après son expiration, le score HARD et le stockage du badge. Les captures et la recette visuelle ont été réalisées sur le build E4 avant l’arbitrage. [Accueil](docs/proofs/E4/01-accueil.png) · [HARD en jeu](docs/proofs/E4/02-hard.png) · [Résultat](docs/proofs/E4/03-resultat.png) · [Classement](docs/proofs/E4/04-board.png) · [Iris de face à dos](docs/proofs/E4/05-continuite.png) · [Mesures sonores et clavier](docs/proofs/E4/recette.json)

#### Sortie de `npm test`

```text
> the-eye@0.1.0 test
> vitest run


 RUN  v5.1.2 .


 Test Files  7 passed (7)
      Tests  46 passed (46)
   Start at  00:15:42
   Duration  289ms (transform 39%, import 36%, worker 13%, tests 11%)
```

### Non vérifié

L’endurance engagée avant l’arbitrage a exercé le build `index-R8q8g4T6.js`, avec la tolérance précédente. La nouvelle tolérance a été vérifiée par les tests et la simulation sur le moteur final. La cause du changement de cadence reste indéterminée. Le clavier physique du stand, ses enceintes en hall et la réaction de visiteurs réels restent à éprouver sur place.

## Audit du superviseur — E4 (en attente de commit) et arbitrage de difficulté — 8 décembre 2026

**Constat** : E4 est livré dans l'arbre de travail **mais pas encore commité**, et l'endurance de 2 heures est en cours (premier relevé sain : 2,7 Mio de tas, 144 images/s, aucune erreur). Mode HARD, badge, iris en ellipse (zéro colonne affectée à 90°), sons mesurés sans écrêtage, clavier A + L + X et persistance opérateur : conformes. 45 tests.

**Arbitrage de difficulté.** Le chiffre décisif pour un stand est le joueur ordinaire qui découvre le jeu : à 350 ms en audacieux, la médiane est de **4,25 s, niveau 1**. Un visiteur sur deux serait éliminé en quatre secondes dès sa première partie. C'est inacceptable pour une première impression.
- **Retenu : la proposition 2**, une tolérance de `max(90, 420 − 45 × niveau)` ms (375 ms au niveau 1, 90 ms dès le niveau 8). Elle pardonne aux débutants et garde la difficulté pour les bons.
- **Écarté : 14 m/s.** Ça rallonge les parties des joueurs prudents rapides (130 s) sans aider ceux qui relâchent tard.
- **Critères à vérifier par simulation avec la nouvelle tolérance** (6 profils, mêmes graines) : 350 ms audacieux, médiane ≥ 20 s ou niveau ≥ 2 ; mélange 250 ms, médiane de 60 à 120 s ; moins de 5 % au-delà de 180 s, tous profils confondus. Si un critère échoue, ne retouche rien d'autre : rends le tableau et arrête-toi.

**Pour clore E4** : appliquer la tolérance retenue dans `settings.ts` (et mettre à jour les tests), relancer la simulation, attendre la fin de l'endurance de 2 heures, coller le rapport final, puis **commiter**.

**Propositions « Slow Roads »** : notées pour l'ouverture d'E5. Les pistes 2 (effacer les détails vers le fond) et 3 (repère commun en duel) sont pressenties ; la piste 1 (lanterne qui révèle les joints) sera essayée.

## Propositions — Slow Roads et le couloir E5 — 8 décembre 2026

**Vérifié avec REA.** Le parcours partagé de Slow Roads s’est arrêté à la vérification humaine de Cloudflare. Deux images publiées par l’auteur ont pu être examinées. Sur la première, les herbes et les marquages proches se détachent devant des collines peu détaillées. Sur la seconde, le phare éclaire une petite zone de chaussée tandis que les collines se superposent dans la brume. [Galerie officielle](https://topographinteractive.itch.io/slow-roads) · [Explications de l’auteur sur le sol et la brume](https://www.reddit.com/r/threejs/comments/1iekc71/slow_roads_20_endless_procedurallygenerated/)

**Pistes pour arbitrage E5.** La maquette possède déjà les dalles, la brume et le halo des lanternes. Trois essais de rendu pourraient en améliorer la lecture au stand.

1. **Révéler les joints sous chaque lanterne.** À chaque pas, la tache cyan ou orange découvre le bord de la dalle suivante. Au relâchement, elle reste sur le même joint. En duel, la lumière permettrait de voir qui continue à avancer même en regardant l’œil.
2. **Effacer les détails vers le fond.** Garder quelques joints nets au premier plan, puis fondre progressivement leur contraste et celui des murs. Réserver les contours nets du fond à l’œil et à la ligne d’arrivée. En HARD, garder la brume de teinte constante pendant le retournement pour préserver la lecture des vaisseaux.
3. **Donner une échelle commune au duel.** Faire traverser les deux voies par quelques joints de dalle reconnaissables, par exemple une dalle fendue à mi-parcours. Depuis la file, on pourrait comparer les deux lanternes à ce même repère, même quand les silhouettes se rapprochent à l’écran.

**Complément vérifié sur le jeu en mouvement.** La fenêtre Chrome installée affichait le monde HILLS, la route NORMAL et le code `A2-5c67e1ab`. Les captures Windows montrent le passage de 1,5 à 2,1 km. À 2,1 km, sur deux vues successives à 86,6 puis 87,9 km/h, l’arrière de la voiture reste près du centre. Le marquage blanc glisse à sa droite tandis que la crête lointaine se décale peu. REA a comparé deux zones fixes de ces vues (180 × 75 px, ramenées à 72 × 30). L’écart absolu moyen par canal sur 255 atteint 13,34 dans la zone de route proche et 6,25 sur les collines lointaines. Ces valeurs décrivent la variation de couleur sur cet intervalle.

**Essai proposé pour E5.** Garder la caméra du duel fixe et faire passer les deux lanternes sur les mêmes joints transversaux. Un joueur qui relâche reste sur son joint pendant que l’autre franchit le suivant. L’observation en conduite suggère qu’un repère proche suffit à rendre ce déplacement lisible tout en laissant l’œil visible au fond.

**Non vérifié.** L’effet sur les joueurs de The Eye. Montrer un duel sans son depuis la file et demander quelle silhouette vient de s’arrêter pendant que l’autre continue.

## Livraison intermédiaire Codex — E4 avant arbitrage — 8 décembre 2026

Le solo HARD démarre avec **H**, qui sert aussi à avancer. Le niveau, les mètres et la piste restent visibles. Le joueur lit le retournement dans l’œil et ses vaisseaux. En HARD, seuls les pas et le cri sont audibles. Le multiplicateur s’applique une fois à la somme des niveaux terminés et de leurs bonus Nerve. L’arrondi précède l’ajout des mètres entiers du dernier niveau.

### Vérifié

1. **Partie et classement.** Sur le build de production à 1 920 × 1 080, saisie au clavier d’un résultat normal puis d’un HARD après passage au niveau 2. Le résultat HARD de 2 291 points et son badge sont apparus sur les deux pages du même profil. [Accueil](docs/proofs/E4/01-accueil.png) · [Partie HARD](docs/proofs/E4/02-hard.png) · [Résultat](docs/proofs/E4/03-resultat.png) · [Classement du jour](docs/proofs/E4/04-board.png)
2. **Iris.** Le disque sous la cornée se projette en ellipse. Sur un rendu WebGL de 220 px, changer la dilatation affecte 101 colonnes de face, 26 à 75°, 9 à 85°, 2 à 89° et zéro à 90°, 120° et 180°. Le relevé retient les colonnes ayant au moins trois pixels dont la somme des écarts RVB dépasse 16 sur 765. Les deux rangées montrent la vue normale et la peur. [Planche de continuité](docs/proofs/E4/05-continuite.png)
3. **Son.** Le battement utilise la même enveloppe que les vaisseaux. En rendu Web Audio mono à 48 kHz, le grondement passe de 0,010 à 0,123 RMS entre 25 % et 90 % de la rotation. Sur une pleine échelle de 1, le pas culmine à 0,126, le cri à 0,679 et leur superposition avec l’ambiance et le battement à 0,698. Le bus de sortie borne le mixage. La coupure en plein cri, le retour à l’accueil et le HARD immobile donnent un signal nul. [Mesures audio et navigateur](docs/proofs/E4/recette.json)
4. **Stand.** Chrome a transmis A + L + X et D + Flèche droite + X. Les deux pions ont avancé avec les trois touches enfoncées. Le choix de l’opérateur par Ctrl + Maj + K a survécu au rechargement. Un changement d’onglet émettant un événement de perte de focus natif et un rechargement en duel ont ramené à l’accueil avec le même classement enregistré, dernière partie comprise. [Commandes opérateur](README.md#booth-controls)
5. **Endurance.** La session de deux heures est en cours. Après cinq cycles, le premier relevé donne 2,73 Mio de tas JavaScript et 143,97 dessins WebGL/s en jeu. [Rapport brut](docs/proofs/E4/endurance.json) · [Scénario de recette](scripts/endurance.mjs)

### Simulation de difficulté

Chaque ligne représente 1 000 parties de solo avec le moteur livré. Le chronomètre part du premier appui et s’arrête à l’écran de résultat, pauses et peur comprises. Le niveau indiqué est celui atteint.

| Réaction | Stratégie | Durée médiane | Niveau médian | Plus de 180 s |
|---:|---|---:|---:|---:|
| 180 ms | Prudente | 117,03 s | 9 | 3 / 1 000 |
| 180 ms | Audacieuse | 47,80 s | 5 | 0 / 1 000 |
| 250 ms | Prudente | 96,79 s | 7 | 0 / 1 000 |
| 250 ms | Audacieuse | 20,80 s | 2 | 0 / 1 000 |
| 350 ms | Prudente | 88,33 s | 7 | 0 / 1 000 |
| 350 ms | Audacieuse | 4,25 s | 1 | 0 / 1 000 |

Le bot prudent relâche quand l’enveloppe vasculaire atteint 0,42 ou que la rotation atteint 25 % de son amplitude. L’audacieux attend 70 % de la rotation. Les deux recommencent à avancer quand l’œil se referme. La réaction varie uniformément de ±25 % autour de la valeur du profil. Dans 8 % des décisions, un délai supplémentaire de 150 à 650 ms s’ajoute à la réaction. Ce sont des hypothèses de comportement. Le moteur avance par pas de 25 ms. Le joueur et l’œil ont chacun leur suite pseudo-aléatoire. Les graines sont identiques d’une variante à l’autre. Toutes les parties se terminent avant le plafond de simulation de 900 s. Reproduction depuis la racine avec `node scripts/simulation.mjs`. [Résultats des trois scénarios](docs/proofs/E4/simulation.json)

### Propositions soumises à arbitrage

Pour représenter le joueur moyen, les deux stratégies à 250 ms ont été pondérées à parts égales. Avec les valeurs livrées, la médiane des 2 000 parties est de **57,69 s**, au **niveau 5**. La cible de durée commence à 60 s. Chaque variante ci-dessous a été appliquée uniquement au moteur chargé en mémoire par le simulateur.

1. **Essayer 14 m/s en solo au lieu de 16 m/s** (−12,5 %). La médiane à 250 ms passe à **65,00 s**, niveau **5**, avec **0 / 2 000** au-delà de trois minutes. C’est le premier essai proposé. Le profil prudent à 180 ms atteint cependant 129,97 s de médiane et l’audacieux à 350 ms reste à 4,25 s.
2. **Si la priorité est d’aider les joueurs qui relâchent tard**, essayer une tolérance de `max(90, 420 − 45 × niveau)` ms au lieu de `max(90, 220 − 15 × niveau)`, à vitesse actuelle. Cela donne 375 ms au premier niveau au lieu de 205 ms. À 250 ms, l’audacieux passe de 20,80 s au niveau 2 à 46,70 s au niveau 5. Les deux styles réunis atteignent 66,17 s et le niveau 6, au-dessus de la cible de niveau. Les essais sont indépendants.

### Sortie de `npm test`

```text
> the-eye@0.1.0 test
> vitest run


 RUN  v5.1.2 .


 Test Files  7 passed (7)
      Tests  45 passed (45)
   Start at  00:00:31
   Duration  216ms (import 45%, transform 20%, worker 17%, tests 17%)
```

### Non vérifié

La matrice du clavier physique du stand, le volume sur ses enceintes dans un hall occupé et la lisibilité du signal auprès de joueurs humains restent à vérifier sur place. L’endurance porte sur Chrome et le GPU indiqués dans le rapport. Le tas JavaScript et les compteurs DOM ne mesurent pas toute la mémoire native ou vidéo.

## Décisions de Laïd pour le jalon E5 (après E4) — 7 décembre 2026

À ne pas mélanger avec E4 en cours. Ces décisions seront détaillées par le superviseur à l'ouverture d'E5.

1. **Couloir en perspective (option A)**. Référence de composition : `prototypes/corridor-prototype.html` (maquette de mise en scène ; le globe du jeu reste celui d'E3.1).
   - Long couloir sombre vu en profondeur, avec l'œil au fond. Plus le joueur de tête avance, plus l'œil grossit.
   - Ligne d'arrivée lumineuse au sol, sous l'œil. Quand un joueur la franchit, l'œil recule, blessé, puis revient plus vif au niveau suivant.
   - Duel : deux couloirs côte à côte qui convergent vers le même œil.
   - Personnage : silhouette encapuchonnée avec une lanterne (cyan pour P1, orange pour P2), courbée quand elle avance, immobile quand elle s'arrête, **pétrifiée** (grise et craquelée) quand elle est prise, juste avant la peur. **Personnage calculé** (décision de Laïd du 7 décembre) : silhouette générée par le code, cohérente avec le globe (même éclairage, lanterne qui éclaire le sol, animation de marche procédurale), aucune image externe.
2. **Écran d'attente moins répétitif** (remarque de Laïd : « le mouvement de l'œil est toujours le même »). Varier les séquences : regards lents vers la file, coups d'œil brusques, faux retournements, pauses immobiles, rotations dans des sens différents, durées tirées au hasard, jamais deux fois la même séquence de suite.

## Ouverture du superviseur — jalon E4 : mode HARD, sons, solidité de stand, difficulté — 7 décembre 2026

### 1. Mode HARD (décision de Laïd, 7 décembre)

- Solo uniquement. Lancement par la touche **H** à l'accueil (ESPACE reste le mode normal ; A + L le duel). L'écran d'attente l'annonce : « Hold H: HARD mode · ×1.5 points ».
- **Aucun texte d'aide pendant la partie** : ni MOVE, ni FREEZE, ni consignes. L'œil, sa rotation et l'indice des vaisseaux restent les seuls signaux. Les éléments de score (niveau, mètres) restent affichés.
- **Score ×1,5** (points de niveau et bonus Nerve), arrondi à l'entier.
- **Même classement du jour**, avec un badge **HARD** dans le jeu et sur `board.html`.
- Le moteur reçoit le mode en paramètre ; tests du multiplicateur, du badge et du stockage.

### 2. Défaut de l'iris à 90°

Voir l'audit d'E3.1 : l'iris doit s'amincir en ellipse puis disparaître derrière l'horizon du globe, sans bord droit. Nouvelle planche de continuité dans `docs/proofs/E4/`.

### 3. Sons définitifs (originaux, synthétisés, aucune musique ni son sous droits)

- Une **ambiance** sourde et inquiétante quand l'œil est retourné. Un **grondement** qui monte pendant la rotation vers le joueur. Un **battement** synchronisé avec l'indice des vaisseaux. Un **son de pas** discret pendant le déplacement. Un **cri** final de la peur plus travaillé.
- Pensés pour un **hall bruyant** : graves présents, volumes normalisés, aucun écrêtage. Le jeu reste parfaitement jouable sans le son, l'indice visuel suffit.
- La touche M coupe toujours tout.

### 4. Solidité de stand

- **Endurance** : 2 heures de parties automatisées enchaînées (solo, HARD, duel, inactivité), avec mesure de la mémoire et de la cadence au début et à la fin. Aucune fuite, aucun ralentissement.
- **Clavier à deux** : documenter dans le README les combinaisons testées (A + L tenues ensemble avec une troisième touche), et prévoir une variante de touches configurable par l'opérateur si un clavier ignore les touches simultanées.
- Rechargement de page ou perte de focus en pleine partie : retour propre à l'accueil, sans classement corrompu.

### 5. Réglage de la difficulté par simulation

- Simuler des joueurs types (temps de réaction de 180, 250 et 350 ms, prudents ou audacieux) sur 1 000 parties par profil.
- Cibles proposées : partie solo médiane **entre 60 et 120 secondes** ; niveau médian atteint entre 3 et 5 pour un joueur moyen ; moins de 5 % des parties au-delà de 3 minutes.
- **Ne modifie pas les réglages toi-même** : rends le tableau des résultats et propose des ajustements chiffrés dans `SUIVI.md`. Le superviseur arbitre.

### Preuves

`npm test` ; captures du mode HARD (accueil, partie sans texte, résultat avec badge, `board.html`) ; nouvelle planche de continuité ; rapport d'endurance ; tableau de simulation. Sépare « vérifié (comment) » et « non vérifié ». Commit, puis arrêt.

## Audit du superviseur — E3.1 accepté — 7 décembre 2026

**E3.1 est accepté** (commit `801fcb4`). Planche de continuité vérifiée : une seule matière, une teinte qui rosit progressivement vers l'arrière, des vaisseaux continus qui convergent sans pincement marqué. L'indice se lit de dos. Les sens de rotation varient (gauche, droite, haut, bas). Le globe occupe 56 % de la hauteur. 41 tests, 144 images/s.

**Un défaut à corriger en E4** : à 90° (vue normale comme peur), l'iris apparaît comme une **tranche coupée net**, avec un bord vertical rectiligne au ras de la silhouette. Il doit se réduire en ellipse de plus en plus fine, puis disparaître derrière l'horizon du globe sans arête droite. C'est exactement le type de rupture que Laïd a demandé d'éviter.

**Prochaine étape** : recette de Laïd sur cette version (solo et duel, lisibilité de l'indice, peur), puis jalon E4 (sons définitifs, solidité de stand, réglage de la difficulté, défaut de l'iris à 90°).

## Livraison Codex — E3.1 — 7 décembre 2026

Les vaisseaux du dos annoncent le retournement par des battements de plus en plus rapprochés. Le globe frissonne, puis pivote suivant l’un des quatre axes obliques. La [planche de continuité](docs/proofs/E3.1/continuite.png) réunit les 14 vues demandées, de 0° à 180° par pas de 30°, en rendu normal et en peur.

### Vérifié

1. **Indice.** L’assombrissement et le léger épaississement suivent les ramifications. Le frisson est plafonné à 1,8°. Les tests vérifient l’accélération des battements, la borne angulaire et la pupille de face. Le moteur conserve l’avance, l’atténuation par niveau et les 30 % de feintes annoncées à partir du niveau 5. L’indice a également été déclenché dans Chrome avec WebGL désactivé.
2. **Rotations.** Le moteur choisit un côté parmi les trois autres après chaque pivot, vrai ou feint. Les tests couvrent les quatre directions, la reprise après une prise en duel et le passage au niveau suivant. Les quatre captures successives viennent d’une même partie jouée au clavier sur le build, avec une horloge et des tirages contrôlés pour reproduire la séquence gauche, droite, haut, bas. Cet ordre est propre à la preuve.
3. **Taille.** À 1 920 × 1 080, le diamètre visible, mesuré au seuil de 50 % d’opacité au centre du globe, atteint 609,2 px en solo et 608,9 px en duel, soit **56,4 % de la hauteur**. Les deux couloirs, le signal et les indications restent visibles. Le contrôle de disposition passe aussi en duel à 1 366 × 768 et à 1 280 × 720. Pendant la peur, le diamètre atteint 1 488 px pour une fenêtre de 1 080 px de haut.
4. **Continuité.** Pour chaque ligne de la planche, le test a conservé le matériau du build et imposé les sept angles à éclairage fixe. La ligne « Peur » utilise la pupille dilatée et les vaisseaux de la prise. Les deux positions extrêmes utilisent désormais une orientation commune aux quatre axes. Aucune couture visible sur la planche. Sur 130 321 pixels comparés sur GPU, les quatre raccords présentent au plus 28 pixels différents de face et 10 de dos. Les témoins redessinés sans changement d’angle en présentent respectivement 32 et 13.
5. **Build et cadence.** TypeScript et Vite ont compilé le projet. En 1 920 × 1 080, sur le circuit intégré AMD Radeon Graphics, Chrome a soumis **144 images/s en jeu**, 142,99 à l’accueil et 139,20 à 144,02 pendant la peur. Comptage des appels WebGL sur horloge réelle dans un onglet actif de Chrome 159 sans fenêtre visible, durant 10 s à l’accueil, 10 s en jeu et trois séquences de 1,25 s pendant la peur. [Mesures brutes](docs/proofs/E3.1/mesure.json)

### Sortie complète de `npm test`

```text
> the-eye@0.1.0 test
> vitest run


 RUN  v5.1.2 .


 Test Files  6 passed (6)
      Tests  41 passed (41)
   Start at  23:33:36
   Duration  234ms (import 39%, transform 32%, worker 15%, tests 15%)
```

### Captures du build

| Vérification | Preuve |
|---|---|
| Continuité avant / arrière | [Sept angles en vue normale et en peur](docs/proofs/E3.1/continuite.png) |
| Indice pendant les 650 ms du niveau 1 | [Début](docs/proofs/E3.1/indice-debut.png) · [Milieu](docs/proofs/E3.1/indice-milieu.png) · [Fin](docs/proofs/E3.1/indice-fin.png) |
| Sens des rotations | [Quatre retournements consécutifs](docs/proofs/E3.1/quatre-pivots.png) |
| Taille en jeu | [Solo](docs/proofs/E3.1/01-taille-solo.png) · [Duel](docs/proofs/E3.1/02-taille-duel.png) |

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
4. **Planche de continuité** : 7 captures de 0° à 180°, en vue normale et en peur, assemblées en une image dans `docs/proofs/E3.1/`. Corrige toute couture ou tout changement brusque constaté.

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

Sur ces séquences, la cadence de soumission dépasse la cible de 60 images/s. Le nombre de dessins WebGL a correspondu au nombre d’intervalles mesurés. [Mesures brutes](docs/proofs/E3/mesure.json)

### Sortie complète de `npm test`

```text
> the-eye@0.1.0 test
> vitest run


 RUN  v5.1.2 .


 Test Files  5 passed (5)
      Tests  37 passed (37)
   Start at  23:21:44
   Duration  244ms (transform 41%, import 34%, tests 13%, worker 13%)
```

### Captures du build

| Écran | Preuve |
|---|---|
| Attente | [Globe à l’accueil](docs/proofs/E3/01-attente.png) |
| Approche du retournement | [Arrière veiné](docs/proofs/E3/02-retourne.png) · [Dilatation visible au dos](docs/proofs/E3/03-indice.png) |
| Regard et feinte | [Globe de face](docs/proofs/E3/04-face.png) · [Demi-rotation au niveau 3](docs/proofs/E3/05-feinte.png) |
| Prise | [Peur et dilatation](docs/proofs/E3/06-peur.png) |
| Repli forcé | [Solo en SVG](docs/proofs/E3/07-repli-svg.png) |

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


 RUN  v5.1.2 .


 Test Files  3 passed (3)
      Tests  26 passed (26)
   Start at  22:59:14
   Duration  206ms (transform 53%, import 30%, tests 8%, worker 8%)
```

### Captures du build

| Écran | Preuve |
|---|---|
| Attente | [Œil endormi et commandes](docs/proofs/E2/01-attente-commandes.png) · [Œil entrouvert et top 3](docs/proofs/E2/02-attente-top3.png) |
| Fin de partie | [Niveau 2, Nerve et score](docs/proofs/E2/03-resultat-nerve.png) |
| Second écran | [Top 10 et colonne Nerve](docs/proofs/E2/04-board-nerve.png) |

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


 RUN  v5.1.2 .


 Test Files  2 passed (2)
      Tests  19 passed (19)
   Start at  22:29:27
   Duration  168ms (import 39%, transform 30%, tests 17%, worker 14%)
```

### Captures du build

Parcours exécuté dans Chrome 159.0.8154.34 à 1 366 × 768. Aucune erreur JavaScript ni requête vers un hôte externe observée.

| Écran | Preuve |
|---|---|
| Accueil et parties | [Titre](docs/proofs/E1/01-titre.png) · [Solo](docs/proofs/E1/02-solo.png) · [Duel](docs/proofs/E1/03-duel.png) |
| Prise | [IT SAW YOU](docs/proofs/E1/04-peur.png) |
| Résultats | [Solo avec tag](docs/proofs/E1/05-resultats.png) · [Duel terminé](docs/proofs/E1/07-resultat-duel.png) |
| Second écran | [Classement du jour et dernière partie](docs/proofs/E1/06-board.png) |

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

- Dossier créé par Laïd : `.`. Consignes dans `AGENTS.md`, cadre dans `BRIEF.md`.
- Deux prototypes de sensation, faits par Claude, sont dans `prototypes/` : CLUTCH et THE EYE.
- Prochaine étape : Laïd essaie les deux (seul et à deux) et choisit. Ensuite, Claude rédige le brief du premier jalon pour Codex.
- Laïd doit installer WebStorm (essai gratuit offert aux participants via la page Devpost) et s'inscrire au hackathon.
