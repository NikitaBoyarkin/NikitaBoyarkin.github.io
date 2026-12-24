---
title: "Volta — Économie unitaire du voyage"
description: "Le segment voyage perd 0,45 € par 100 € de transaction FX ; l’équilibre exige de ramener le coût FX de 1,00 % à 0,55 %, sinon la perte croît avec le volume."
star:
  situation: "Le segment voyage promet un « taux juste » — reste à tester s’il survit économiquement"
  task: "Déterminer si la promesse de taux juste du segment voyage survit économiquement et rendre un avis, sans la prendre pour acquise"
  action: "Revenu, coût et marge par transaction et par segment, seuil d’équilibre FX contre le spread, sensibilité paramètre par paramètre, projection au SOM"
  result: "Marge nette de −0,45 € par 100 € de FX ; l’équilibre exige de ramener le coût FX de 1,00 % à 0,55 %"
part: unit-economics
order: 14
layer: market-jobs
impact:
  - "Marge −0,45 € par 100 € de FX"
  - "Équilibre : coût FX de 1,00 % → 0,55 %"
  - "La perte croît linéairement avec le volume"
tools:
  - "Python"
  - "pandas / NumPy"
  - "SciPy / Statsmodels"
  - "scikit-learn"
  - "Matplotlib / Seaborn"
  - "uv + ruff"
charts:
  - "traveler-fx-break-even"
  - "traveler-fx-sensitivity"
github: https://github.com/NikitaBoyarkin/case-unit-economics
---

# Volta — Économie unitaire du voyage

## Situation

Le segment voyage promet un « taux juste » — nous testons s’il survit économiquement.

## Tâche

J’ai assumé de donner au segment voyage un calcul, pas une opinion : où l’économie perd de l’argent et ce qui doit changer pour atteindre l’équilibre. La question ne pouvait pas se clore sur un vague « c’est rentable ».

## Actions

J’ai construit l’économie par source de revenu et de coût sur une transaction, et non sur une moyenne, pour voir exactement où le segment perd de l’argent. J’ai ensuite testé la condition sous laquelle il atteint l’équilibre.

**Préparation des données.** J’ai collecté par transaction le revenu du spread et des frais ainsi que le coût du taux interbancaire, du traitement et du support, puis réuni le tout en une marge sur coûts variables. J’ai rattaché le volume du segment séparément pour que le résultat puisse se projeter à différents niveaux.

**Modèle d’équilibre.** J’ai construit le point d’équilibre sur le paramètre clé — le coût d’une transaction FX : j’ai résolu le niveau auquel la marge s’annule. La question passe alors de « rentable ou non » à une condition concrète.

**Sensibilité.** J’ai fait varier un paramètre à la fois sur le spread, le taux interbancaire et la part de transactions récurrentes. Cela montre quel levier déplace le plus le résultat et lequel compte à peine.

**Passage à l’échelle.** J’ai projeté la marge sur le volume du marché cible et regardé comment la perte se comporte quand le volume monte : linéairement ou avec saturation. Cela décide si le volume seul peut corriger l’économie.

**Validation.** J’ai réconcilié les totaux de revenu et de coût avec les extraits source et recalculé la marge par une seconde voie. J’ai gardé les hypothèses de scénario explicites pour que la décision ne repose pas sur des estimations cachées.

## Résultat

- La marge nette est de **−0,45 €** par transaction FX de 100 € — une perte sur chaque transaction.
- L’équilibre exige un coût FX de **1,00 % → 0,55 %**.
- Monter le spread de **0,40 % → 0,85 %** est possible mais casse la promesse de taux juste.

## Recommandations

- Ne pas passer à l’échelle sur le voyage avant d’avoir corrigé l’économie unitaire.
- Négocier les taux interbancaires, couvrir le risque, introduire une offre voyage payante.
- Tester sur 10 % du segment, pas sur tout le volume.

## Documentation

- [GitHub → case-unit-economics](https://github.com/NikitaBoyarkin/case-unit-economics)
