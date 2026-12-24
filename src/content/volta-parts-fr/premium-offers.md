---
title: "Volta — Offres Premium par segment"
description: "A/B : une offre par segment relève les segments en creux (+3,3 pp pour les 45+, +4,2 pp pour les familles, +3,8 pp pour les voyageurs) — significatif après Holm, mais l’ancre bouge à peine."
star:
  situation: "La montée en gamme générique ne se transpose pas — le projet précédent recommandait des offres par segment, restées non testées"
  task: "Assumer le test en face à face de l’offre par segment contre l’offre générique sous contrôle"
  action: "A/B randomisé, contrôles de taille d’échantillon et de SRM, test z par segment avec correction de Holm, interaction segment × bras (DiD)"
  result: "45+ 1,6 %→5,0 %, familles 4,4 %→8,6 %, voyageurs 8,8 %→12,6 % ; ancre +0,86 pp — l’écart n’est pas comblé"
part: premium-offers
order: 20
layer: rat-v2
impact:
  - "+3,33 pp pour les 45+, +4,16 pp pour les familles, +3,79 pp pour les voyageurs"
  - "Tous les gains des segments en creux sont significatifs après Holm"
  - "Ancre +0,86 pp — l’écart n’est pas comblé"
tools:
  - "Python"
  - "pandas / NumPy"
  - "SciPy / Statsmodels"
  - "scikit-learn"
  - "Matplotlib / Seaborn"
  - "uv + ruff"
charts:
  - "premium-offers-conversion"
  - "premium-offers-lift"
github: https://github.com/NikitaBoyarkin/case-premium-offers
---

# Volta — Offres Premium par segment

## Situation

Le projet 15 a montré que la montée en gamme générique ne se transpose pas et recommandait des offres par segment — mais sans les tester. Ce projet teste le générique (contrôle) contre l’offre par segment (traitement).

## Tâche

J’ai assumé de tester la recommandation non vérifiée : une comparaison directe de l’offre par segment contre l’offre générique sous contrôle.

## Actions

J’ai transformé la recommandation du projet précédent en test contrôlé : l’offre générique comme contrôle, l’offre par segment comme traitement, avec randomisation par utilisateur.

- **Design et randomisation.** Métrique principale fixée et utilisateurs répartis entre les bras pour que les groupes soient comparables.
- **Contrôles préalables.** Confirmation que l’échantillon était assez large et qu’il n’y avait pas de SRM — sinon le gain pourrait être imputé à un déséquilibre de répartition.
- **Tests par segment.** Conversion comparée par segment avec des IC à 95 % et correction de Holm.
- **Interaction.** Interaction segment × bras estimée (DiD), pour séparer l’effet de l’offre d’un décalage temporel général.
- **Écart résiduel.** Vérification séparée que le traitement comble l’écart avec l’ancre ou ne fait que le déplacer.
- **Découpes.** Liste des segments et leurs tailles figées à l’avance, pour que la découpe gagnante ne soit pas choisie après avoir vu le résultat.
- **Outillage.** Python et pandas/NumPy, SciPy/Statsmodels pour les tests z et la correction, Matplotlib/Seaborn pour les graphiques de gain.

## Résultat

- Le traitement relève les segments en creux : **45+ 1,6 %→5,0 %**, **familles 4,4 %→8,6 %**, **voyageurs 8,8 %→12,6 %** — tous significatifs après Holm.
- L’ancre bouge à peine (**+0,86 pp**) : elle est déjà servie par l’offre générique.
- Écart résiduel : le traitement des 45+ (5,0 %) reste environ **3,8×** sous l’offre générique de l’ancre (18,6 %).

## Recommandations

- Livrer les offres par segment — un ROI positif et significatif.
- Prévoir un écart persistant ; ne pas attendre la parité avec l’ancre.
- Pour les 45+, combiner avec la voie de confiance, pas l’offre seule.

## Documentation

- [GitHub → case-premium-offers](https://github.com/NikitaBoyarkin/case-premium-offers)
