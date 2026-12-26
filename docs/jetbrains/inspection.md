# E9.4 — Inspection WebStorm du 26 décembre 2026

Session Codex ouverte dans WebStorm. Aucun export présent au départ. J’ai lancé `inspect.bat` de WebStorm 2026.3.2 (WS-263.9005.87), profil Project Default, sur une copie isolée de `fedc383` avec les modules installés, les fichiers de configuration et les ressources publiques. La liste des fichiers analysés recoupe les 89 fichiers suivis du périmètre, soit 39 dans `src`, 19 dans `tests` et 31 dans `scripts`. Le XML local reste hors Git.

Le décompte porte sur chaque élément `problem` du périmètre. Le récapitulatif des doublons ne crée aucune occurrence supplémentaire. Hors périmètre, WebStorm relève aussi l’attribut `autocorrect` du champ de saisie et quatre phrases longues dans la licence de la police. Ils restent intacts.

| Inspection | Corrigé | Faux positif | Sans intérêt | Motif |
| --- | ---: | ---: | ---: | --- |
| CssUnusedSymbol | 1 | 18 | 0 | Suppression de `.lane-tag`. Le classement crée les badges et le texte du tableau vide. La crypte ajoute ses trois calques. Le jeu active `.touch` et affiche `#rematch` en duel. |
| CssUnknownTarget | 0 | 2 | 0 | Vite sert le dossier et le fichier de police depuis `public/fonts`. |
| CssUnresolvedCustomProperty | 0 | 1 | 0 | La vue de jeu écrit `--wound` avec `style.setProperty`. |
| JSUnusedGlobalSymbols | 2 | 4 | 0 | Suppression de `moveTo` et `quadraticCurveTo` du double de Path2D. Le stockage utilise `getItem` et `removeItem`, le contact appelle `closest` et le son appelle `createStereoPanner`. |
| JSVoidFunctionReturnValueUsed | 1 | 0 | 0 | La sonde de tournage appelait `start` puis renvoyait sa valeur vide. Seuls l’appel et le comptage des boucles restent. |
| UnnecessaryLocalVariableJS | 2 | 0 | 0 | Affectations directes dans la recette de l’habit et le test du long regard. |
| CommaExpressionJS | 2 | 0 | 0 | Branches explicites pour le blocage des requêtes et l’horloge du test d’inactivité. Ordre des opérations et retours conservés. |
| JSCheckFunctionSignatures | 0 | 44 | 0 | Surcharges et types déduits dans les scripts de recette, détaillés ci-dessous. |
| JSUnresolvedReference | 0 | 219 | 5 | API disponibles à l’exécution et clés dynamiques. Cinq accès privés volontaires dans la mesure du vent. |
| JSIncompatibleTypesComparison | 0 | 2 | 0 | Dans la page filmée, les deux lectures de `textContent` renvoient du texte. |
| JSSuspiciousNameCombination | 0 | 1 | 0 | Le premier composant de `seams` contient la hauteur de l’épaule. Le shader le soustrait à `p.y`. |
| DuplicatedCode | 0 | 0 | 23 | Vingt fragments de recettes autonomes injectées dans le navigateur et trois initialisations de shaders. Aucun bloc mort. |
| ExceptionCaughtLocallyJS | 0 | 0 | 1 | Le refus d’un fichier hors du répertoire servi ou d’un type inconnu emprunte le même chemin 404 que les erreurs de lecture. |
| **Total** | **8** | **291** | **29** | **328 signalements** |

### Détail des scripts

Pour les 44 signatures, 14 appels encodent un Buffer en base64, 2 convertissent un nombre en hexadécimal et 18 attendent un Locator Playwright avec ou sans options. Les autres portent sur 4 éléments canvas passés à `drawImage`, 2 tableaux de composantes RVB numériques, 3 listes d’imports hétérogènes acceptées par `Promise.all` et 1 transfert des arguments au constructeur AudioContext.

