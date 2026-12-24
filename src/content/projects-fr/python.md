---
title: Terrain de jeu analytique en Python
description: "Au moins 80 % de couverture pytest sur une boîte à outils Python modulaire : chargement, nettoyage, EDA et visualisation en un pipeline réutilisable, prêt à copier."
star:
  situation: "En analytique produit, la plupart des tâches commencent pareil : charger un export, le nettoyer, vérifier les distributions, graphiquer — à chaque fois depuis zéro"
  task: "Transformer cette routine en modules partagés que des collègues peuvent étendre sans casser ce qui existe"
  action: "Modules load, clean, EDA, viz et pipeline rattachés aux exigences d’un PRD ; les tests de tests/ vérifient ces exigences ; outillage uv + ruff"
  result: "Couverture pytest d’au moins 80 % ; les modules restent petits et à usage unique, les exigences vivent dans le PRD, et l’outil s’étend sans casse"
track: analytics
hero: images/python.svg
ogImage: /images/og/python.png
impact:
  - Modules load, clean, EDA, viz et pipeline avec une couverture pytest d’au moins 80 %
  - Un pipeline de bout en bout lançable par `python -m python_analytics`
  - Exigences tracées dans un PRD (REQ-002 à REQ-006), tests rattachés aux exigences
  - Outillage uv + ruff, données synthétiques pour les exécutions de démonstration
tools:
  - Python
  - pandas / NumPy
  - Matplotlib
  - pytest
  - uv
github: https://github.com/NikitaBoyarkin/python
updated: 2026-11-21
date: 2026-09-03
demo: demos/python/index.html
diagram: "diagrams/python.html"
diagramLabel: "Schéma de flux de données"
related:
  - /posts/eda-python-template/
  - /posts/reproducible-data-pipelines/
  - /projects/ml/
  - /projects/rag/
  - /projects/bot/
---

## Situation

En analytique produit, la plupart des tâches commencent de la même façon : charger un export, le nettoyer, regarder les distributions et les corrélations, produire des graphiques. Ce projet transforme cette routine en modules réutilisables, pour que chaque nouvelle analyse parte non pas de zéro mais d’une base testée, transmissible à un collègue et extensible sans crainte de casser l’existant.

## Tâche

Faire cesser l’analyse de routine de repartir de zéro : couvrir chargement, nettoyage, contrôles de distribution et graphiques par un socle testé que d’autres peuvent étendre.

## Actions

Disposition du paquet (`src/python_analytics/`) :

- **`load.py`** (REQ-002) — chargement CSV en DataFrame avec contrôles de base.
- **`clean.py`** (REQ-003) — valeurs manquantes, doublons, conversion de types.
- **`eda.py`** (REQ-004) — statistiques descriptives, taux de manquants, corrélations.
- **`viz.py`** (REQ-005) — histogrammes, cartes de corrélation.
- **`pipeline.py`** (REQ-006) — pipeline de bout en bout lançable par `python -m python_analytics`.
- **`segment.py`** — segments de valeur, cohortes d’âge et Pareto au lieu du RFM : les données sont transversales, sans historique de transactions.
- **`report.py`** — assemblage d’un rapport Markdown depuis les résultats d’EDA et de visualisation.

Chaque module couvre une seule exigence du PRD (`docs/prd.md`), et les 34 tests de `tests/` vérifient exactement ces exigences — couverture d’au moins 80 %.

## Résultat

La différence avec des scripts d’analyse jetables tient à la structure et à la testabilité : les modules restent petits et à usage unique, les exigences sont documentées dans un PRD, et les tests maintiennent la couverture au-dessus de 80 %. On peut étendre l’outil sans redouter de casser le comportement existant.

## Ce que j’ai compris

L’unité réutilisable en analyse n’est pas un script mais un module avec un contrat. Dès qu’un module répond à une seule exigence et qu’un test tient cette exigence, l’analyse suivante part de quelque chose qu’on peut confier à un collègue au lieu de retaper charger-nettoyer-graphiquer.

La seconde leçon porte sur ce que la couverture signifie vraiment. Un pourcentage de couverture vaut peu en soi ; ce qui vaut beaucoup, c’est le lien entre un test et une exigence, pour qu’un test rouge nomme la promesse rompue plutôt que la ligne devenue rouge. C’est cette traçabilité qui rend la boîte à outils modifiable sans risque.

## Limites

Le pipeline vise des CSV tabulaires et un jeu d’EDA de base : ce n’est pas un cadre pour des pipelines quelconques. La couverture d’au moins 80 % concerne les modules du paquet, pas les analyses construites par-dessus.

## Documentation

Version française courte : l’étude complète (mesures, code, limites) est dans la [version anglaise](https://nikitaboyarkin.github.io/en/projects/python/).

- [GitHub → python](https://github.com/NikitaBoyarkin/python)
