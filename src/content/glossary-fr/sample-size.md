---
title: "Taille d'échantillon"
description: "La taille d'échantillon est le nombre d'observations nécessaire pour détecter un effet donné à une puissance et un seuil choisis. Elle se calcule avant le test."
aka: ["sample size", "sample sizing", "required sample"]
category: statistics
tags: ["statistics", "ab-testing"]
related: ["/glossary/statistical-power/", "/glossary/mde/", "/glossary/ab-test/", "/glossary/bootstrap/", "/projects/ab/"]
keywords: ["sample size", "planning", "power"]
updated: 2026-10-03
---

## Définition

La taille d'échantillon est le nombre d'observations nécessaires pour détecter un effet d'une taille donnée à un seuil de significativité et une puissance choisis. C'est un calcul fait avant l'expérience, pas une conséquence des données déjà collectées.

## Comment calculer

Pour comparer deux moyennes, le nombre d'observations par bras varie comme le carré de la somme des valeurs critiques divisé par le carré du ratio effet sur écart-type. Diviser par deux l'effet à attraper quadruple l'échantillon. On prend la variance dans l'historique et l'effet dans le MDE que le produit juge significatif.

## Pièges

Calculer la taille d'échantillon depuis l'effet observé puis annoncer la puissance est circulaire : un effet faible exige un échantillon énorme, donc la puissance a posteriori est presque toujours basse. Sous-estimer la variance sous-estime l'échantillon requis. Plusieurs métriques dans un test demandent une correction, sinon aucune ne garde sa puissance.