Sur les 224 références, Node fournit `process` (122), `Buffer` (24) et `address()` sur le serveur HTTP (27). Playwright fournit les méthodes de page, de contexte et de localisation (36). La recette expose `recordContextLoss` (1) et Chrome renseigne `familyName` (1). Les boucles construisent les clés `hardLater` (2), `webgl`, `depart`, `milieu` et `apres` (4). Les deux appels à `drawImage` de la planche des épaules déplient quatre coordonnées. Les cinq lectures privées de `check-wind.mjs` isolent les voix, le vent et le mix dans le banc de mesure. Aucun élargissement de l’API audio.

<details>
<summary>Repères des 328 occurrences dans la version inspectée</summary>

Les numéros de ligne se rapportent à `fedc383`. Une ligne répétée correspond à plusieurs signalements.

| Inspection | Fichier relatif | Lignes |
| --- | --- | --- |
| CommaExpressionJS | `scripts/check-stand-idle.mjs` | 16, 22 |
| CssUnknownTarget | `src/render/style.css` | 97, 97 |
| CssUnresolvedCustomProperty | `src/render/style.css` | 49 |
| CssUnusedSymbol | `src/render/style.css` | 1, 2, 12, 35, 43, 43, 45, 46, 48, 130, 139, 160, 161, 181, 182, 183, 235, 274, 278 |
| DuplicatedCode | `scripts/check-crypt.mjs` | 20 |
| DuplicatedCode | `scripts/check-drape.mjs` | 16, 111 |
| DuplicatedCode | `scripts/check-hard-lamp.mjs` | 19 |
| DuplicatedCode | `scripts/check-lantern.mjs` | 16, 140 |
| DuplicatedCode | `scripts/check-long-stare.mjs` | 20 |
| DuplicatedCode | `scripts/check-mist-finish.mjs` | 14 |
| DuplicatedCode | `scripts/check-mist.mjs` | 23 |
| DuplicatedCode | `scripts/check-outfit.mjs` | 16, 217 |
| DuplicatedCode | `scripts/check-results.mjs` | 17 |
| DuplicatedCode | `scripts/check-scare.mjs` | 17 |
| DuplicatedCode | `scripts/check-shoulders.mjs` | 16, 190 |
| DuplicatedCode | `scripts/check-sleeve.mjs` | 19, 77 |
| DuplicatedCode | `scripts/check-touch.mjs` | 15 |
| DuplicatedCode | `scripts/check-wake-front.mjs` | 16 |
| DuplicatedCode | `scripts/check-wool.mjs` | 18 |
| DuplicatedCode | `src/render/cloak.ts` | 37 |
| DuplicatedCode | `src/render/globe.ts` | 11 |
| DuplicatedCode | `src/render/ground-mist.ts` | 15 |
| ExceptionCaughtLocallyJS | `scripts/stand.mjs` | 17 |
| JSCheckFunctionSignatures | `scripts/capture.mjs` | 282 |
| JSCheckFunctionSignatures | `scripts/check-audio-errors.mjs` | 21, 67, 71, 76, 78 |
| JSCheckFunctionSignatures | `scripts/check-cape.mjs` | 49 |
| JSCheckFunctionSignatures | `scripts/check-crypt.mjs` | 114 |
| JSCheckFunctionSignatures | `scripts/check-drape.mjs` | 78 |
| JSCheckFunctionSignatures | `scripts/check-footsteps.mjs` | 10 |
| JSCheckFunctionSignatures | `scripts/check-hard-lamp.mjs` | 74, 150, 185, 197 |
| JSCheckFunctionSignatures | `scripts/check-lantern.mjs` | 96, 124 |
| JSCheckFunctionSignatures | `scripts/check-long-stare.mjs` | 40 |
| JSCheckFunctionSignatures | `scripts/check-mist-finish.mjs` | 86, 96, 98 |
| JSCheckFunctionSignatures | `scripts/check-outfit.mjs` | 228, 228 |
| JSCheckFunctionSignatures | `scripts/check-pages.mjs` | 24, 26, 30 |
| JSCheckFunctionSignatures | `scripts/check-results.mjs` | 53, 124, 124 |
| JSCheckFunctionSignatures | `scripts/check-scare.mjs` | 86 |
| JSCheckFunctionSignatures | `scripts/check-shoulders.mjs` | 164 |
| JSCheckFunctionSignatures | `scripts/check-title.mjs` | 54 |
| JSCheckFunctionSignatures | `scripts/check-wake-front.mjs` | 141 |
| JSCheckFunctionSignatures | `scripts/check-wind.mjs` | 12 |
| JSCheckFunctionSignatures | `scripts/check-wool.mjs` | 100, 100, 130 |
| JSCheckFunctionSignatures | `scripts/endurance.mjs` | 85, 99, 140, 141, 148, 162, 167 |
| JSCheckFunctionSignatures | `scripts/sample-wind.mjs` | 12 |
| JSIncompatibleTypesComparison | `scripts/capture.mjs` | 46, 47 |
| JSSuspiciousNameCombination | `src/render/cloak.ts` | 62 |
| JSUnresolvedReference | `scripts/capture.mjs` | 14, 16, 16, 19, 20, 21, 317, 324, 328, 347, 348, 355, 387, 388 |
| JSUnresolvedReference | `scripts/check-audio-errors.mjs` | 7, 8, 9, 103, 104 |
| JSUnresolvedReference | `scripts/check-balance.mjs` | 7, 8, 9, 10, 39, 70, 77, 81 |
| JSUnresolvedReference | `scripts/check-cape.mjs` | 7, 8, 9, 10, 72, 121, 124, 125, 136 |
| JSUnresolvedReference | `scripts/check-crypt.mjs` | 6, 7, 7, 8, 9, 13, 38, 70, 72, 75, 156 |
| JSUnresolvedReference | `scripts/check-drape.mjs` | 7, 8, 56, 83, 87, 125, 129, 135, 147 |
| JSUnresolvedReference | `scripts/check-footsteps.mjs` | 7, 107, 112 |
| JSUnresolvedReference | `scripts/check-hard-cues.mjs` | 8, 49, 56, 62, 63 |
| JSUnresolvedReference | `scripts/check-hard-lamp.mjs` | 9, 10, 95, 178, 179 |
| JSUnresolvedReference | `scripts/check-lantern.mjs` | 7, 8, 9, 74, 91, 100, 104, 156, 163, 168 |
| JSUnresolvedReference | `scripts/check-long-stare.mjs` | 9, 14, 38, 58, 85, 88 |
| JSUnresolvedReference | `scripts/check-mist-finish.mjs` | 8, 9, 119, 121 |
| JSUnresolvedReference | `scripts/check-mist.mjs` | 10, 17, 34, 124 |
| JSUnresolvedReference | `scripts/check-outfit.mjs` | 7, 8, 10, 11, 12, 26, 29, 31, 166, 167, 195, 213, 258, 260 |
| JSUnresolvedReference | `scripts/check-pages.mjs` | 5, 11, 13 |
| JSUnresolvedReference | `scripts/check-results.mjs` | 9, 10, 11, 131, 156, 158, 163, 164, 198, 216, 232, 237, 239, 249, 250 |
| JSUnresolvedReference | `scripts/check-scare.mjs` | 6, 7, 12, 23 |
| JSUnresolvedReference | `scripts/check-shoulders.mjs` | 7, 8, 9, 10, 139, 168, 172, 209, 212, 219, 225 |
| JSUnresolvedReference | `scripts/check-sleeve.mjs` | 7, 8, 9, 10, 11, 94, 104, 106, 152, 159, 163, 195 |
| JSUnresolvedReference | `scripts/check-stand-idle.mjs` | 6, 7, 12, 15, 62, 72 |
| JSUnresolvedReference | `scripts/check-title.mjs` | 7, 11, 58, 96, 109, 110, 148 |
| JSUnresolvedReference | `scripts/check-touch.mjs` | 6, 7, 8, 44, 51, 298, 299 |
| JSUnresolvedReference | `scripts/check-wake-front.mjs` | 7, 9, 10, 107, 111, 164 |
| JSUnresolvedReference | `scripts/check-wind.mjs` | 8, 9, 116, 117, 140, 196, 220, 299, 301, 304 |
| JSUnresolvedReference | `scripts/check-wool.mjs` | 6, 7, 8, 9, 117, 119, 164, 171, 181, 181, 187 |
| JSUnresolvedReference | `scripts/crypt-fps.mjs` | 5, 9, 13, 14, 59 |
| JSUnresolvedReference | `scripts/endurance.mjs` | 9, 10, 12, 16, 20, 72, 107, 119, 126, 204 |
| JSUnresolvedReference | `scripts/sample-wind.mjs` | 7, 8, 78, 91, 99, 103, 111 |
| JSUnresolvedReference | `scripts/simulation.mjs` | 77, 82 |
| JSUnresolvedReference | `scripts/stand.mjs` | 10 |
| JSUnusedGlobalSymbols | `tests/board.test.ts` | 8, 10 |
| JSUnusedGlobalSymbols | `tests/contact.test.ts` | 15 |
| JSUnusedGlobalSymbols | `tests/footsteps.test.ts` | 28, 28 |
| JSUnusedGlobalSymbols | `tests/sound.test.ts` | 26 |
| JSVoidFunctionReturnValueUsed | `scripts/capture.mjs` | 55 |
| UnnecessaryLocalVariableJS | `scripts/check-outfit.mjs` | 173 |
| UnnecessaryLocalVariableJS | `tests/long-stare.test.ts` | 31 |

