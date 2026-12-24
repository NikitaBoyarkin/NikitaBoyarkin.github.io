---
title: "Bootstrap"
description: "Le bootstrap estime la distribution d'une statistique par rééchantillonnage avec remise, sans formule asymptotique ni hypothèse de normalité."
aka: ["bootstrap", "resampling"]
category: statistics
tags: ["statistics", "bayesian"]
related: ["/glossary/p-value/", "/glossary/uplift/", "/projects/causal/", "/projects/linkedin/"]
keywords: ["bootstrap", "resampling", "confidence interval"]
updated: 2026-10-01
---

## Définition

Le bootstrap estime la distribution d'une statistique en rééchantillonnant les données avec remise de façon répétée. Au lieu de dériver une formule d'erreur standard, on construit la distribution empirique à partir de $B$ rééchantillons de même taille. Il fonctionne pour les statistiques sans asymptotique commode : médianes, percentiles, métriques de ratio, mesures métier composites.

## Comment calculer

On tire $B$ rééchantillons de $n$ observations avec remise, on calcule la statistique sur chacun et on collecte la distribution. L'intervalle de confiance est l'intervalle des percentiles de cette distribution (par exemple 2.5 et 97.5), ou BCa pour corriger biais et asymétrie. $B$ vaut typiquement 2000 à 10000.

## Pièges

L'intervalle des percentiles est biaisé sur petits échantillons et sur statistiques asymétriques. Les données sont dépendantes par utilisateur, pas par ligne : il faut rééchantillonner des utilisateurs, sinon l'intervalle sort faussement étroit. Le bootstrap ne corrige pas le SRM et ne remplace pas un contrôle de répartition. Il affine l'erreur standard mais ne fait pas bondir la puissance.
