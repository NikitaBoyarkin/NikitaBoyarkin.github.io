---
title: "Volta — Réactivation des 45+ dormants"
description: "Réactivation à trois bras : humain +5,34 pp, approche légère +2,77 pp contre contrôle. L’approche légère est rentable à 30-90 jours (ROI 2,54 et 1,26), l’humain à 0,40 — à arrêter en masse."
star:
  situation: "Projet de clôture du cycle de validation : un volet antérieur liait la dormance des seniors à une barrière UX sans jamais tester la réactivation"
  task: "Assumer le test de réactivation et un verdict honnête sur son économie, y compris un arrêt possible du canal"
  action: "Réactivation à trois bras, quatre tranches de dormance, tests z par bras et par tranche avec correction de Holm, ROI et frontière de ciblage"
  result: "humain +5,34 pp, approche légère +2,77 pp ; l’approche légère est rentable à 30-60 jours (ROI 2,54) et 60-90 jours (1,26), l’humain à 0,40 au global"
part: dormant-winback
order: 22
layer: rat-v2
impact:
  - "humain +5,34 pp, approche légère +2,77 pp"
  - "ROI de l’approche légère 2,54 (30-60 j) et 1,26 (60-90 j)"
  - "ROI de l’humain à 0,40 — ne se rembourse pas"
tools:
  - "Python"
  - "pandas / NumPy"
  - "SciPy / Statsmodels"
  - "scikit-learn"
  - "Matplotlib / Seaborn"
  - "uv + ruff"
charts:
  - "dormant-reactivation"
  - "dormant-roi"
github: https://github.com/NikitaBoyarkin/case-dormant-winback
---

# Volta — Réactivation des 45+ dormants

## Situation

Dernier projet RAT v2 : le projet 13 soutenait que la dormance des 45+ est une barrière UX. Nous testons si une réactivation assistée récupère ces utilisateurs dormants et si elle se rembourse.

## Tâche

J’ai assumé le test de réactivation et un verdict honnête sur son économie, y compris un arrêt possible du canal.

## Actions

J’ai construit la réactivation comme une expérience randomisée à trois bras, pour que le mécanisme et l’économie soient mesurés sur des groupes comparables plutôt que sur des découpes historiques.

- **Trois bras.** Utilisateurs répartis entre automatique, approche légère, humain, plus un contrôle — pour que l’effet et son prix soient visibles ensemble.
- **Tranches de dormance.** Utilisateurs dormants répartis selon la durée d’absence, pour que le ciblage repose sur la récence plutôt que sur un segment moyen.
- **Tests.** Gain vérifié pour chaque bras et chaque tranche avec correction de Holm — sinon les comparaisons multiples produisent de faux succès.
- **Économie.** ROI pour 10 000 contactés, frontière de ciblage, LTV d’équilibre — pour séparer un effet significatif d’un effet payable.
- **Randomisation.** Équilibre des groupes vérifié avant le départ, pour qu’un écart de réponse ne s’explique pas par une composition différente de dormants.
- **Outillage.** Python et pandas/NumPy pour les calculs, SciPy/Statsmodels pour les tests, Matplotlib/Seaborn pour les graphiques de réactivation et de ROI.

## Résultat

- Mécanisme confirmé : **humain +5,34 pp** et **approche légère +2,77 pp** contre le contrôle (les deux significatifs) ; maximum à 30-60 jours (humain **+11,37 pp**).
- L’économie affine le verdict : l’approche légère est rentable à **30-60 jours (ROI 2,54)** et **60-90 jours (1,26)** ; l’humain perd de l’argent partout (**0,40 au global**).
- À 180 jours et plus, l’effet disparaît presque.

## Recommandations

- Lancer la réactivation légère sur les dormants de **30 à 90 jours** (livraison étroite).
- Les appels humains sont une escalade pour les profils à forte valeur ou fort solde, pas un canal de masse (arrêt).
- Ne pas toucher aux 180 jours et plus — l’économie est négative.

## Documentation

- [GitHub → case-dormant-winback](https://github.com/NikitaBoyarkin/case-dormant-winback)
