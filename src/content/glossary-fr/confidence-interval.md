---
title: "Intervalle de confiance"
description: "L'intervalle de confiance est la plage qui contiendrait l'effet vrai à un taux donné sur des répétitions. Il montre taille d'effet et incertitude."
aka: ["confidence interval", "interval estimate"]
category: statistics
tags: ["statistics", "ab-testing"]
related: ["/glossary/p-value/", "/glossary/bootstrap/", "/glossary/mde/", "/glossary/ab-test/", "/projects/ab/"]
keywords: ["confidence interval", "estimate", "uncertainty"]
updated: 2026-10-03
---

## Définition

Un intervalle de confiance est une plage autour d'une estimation ponctuelle qui couvrirait l'effet vrai dans une part donnée d'expériences répétées. Sa largeur reflète l'incertitude de l'estimation, pas la dispersion des données elles-mêmes.

## Comment calculer

Pour une moyenne : l'estimation plus ou moins une valeur critique fois l'erreur standard. Pour les proportions et les métriques de ratio, on passe par la méthode delta ou le bootstrap. Dans un test A/B, l'intervalle se construit sur la différence entre les bras ; s'il exclut zéro, l'effet est significatif au même niveau.

## Pièges

L'intervalle ne signifie pas que l'effet vrai tombe « avec 95 % de probabilité » dans une plage calculée : cette formulation est fausse en statistique fréquentiste. Les intervalles bootstrap sont biaisés sur petits échantillons, et un bootstrap naïf sous-estime la largeur sur données appariées. Un intervalle large signale un manque de données, pas l'absence d'effet.
