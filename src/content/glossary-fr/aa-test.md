---
title: "Test A/A"
description: "Un test A/A sert la même expérience aux deux groupes et valide l'outillage — répartition, métriques, erreur standard — avant l'expérience principale."
aka: ["A/A test", "AA test"]
category: experiment
tags: ["ab-testing", "statistics"]
related: ["/glossary/srm/", "/glossary/p-value/", "/glossary/cuped/", "/projects/ab/"]
keywords: ["A/A test", "validation", "split"]
updated: 2026-10-01
---

## Définition

Un test A/A est une expérience où les deux groupes reçoivent la même expérience : l'effet vrai y est nul par construction. Il ne teste pas le produit mais l'outillage : la justesse de la répartition, le calcul des métriques, l'estimation de l'erreur standard et le pipeline lui-même.

## Comment calculer

On le lance sur du trafic réel avant ou en parallèle du test principal. La part de différences « significatives » à $\alpha = 0.05$ doit tourner autour de 5 %, et les p-values être uniformément distribuées. On inspecte aussi le SRM et la stabilité des métriques jour après jour. Pour chaque nouveau type de métrique, un passage A/A se justifie, au moins sur données historiques.

## Pièges

Un test A/A ne détecte pas une erreur propre à une variante ; il ne valide que l'infrastructure commune. Un A/A réussi ne garantit pas la justesse sous un effet réel. Y consacrer tout le trafic retire de la puissance aux tests utiles. Un A/A unique sans contrôle du SRM ne prouve presque rien.
