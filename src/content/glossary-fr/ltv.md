---
title: "LTV"
description: "Le LTV est la valeur totale d'un utilisateur sur toute sa durée de vie. C'est le repère central de l'économie d'acquisition et de rétention."
aka: ["LTV", "lifetime value"]
category: business
tags: ["customer-analytics"]
related: ["/glossary/arpu/", "/glossary/churn/", "/glossary/retention/", "/glossary/segmentation/", "/projects/rfm/", "/posts/unit-economics-ltv/"]
keywords: ["LTV", "value", "margin"]
updated: 2026-10-01
---

## Définition

Le LTV (lifetime value) est la valeur totale d'un utilisateur sur toute sa durée de vie dans le produit. On le mesure en général en marge, pas en revenu, pour refléter la contribution réelle. Le LTV historique s'observe sur des cohortes terminées, le LTV prédit s'estime pour celles encore vivantes : ce sont deux chiffres fondamentalement différents.

## Comment calculer

En gros : $\text{LTV} \approx \text{ARPU in margin} \times \text{average lifetime}$, la durée de vie étant l'inverse du churn. Plus précisément, on somme la marge sur les périodes de vie de la cohorte, actualisée. Rétention et churn en sont toujours le socle : relever la rétention fait monter le LTV de façon non linéaire.

## Pièges

Un LTV sans horizon et sans marge induit en erreur. Ne jamais mélanger revenu et marge : un LTV sur le revenu surestime le rendement. Un LTV prédit depuis une cohorte courte demande une extrapolation et se surestime facilement. La comparaison LTV / CAC n'est valable qu'à horizon identique.
