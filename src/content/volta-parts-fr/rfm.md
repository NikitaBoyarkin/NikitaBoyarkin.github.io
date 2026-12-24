---
title: "Volta — Analyse RFM"
description: "Un scoring R/F/M de 1 à 5 découpe la base en segments de cycle de vie, de Champions à Lost ; récence et montant divergent — « fréquent mais petit » et « rare mais gros »."
star:
  situation: "Besoin d’une couche de valeur client simple et interprétable, complémentaire de la segmentation par clusters"
  task: "Assumer l’interprétabilité de la couche et sa cohérence avec la segmentation déjà en place"
  action: "Scoring R/F/M par quintiles puis paliers de cycle de vie, plus une heatmap des moyennes R/F/M par segment"
  result: "Champions — 23,9 % de la base avec les trois axes hauts (91/93/93) ; At Risk 11,5 % et Lost 23,2 % forment une large réserve de réactivation"
part: rfm
order: 6
layer: extended
impact:
  - "7 segments de cycle de vie (Champions → Lost)"
  - "Champions — 23,9 % de la base avec R/F/M hauts"
  - "Chaque profil appelle une campagne différente"
tools:
  - "Python"
  - "pandas / NumPy"
  - "SciPy / Statsmodels"
  - "scikit-learn"
  - "Matplotlib / Seaborn"
  - "uv + ruff"
charts:
  - "rfm-heatmap"
github: https://github.com/NikitaBoyarkin/case-rfm
---

# Volta — Analyse RFM

## Situation

Il faut une couche de valeur client simple et interprétable, complémentaire de la segmentation par clusters.

## Tâche

J’ai assumé l’interprétabilité de la couche et sa cohérence avec la segmentation déjà en place.

## Actions

J’ai construit la couche de valeur pour qu’elle reste simple et explicable : chaque axe passe sur une échelle lisible, puis les axes s’assemblent en paliers de cycle de vie.

- **Scoring.** Chaque axe (récence, fréquence, montant) reçoit un score par quintile, pour que les échelles soient comparables et ne dépendent pas des ordres de grandeur absolus.
- **Paliers.** Les trois scores sont assemblés en segments de cycle de vie, de Champions à Lost — un profil qui se lit sans explication supplémentaire.
- **Divergence des axes.** Vérification des endroits où récence et montant divergent, pour séparer « fréquent mais petit » de « rare mais gros ».
- **Visualisation.** Heatmap des moyennes R/F/M par segment — le profil de chaque palier en une image.
- **Réserve de réactivation.** Taille des paliers déjà perdus lue séparément, comme estimation du potentiel de réactivation.
- **Outillage.** Python et pandas/NumPy pour le scoring, Matplotlib/Seaborn pour la heatmap.

## Résultat

- Le scoring R/F/M découpe la base en segments de cycle de vie, de **Champions** à **Lost**.
- **Champions (23,9 %)** ont les trois axes hauts (R 91, F 93, M 93) ; **New** a une R élevée (100) mais F/M bas (environ 30 à 35).
- **At Risk (11,5 %)** et **Lost (23,2 %)** forment une large réserve de réactivation.

## Recommandations

- Champions et Loyal — montée en gamme et défense ; At Risk et Lost — réactivation.
- Ne pas appliquer une seule offre à tous les profils RFM.
- Rattacher les paliers RFM à l’économie de la réactivation (projet 22).

## Documentation

- [GitHub → case-rfm](https://github.com/NikitaBoyarkin/case-rfm)
