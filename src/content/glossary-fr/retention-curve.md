---
title: "Courbe de rétention"
description: "Une courbe de rétention trace la part d'utilisateurs revenus par période après leur départ. Sa forme est la signature du produit et de sa stabilité."
aka: ["retention curve"]
category: product
tags: ["retention", "cohort-analysis"]
related: ["/glossary/retention/", "/glossary/cohort/", "/glossary/churn/", "/glossary/dau-mau/", "/projects/cohort/"]
keywords: ["retention curve", "plateau", "retention"]
updated: 2026-10-01
---

## Définition

Une courbe de rétention est la part d'utilisateurs encore actifs en fonction du temps depuis le départ. Elle montre une trajectoire plutôt qu'un chiffre : à quelle vitesse le gros de l'audience décroche et si la courbe s'aplatit sur un plateau. La forme distingue un produit où l'habitude se forme d'un produit ponctuel.

## Comment calculer

Pour une cohorte, on calcule $R_t$ sur chaque période $t$ et on les joint en une ligne, souvent en échelle log pour rendre visibles les écarts de queue. Pour comparer des cohortes, on normalise les courbes par âge et on les superpose. Le plateau peut s'estimer en ajustant une fonction décroissante et en extrapolant son asymptote.

## Pièges

Des courbes de longueurs différentes ou sans normalisation ne se comparent pas. Un plateau signifie qu'une partie de l'audience est restée, pas que la rétention est haute. Le segment initial est le plus bruité. Une extrapolation sans modèle induit en erreur : les courbes réelles ne décroissent pas toujours de façon monotone.
