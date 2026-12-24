---
title: "Modélisation uplift"
description: "La modélisation uplift prédit l'effet causal d'un traitement sur un utilisateur plutôt que son résultat : c'est ce qui la sépare d'une prévision ordinaire."
aka: ["uplift", "uplift modelling"]
category: experiment
tags: ["ab-testing", "statistics"]
related: ["/glossary/cuped/", "/glossary/mde/", "/glossary/churn/", "/projects/causal/"]
keywords: ["uplift", "causal effect", "QINI"]
updated: 2026-10-01
---

## Définition

La modélisation uplift estime l'effet causal d'un traitement au niveau d'un utilisateur : de combien sa métrique change à cause d'une campagne. Un modèle ordinaire prédit un résultat ; un modèle uplift prédit l'écart entre le résultat avec et sans traitement. Cela permet de cibler ceux qui réagissent, pas ceux qui auraient converti de toute façon.

## Comment calculer

Les modèles s'entraînent sur des données expérimentales où le traitement est connu : T-learner, S-learner, X-learner, forêt causale. La qualité du classement se mesure avec le QINI et l'AUUC — l'aire sous la courbe d'uplift cumulé sur les scores triés. Un bon modèle fait monter la métrique à couverture égale.

## Pièges

Sans bras de contrôle, l'effet causal ne se sépare pas de la corrélation. Segmenter sur le résultat prédit n'est pas segmenter sur l'effet : « susceptible de convertir » n'est pas « influençable ». Sur petits échantillons, le QINI et l'AUUC ne distinguent même pas un oracle du bruit : on ne fait confiance à la métrique qu'avec assez d'observations par bras.
