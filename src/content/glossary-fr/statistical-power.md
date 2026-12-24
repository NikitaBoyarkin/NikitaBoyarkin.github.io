---
title: "Puissance statistique"
description: "La puissance statistique est la probabilité de détecter un effet d'une taille donnée quand il existe vraiment. Elle vaut un moins le taux d'erreur de type II."
aka: ["power", "statistical power"]
category: statistics
tags: ["statistics", "ab-testing"]
related: ["/glossary/mde/", "/glossary/p-value/", "/glossary/aa-test/", "/projects/ab/"]
keywords: ["power", "sample size", "Type II error"]
updated: 2026-10-01
---

## Définition

La puissance est la probabilité de rejeter l'hypothèse nulle quand l'effet vrai vaut une taille spécifiée. On l'écrit $1-\beta$, où $\beta$ est le taux d'erreur de type II. Une puissance de 0.8 signifie qu'un effet de la taille requise sera trouvé dans 80 % des répétitions ; dans les autres, le test le manque et renvoie un résultat non significatif.

## Comment calculer

La puissance monte avec la taille d'échantillon, la taille d'effet et le seuil de significativité, et baisse avec la variance. Pour une moyenne à deux échantillons, approximativement : $n \approx 2 (z_{1-\alpha/2} + z_{1-\beta})^2 \sigma^2 / \Delta^2$ par bras. On prend la variance dans les données historiques et l'effet dans le MDE que le produit juge significatif.

## Pièges

On calcule la puissance avant l'expérience : la puissance a posteriori sur un effet observé n'a pas de sens et est presque toujours basse. La puissance ne décrit pas l'effet trouvé ; elle décrit la sensibilité du plan. Plusieurs métriques dans un test baissent la puissance de chacune, et CUPED la rétablit en réduisant $\sigma^2$.
