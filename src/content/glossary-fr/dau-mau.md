---
title: "DAU / MAU et stickiness"
description: "DAU et MAU sont les utilisateurs actifs uniques par jour et par mois ; leur ratio, la stickiness, dit à quel point le produit est devenu une habitude."
aka: ["DAU", "MAU", "stickiness", "DAU/MAU"]
category: product
tags: []
related: ["/glossary/retention/", "/glossary/arpu/", "/glossary/north-star-metric/", "/glossary/retention-curve/", "/projects/posthog/"]
keywords: ["DAU", "MAU", "stickiness"]
updated: 2026-10-01
---

## Définition

DAU et MAU sont le nombre d'utilisateurs actifs uniques dans une journée et dans un mois. Leur ratio $\text{DAU}/\text{MAU}$ s'appelle stickiness : il estime grossièrement la part de l'audience mensuelle qui revient chaque jour. Une stickiness élevée sépare un produit d'habitude d'un produit consommé par épisodes.

## Comment calculer

On définit l'activité par un événement concret et on garde cette définition figée. On compte DAU et MAU sur les utilisateurs uniques, pas sur les sessions. La stickiness se prend sur un mois calendaire : $\text{DAU}/\text{MAU}$, en général avec le DAU moyen journalier. Pour un produit saisonnier, on regarde aussi le ratio d'un mois sur l'autre.

## Pièges

Le DAU dépend de la définition d'activité et bouge quand elle change. La stickiness est saisonnière : week-ends et jours fériés faussent la comparaison d'une semaine à l'autre. Ne jamais comparer un DAU/MAU calculé sur des fenêtres différentes. La stickiness a un plafond et ne croît pas indéfiniment ; une stickiness basse invite à regarder la rétention, pas la métrique elle-même.
