---
title: "ARPU"
description: "L'ARPU est le revenu moyen par utilisateur sur une période. Entrée de base du LTV et de l'unit economics, sensible à la composition de la base active."
aka: ["ARPU", "average revenue per user"]
category: business
tags: ["customer-analytics"]
related: ["/glossary/ltv/", "/glossary/dau-mau/", "/glossary/nps/", "/projects/rfm/"]
keywords: ["ARPU", "revenue", "income"]
updated: 2026-10-01
---

## Définition

L'ARPU (average revenue per user) est le revenu moyen attribué à un utilisateur sur une période. Il se calcule sur toute la base active, y compris les non-payeurs. Son voisin l'ARPPU ne divise le revenu que par les payeurs : il est donc toujours plus élevé et décrit une autre audience.

## Comment calculer

$\text{ARPU} = \text{revenue over the period} / \text{active users over the period}$. Le dénominateur est l'utilisateur actif, pas l'inscrit, sinon la métrique est sous-estimée et incomparable d'une période à l'autre. On le calcule séparément par devise et par ligne de produit.

## Pièges

L'ARPU bouge avec la composition de la base (mix-shift) : une hausse peut traduire l'attrition des petits utilisateurs plutôt qu'une meilleure monétisation. La période doit être figée — l'ARPU journalier et l'ARPU mensuel ne sont pas comparables. Ne jamais présenter l'ARPPU comme l'ARPU. Métrique de ratio, elle exige une erreur standard correcte, en général par la méthode delta.
