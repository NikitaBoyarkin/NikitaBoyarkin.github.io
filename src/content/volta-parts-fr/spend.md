---
title: "Volta — Analyse des dépenses"
description: "Répartition des dépenses par catégorie et par canal : factures (25,8 %) et voyage (20,2 %) font près de la moitié du volume, les courses restent la catégorie la plus fréquente."
star:
  situation: "Où et en quoi les clients dépensent — la base de la stratégie de cashback et d’offres"
  task: "Assumer la structure de la décomposition des dépenses et son adéquation aux décisions produit"
  action: "Agrégation des dépenses par catégorie, canal et marchand ; taux de refus par catégorie et tendance mensuelle"
  result: "Factures (25,8 %) et voyage (20,2 %) — près de la moitié du volume ; courses les plus fréquentes (18 238 transactions, panier de 45,8 €)"
part: spend
order: 10
layer: extended
impact:
  - "Factures 25,8 % et voyage 20,2 % — près de la moitié du volume"
  - "Courses — 18 238 transactions"
  - "Taux de refus et tendance mensuelle"
tools:
  - "Python"
  - "pandas / NumPy"
  - "SciPy / Statsmodels"
  - "scikit-learn"
  - "Matplotlib / Seaborn"
  - "uv + ruff"
charts:
  - "spend-by-category"
github: https://github.com/NikitaBoyarkin/case-spend
---

# Volta — Analyse des dépenses

## Situation

Où et en quoi les clients dépensent — la base de la stratégie de cashback et d’offres.

## Tâche

J’ai assumé la structure de la décomposition des dépenses et son adéquation aux décisions produit.

## Actions

J’ai découpé les dépenses sur plusieurs axes à la fois, pour qu’au-delà du total on voie le type de dépense, le canal et le marchand précis.

- **Agrégation.** Transactions agrégées par catégorie, par canal et par marchand — le même volume lu sous trois angles.
- **Fréquence et volume.** Catégories comparées par nombre de transactions et par montant, pour ne pas confondre la catégorie la plus fréquente avec la plus grosse.
- **Panier moyen.** Panier moyen calculé par catégorie, pour séparer les petites dépenses fréquentes des grosses dépenses rares.
- **Refus.** Taux de refus par catégorie ajouté comme signal distinct sur la qualité du paiement, et pas seulement sur la demande.
- **Tendance.** Tendance mensuelle construite pour distinguer un déplacement durable d’un pic ponctuel.
- **Outillage.** Python et pandas/NumPy pour les agrégations, Matplotlib/Seaborn pour la décomposition et la tendance.

## Résultat

- **Factures (25,8 %)** et **voyage (20,2 %)** sont les premières catégories ; ensemble, près de la moitié du volume.
- **Courses** est la catégorie la plus fréquente (18 238 transactions, panier moyen de 45,8 €).
- Le voyage est à faible marge (voir projet 14).

## Recommandations

- Construire cashback et offres autour des premières catégories (factures, courses).
- Surveiller la marge du voyage à mesure que le volume monte.
- Suivre le taux de refus comme signal d’UX de paiement.

## Documentation

- [GitHub → case-spend](https://github.com/NikitaBoyarkin/case-spend)
