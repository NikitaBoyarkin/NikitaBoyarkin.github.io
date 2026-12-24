---
title: "Effet minimal détectable (MDE)"
description: "Le MDE est le plus petit effet qu'un test peut détecter de façon fiable compte tenu de son échantillon, de son seuil de significativité et de sa puissance."
aka: ["MDE", "minimum detectable effect"]
category: statistics
tags: ["statistics", "ab-testing"]
related: ["/glossary/statistical-power/", "/glossary/p-value/", "/glossary/srm/", "/glossary/cuped/", "/projects/ab/"]
keywords: ["MDE", "sensitivity", "effect"]
updated: 2026-10-01
---

## Définition

Le MDE est la plus petite taille d'effet qu'un test détectera à une puissance donnée, au seuil de significativité $\alpha$ et avec l'échantillon disponible. C'est une propriété de la sensibilité du plan, pas une prévision : le MDE dit quels effets le test peut distinguer du bruit, et lesquels non.

## Comment calculer

En résolvant la formule de puissance pour l'effet dans un test à deux bras : $\Delta = (z_{1-\alpha/2} + z_{1-\beta}) \sqrt{2\sigma^2 / n}$. La valeur est inversement proportionnelle à la racine de l'échantillon : pour attraper la moitié de l'effet, il faut quatre fois plus d'observations. On estime $\sigma^2$ sur des données historiques de la même métrique.

## Pièges

Le MDE dépend de la variance, donc CUPED le fait baisser directement. Ne jamais confondre le MDE avec l'effet attendu : un petit MDE signifie une sensibilité haute, pas qu'un effet existe. Calculer le MDE sur un échantillon déjà regardé est invalide. Les métriques de ratio exigent une erreur standard correcte, sinon le MDE sort trop optimiste.
