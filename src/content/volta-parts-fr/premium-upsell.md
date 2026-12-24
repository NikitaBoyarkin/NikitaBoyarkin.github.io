---
title: "Volta — Montée en gamme Premium"
description: "La conversion Free→Premium se concentre sur l’ancre (17,3 %) et les Premium Status (41,2 %) ; les Digital Newcomers 45+ convertissent à 1,8 % — la proposition de valeur ne se transfère pas."
star:
  situation: "Deuxième projet Market & Jobs : la montée en gamme constatée sur l’ancre se transpose-t-elle aux nouveaux segments"
  task: "Assumer l’évaluation du transfert de la montée en gamme et une frontière honnête pour savoir où le constat tient"
  action: "Conversion Free→Premium par segment JTBD et par cohorte, chi-deux et test z, moteurs de montée en gamme, effet du canal d’offre"
  result: "Premium Status 41,2 %, ancre 17,3 % contre Digital Newcomers 45+ 1,8 % (z=34, p<0,001)"
part: premium-upsell
order: 15
layer: market-jobs
impact:
  - "Premium Status 41,2 %, ancre 17,3 %"
  - "Digital Newcomers 45+ 1,8 % (z=34, p<0,001)"
  - "L’écart persiste à l’intérieur des cohortes"
tools:
  - "Python"
  - "pandas / NumPy"
  - "SciPy / Statsmodels"
  - "scikit-learn"
  - "Matplotlib / Seaborn"
  - "uv + ruff"
charts:
  - "premium-upsell-by-segment"
github: https://github.com/NikitaBoyarkin/case-premium-upsell
---

# Volta — Montée en gamme Premium

## Situation

La montée en gamme constatée sur l’ancre se transfère-t-elle aux nouveaux segments ? C’est le deuxième projet du volet Market & Jobs.

## Tâche

J’ai assumé l’évaluation du transfert de la montée en gamme et une frontière honnête pour savoir où le constat tient.

## Actions

J’ai testé la montée en gamme sur les segments JTBD plutôt que sur la moyenne de la base, pour voir où la mécanique fonctionne et où elle casse.

- **Découpe de conversion.** Conversion Free→Premium calculée par segment JTBD et à l’intérieur des cohortes, pour séparer un effet de segment d’un effet de calendrier.
- **Test de différence.** Comparaison de l’ancre avec les segments en creux par un chi-deux et un test z, et non par les niveaux bruts de conversion.
- **Moteurs.** Importance des motifs de montée en gamme estimée par régression logistique, pour voir ce que chaque segment paie réellement.
- **Canal d’offre.** Vérification de l’effet du canal qui affiche l’offre sur la conversion.
- **Frontières.** Affirmation explicite que la transférabilité est bornée et ne se généralise pas à tous les segments.
- **Outillage.** Python et pandas/NumPy pour les découpes, SciPy/Statsmodels pour les tests, scikit-learn pour la régression logistique, Matplotlib/Seaborn pour les graphiques.

## Résultat

- La conversion se concentre : **Premium Status 41,2 %**, ancre **17,3 %** contre **Digital Newcomers 45+ 1,8 %** (z=34, p<0,001).
- L’écart persiste dans chaque cohorte (Power 26 % contre Dormant 2 %).
- Les convertis montent en gamme pour des raisons différentes — une seule offre ne convient pas à tous.

## Recommandations

- Introduire des offres par segment : cashback pour les familles, support pour les 45+, fonctions FX pour les voyageurs.
- Ne pas attendre la parité avec l’ancre — prévoir un écart résiduel.
- Tester les offres par segment en A/B (projet 20).

## Documentation

- [GitHub → case-premium-upsell](https://github.com/NikitaBoyarkin/case-premium-upsell)