</details>

### Comparaison du jeu

Les dix [captures avant](../proofs/E9.4/avant/) et [après](../proofs/E9.4/apres/) sont identiques octet pour octet dans Chrome 159 sur GeForce RTX 5070 Ti, avec WebGL sous D3D11 et Canvas 2D logiciel. Le [relevé](../proofs/E9.4/captures.json) donne les empreintes, les instants et les options du navigateur. Les deux builds utilisent la même horloge de tournage de `fedc383`, la graine 1643 et des pas de 1/60 s. Une partie solo avec la touche maintenue dès le départ produit la peur et le score.

Sur les quatre autres essais de dix paires, 7 à 19 pixels au total différaient d’une unité sur 255 selon la configuration. Les comparaisons portent sur les captures brutes, sans masque ni seuil de tolérance. L’identité binaire n’est établie que sur la configuration indiquée ci-dessus.

### Contrôle après intégration du classement

WebStorm a réanalysé les 90 fichiers, dont la nouvelle feuille `src/booth/board.css`. Les huit signalements corrigés ont disparu. Le second export contient 348 entrées, dont 20 répétitions à type, fichier, ligne, décalage, élément et description identiques dans `check-audio-errors.mjs`, `check-balance.mjs` et `cloak.ts`. Sur les 328 distinctes, 320 étaient déjà classées ci-dessus.

Les huit nouvelles alertes `CssUnusedSymbol` sont des faux positifs. Dans `board.css`, `.empty` (lignes 38 et 57) et `.hard-badge` (47) apparaissent selon les résultats. Dans `style.css`, les cinq références à `.board-page` (155 à 158 et 218) ciblent le conteneur principal de `board.html`. Les captures [à vide](../proofs/E9.4/board-vide.png) et [avec dix résultats](../proofs/E9.4/board-top10.png) montrent ces deux états.

Sur le build final, les dix captures du jeu refaites sur la même GeForce sont encore identiques aux originaux de `fedc383`.
