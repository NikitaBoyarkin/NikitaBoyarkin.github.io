---
title: "Volta — JTBD × cohortes"
description: "Les segments de travail et les cohortes comportementales ne sont pas indépendants (chi² p<0,001) : Dormant se concentre chez les Digital Newcomers 45+ (39,4 %) contre 15,1 % chez les Family Budgeters."
star:
  situation: "Premier projet du volet Market & Jobs : les segments de travail (JTBD) correspondent-ils aux cohortes comportementales issues de la segmentation"
  task: "Vérifier si les segments de travail rejoignent les cohortes comportementales produites par la segmentation"
  action: "Table croisée segment JTBD × cohorte ; chi-deux d’indépendance et test z de deux proportions pour Dormant ; contraste de friction UX"
  result: "Segment JTBD × cohorte ne sont PAS indépendants (p<0,001) ; Dormant à 39,4 % chez les Digital Newcomers 45+ contre 15,1 % chez les Family Budgeters"
part: jtbd
order: 13
layer: market-jobs
impact:
  - "chi² p<0,001 : segments de travail ≠ cohortes"
  - "Dormant 39,4 % chez les 45+ contre 15,1 % chez les familles"
  - "La dormance vient de la friction UX, pas d’une absence de travail"
tools:
  - "Python"
  - "pandas / NumPy"
  - "SciPy / Statsmodels"
  - "scikit-learn"
  - "Matplotlib / Seaborn"
  - "uv + ruff"
charts:
  - "jtbd-cohort-heatmap"
github: https://github.com/NikitaBoyarkin/case-jtbd
---

# Volta — JTBD × cohortes

## Situation

Les segments de travail (JTBD) correspondent-ils aux cohortes comportementales issues de la segmentation ? C’est le premier projet du volet Market & Jobs.

## Tâche

J’ai assumé de tester l’hypothèse que deux découpes indépendantes de la base client — par travail et par comportement — décrivent les mêmes personnes, et de vérifier si une décision de rétention peut s’appuyer sur les deux à la fois.

## Actions

J’ai posé la vérification comme une comparaison statistique de deux découpes, et non comme une comparaison visuelle. J’ai d’abord joint les deux découpes sur une clé unique, puis testé l’indépendance et analysé les écarts les plus importants.

**Préparation des données.** J’ai joint les segments de travail JTBD aux cohortes comportementales de la segmentation sur une clé utilisateur unique, écarté les utilisateurs sans étiquette dans l’une ou l’autre découpe et construit une table croisée segment par cohorte.

**Test de dépendance.** J’ai testé l’indépendance par un test du chi-deux, qui demande si le remplissage observé de la table diffère de ce que prédirait l’indépendance. J’ai aussi lu les résidus standardisés pour voir quelles cellules portent la dépendance.

**Test ciblé.** Pour la cellule la plus forte — là où la cohorte Dormant rencontre les nouveaux arrivants numériques du segment senior — j’ai lancé un test z de deux proportions pour voir si la part de Dormant dépasse significativement le taux de base ou n’est que du bruit.

**Contraste de friction.** J’ai analysé cette même intersection par la friction UX : nombre de tickets de support et durée du KYC pour Dormant contre les autres cohortes. Cela sépare « pas de travail adapté » de « la friction fait obstacle ».

## Résultat

- Chi-deux : segment JTBD × cohorte ne sont **PAS indépendants (p<0,001)**.
- **Dormant 39,4 %** chez les Digital Newcomers 45+ contre **15,1 %** chez les Family Budgeters (test z significatif).
- Les Dormant 45+ montrent plus de friction UX → la dormance vient de l’UX, pas d’une absence de travail.

## Recommandations

- Le levier de rétention est l’activation assistée et la simplification de l’UX, pas l’acceptation du churn.
- Ne pas dérouler un seul playbook sur tous les segments de travail.
- Tester l’hypothèse de réactivation assistée (projet 22).

## Documentation

- [GitHub → case-jtbd](https://github.com/NikitaBoyarkin/case-jtbd)
