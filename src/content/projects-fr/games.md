---
title: Mini-jeux navigateur — arcade analytique
description: "10 mini-jeux jouables en SVG autonome : 7 analytiques (A/B jusqu’à p < 0,05, entonnoir, cohortes, rétention) et 3 arcade. Un fichier par jeu, aucune dépendance."
star:
  situation: "Les concepts analytiques restent abstraits : un recruteur ou un étudiant ne les ressent pas à la lecture"
  task: "Rendre le sens d’une métrique évident par l’action elle-même, et non par une explication"
  action: "Jeux SVG autonomes : test A/B, chute d’entonnoir, cohortes à attraper, jour de rétention, SQL et appariement de métriques"
  result: "10 jeux, 7 analytiques et 3 arcade, un fichier sans serveur ; des tests de fumée Playwright attrapent les échecs de chargement"
track: experiments
hero: images/games.svg
ogImage: /images/og/games.png
impact:
  - "10 jeux : 7 analytiques et 3 arcade, chacun en SVG autonome"
  - "Concepts analytiques → mécaniques de jeu : p < 0,05, jour de rétention, goulot d’entonnoir"
  - "Aucune dépendance : HTML, CSS et JS dans un seul fichier, sans compilation ni serveur"
  - "Téléphone (glissement, appui) et bureau (clavier, souris), 3 thèmes"
  - "Suivi PostHog (game_selected) et appel à l’action vers le contact"
tools:
  - SVG
  - JavaScript
  - Astro
  - Playwright
github: https://github.com/NikitaBoyarkin/browser-mini-games
date: 2026-09-04
updated: 2026-11-06
demo: games/
diagram: "diagrams/browser-mini-games.html"
diagramLabel: "Schéma d’architecture"
related:
  - /projects/ab/
  - /projects/cohort/
  - /projects/sql/
  - /posts/cohort-triangles-retention/
  - /projects/site/
  - /projects/scrolly/
---

## Situation

Les concepts analytiques — p-values, rétention, entonnoirs — restent abstraits : un recruteur ou un étudiant ne les « ressent » pas à la lecture, et un tableau de bord passif ne donne aucune expérience interactive. Les mini-jeux transforment le concept en mécanique : on joue, et l’on comprend pourquoi p < 0,05 compte, ce qu’est un jour de rétention et où se situe le goulot d’un entonnoir.

## Tâche

Faire apprendre les idées statistiques en jouant plutôt qu’en lisant : transformer p-value, jour de rétention et entonnoir en mécaniques que le joueur doit traverser.

## Actions

| Jeu | Type | Mécanique |
|------|------|-----------|
| Snake | arcade | manger, grandir, ne pas se crasher |
| Pong | arcade | battre l’ordinateur, premier à 11 |
| 2048 | arcade | fusionner les tuiles jusqu’à 2048 |
| A/B Test | analytique | accumuler des données jusqu’à p < 0,05 |
| Funnel Drop | analytique | rattraper les utilisateurs qui tombent, convertir |
| Cohort Catch | analytique | attraper les revenants, éviter les partants |
| SQL Query | analytique | choisir le jeton qui complète la requête |
| Metric Match | analytique | apparier les métriques en un minimum de coups |
| Retention Day | analytique | choisir le bon jour de rétention |
| Funnel Bottleneck | analytique | trouver la plus grosse chute d’entonnoir |

- **Architecture.** Chaque jeu est un SVG autonome : HTML, CSS et JS dans un seul fichier, donc aucune dépendance et aucune étape de compilation. Le hub est en Astro statique, déployé sur GitHub Pages ; les thèmes sombre, clair et cyberpunk passent par `data-theme` et `localStorage`.
- **Mesure.** Événement PostHog `game_selected` au choix d’un jeu, appel à l’action en jeu vers le contact (lien profond Telegram) avec l’événement `contact_click`.
- **Synchronisation.** `sync_games.py` copie `dist/` vers `public/games/`, avec contrôle de dérive par `--check`.
- **Tests.** Des tests de fumée Playwright en pytest chargent chaque jeu depuis `public/` et vérifient qu’il fonctionne.

## Résultat

Les 10 jeux fonctionnent sur téléphone (glissement, appui) et sur bureau (clavier, souris) et s’ouvrent depuis un fichier unique, sans serveur. Les jeux analytiques servent d’outil d’apprentissage : concept → mécanique → intuition. La synchronisation du portfolio est automatique et les tests Playwright attrapent les échecs de chargement.

## Limites

Les jeux simplifient la statistique en intuition et ne remplacent pas une vraie analyse : la mécanique montre l’idée d’une p-value ou d’une rétention, pas un calcul valide. L’absence de dépendance implique un fichier par jeu : le code n’est pas partagé, toute modification se fait à la main dans chaque fichier.

## Documentation

Version française courte : l’étude complète (mesures, code, limites) est dans la [version anglaise](https://nikitaboyarkin.github.io/en/projects/games/).

- [GitHub → browser-mini-games](https://github.com/NikitaBoyarkin/browser-mini-games)
- [Démo en ligne → /games/](https://nikitaboyarkin.github.io/games/)
