---
title: "Délai de conversion"
description: "Le délai de conversion est le temps entre l'entrée et une action cible. Il dit à quelle vitesse une cohorte convertit, pas seulement quelle part convertit."
aka: ["time to convert", "time-to-convert"]
category: product
tags: ["cohort-analysis"]
related: ["/glossary/funnel/", "/glossary/cohort/", "/glossary/retention/", "/projects/cohort/"]
keywords: ["time to convert", "conversion", "accumulation"]
updated: 2026-10-01
---

## Définition

Le délai de conversion est le temps entre une première interaction et une action cible. Au lieu d'une conversion globale unique, il montre comment la part d'utilisateurs convertis s'accumule jour après jour depuis l'entrée. Cela répond au temps qu'il faut d'ordinaire au produit pour « mûrir » et à la vitesse de remboursement d'un canal.

## Comment calculer

Pour une cohorte, on construit la part cumulée convertie au jour $t$ — la fonction de répartition empirique du délai de conversion. On en tire la médiane et les percentiles, pas la moyenne. Pour comparer canaux et segments, on superpose les courbes sur un même horizon d'observation.

## Pièges

Les cohortes inachevées sont censurées : les derniers jours ne sont pas encore remplis, donc la part est sous-estimée. Le délai de conversion est fortement asymétrique à droite : la moyenne induit en erreur, la médiane est nécessaire. Le délai de conversion ne remplace pas la rétention : une action rapide et un usage durable sont deux questions distinctes. On fige l'horizon d'observation, sinon la comparaison est déloyale.
