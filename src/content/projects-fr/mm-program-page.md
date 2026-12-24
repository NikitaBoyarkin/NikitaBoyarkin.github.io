---
title: Programme Matemarketing 2026 — réplique statique
description: "Réplique d’une page de programme de conférence : une grille temps × salle sur 91 interventions, filtres par piste, fenêtre modale et export .ics — puis vérification des textes par mesure, pas à l’œil."
star:
  situation: "Une page de programme de conférence est une SPA Vue : la donnée vit dans une API et la mise en page dans un paquet, donc « fais pareil » veut souvent dire « fais à peu près pareil »"
  task: "Démonter une interface tierce jusqu’à des grandeurs mesurables et la reconstruire sans étape de compilation ni serveur"
  action: "Programme tiré de l’API publique, grille mesurée sur le DOM rendu, reconstruction en HTML, CSS et JS simples, puis quatre passes indépendantes : revue de code, audit de sécurité, tests navigateur, audit visuel"
  result: "La grille égale l’original au pixel : colonne temps de 99 px, colonne salle de 420 px, fiche de 391 px, ligne de 550 px, haut de grille à y = 414 ; les tests attrapent les dérives de données et de mise en page"
track: engineering
hero: images/mm-program-page.svg
ogImage: /images/og/mm-program-page.png
impact:
  - "Grille répliquée à l’identique par mesure : colonne temps de 99 à 100 px, salle 420 px, fiche 391 px, ligne 550 px"
  - "Données tirées de l’API publique plutôt que du HTML aspiré : 3 jours, 91 interventions, 11 pistes, 9 salles"
  - 2 370 assertions de données et 7 tests navigateur, les deux suites contrôlées par mutation
  - "Dégradation plutôt que vide : une bannière morte transforme la fiche en carte texte, pas en trou noir"
tools:
  - HTML
  - CSS
  - JavaScript
  - Python
github: https://github.com/NikitaBoyarkin/mm-program-page
demo: https://nikitaboyarkin.github.io/mm-program-page/
related:
  - /projects/site/
date: 2026-11-03
updated: 2026-11-17
---

## Situation

Une page de programme de conférence est une SPA typique : le HTML livre un `<div id="app">` vide, le programme arrive par une API et le navigateur le dessine. On ne copie pas une telle page en enregistrant le balisage rendu — le fichier sauvegardé ne contient ni les interventions ni la grille. La réponse habituelle à cette tâche est « j’ai fait à peu près pareil », et rien ne permet de vérifier cette affirmation.

## Tâche

Démonter l’interface en grandeurs mesurables — largeurs de colonnes, marges internes, hauteur de ligne, tailles de caractères — et la reconstruire sans étape de compilation, sans serveur et sans npm. Surtout, remplacer « à peu près pareil » par du vérifiable : des mesures, des tests et une liste explicite des écarts.

## Actions

- **Reconnaissance.** La page est une application Vue et le programme vient de `GET /api/event-program/event/6/` : 335 Ko de JSON, 3 jours, 91 interventions, 11 pistes, 9 salles. Les jetons de design (bordures `#E5E7EB`, surface de grille `#F9FAFB`, couleur de marque `#5C34F6`) sortent de la configuration visuelle et du CSS livré, pas d’un choix de couleurs à l’œil.
- **Données.** `tools/fetch_program.py` télécharge la charge utile, retire le HTML des descriptions, prend le premier paragraphe quand `short_description` est vide et écrit `window.MM_PROGRAM`, avec les modes `--fetch`, `--check` (dérive entre instantané et API) et `--dry-run`.
- **Mise en page.** Un squelette `index.html`, un CSS curé (extrait du CSS livré, attributs `data-v-*` retirés, internes Vuetify écartés) et un `app.js` sans dépendance : grille temps × salle, fiches multi-créneaux, onglets par jour, 11 pastilles de piste, favoris en `localStorage`, fenêtre modale avec piège de focus et export `.ics` par jour.
- **Vérification.** Quatre passes indépendantes : revue de code (15 constats, 2 majeurs), audit de sécurité (aucun bloquant), tests navigateur en Chrome sans interface et audit visuel par mesure de pixels. Les constats ont ajouté la validation d’URL des images, des replis pour les bannières et avatars cassés, le repli de lignes `.ics`, le câblage ARIA des onglets et une CSP.

## Résultat

La grille est répliquée par mesure, pas au feeling :

| Mesure (1440 px) | Original | Réplique |
| --- | --- | --- |
| Colonne temps | 99 px | 99–100 px |
| Colonne salle | 420 px | 420 px |
| Fiche et rayon | 391 px, 16 | 391 px, 16 |
| Bannière | 4:3, 291 px | 4:3, 291 px |
| Hauteur de ligne | 550 px | 550 px |
| Haut de grille | y = 414 | y = 414 |
| Titre (boîte d’encre) | 638×22 | 650×22 |
| Hauteur du document | 6 605 px | 6 589 px |

`tests/test_data.py` compte 9 tests et 2 370 assertions d’invariants de données ; `tests/test_page.py` compte 7 tests sur le rendu réel (effectifs par jour, intégrité des `grid-area`, captures à 1440 et 390 px, dégradation propre sans données). Les deux suites sont contrôlées par mutation : un compteur cassé, une grille décalée et un titre vide font échouer le test correspondant.

## Limites

Pas de serveur : ni authentification, ni espace personnel, ni favoris côté serveur, ni chat, ni lecteur. Les images et la police commerciale du titre ne sont pas redistribuées — elles se chargent depuis le CDN d’origine ; à cause du CORS, Loos Wide ne se charge pas et le titre est composé en Unbounded, ajusté à la boîte d’encre (650×22 contre 638×22). Le compteur d’en-tête affiche le nombre d’interventions du jour, pas un faux « en ligne ». Les données sont un instantané : `python3 tools/fetch_program.py --check` signale quand le programme d’origine change.

## Documentation

Version française courte : l’étude complète (mesures, code, limites) est dans la [version anglaise](https://nikitaboyarkin.github.io/en/projects/mm-program-page/).

- [Code et tests](https://github.com/NikitaBoyarkin/mm-program-page)
- [CONTRACT.md](https://github.com/NikitaBoyarkin/mm-program-page/blob/main/CONTRACT.md) — schéma de données, contrat DOM et liste des comportements
- [docs/DECISIONS.md](https://github.com/NikitaBoyarkin/mm-program-page/blob/main/docs/DECISIONS.md) — chaque écart avec l’original, avec sa raison
- [Réplique en ligne](https://nikitaboyarkin.github.io/mm-program-page/)
