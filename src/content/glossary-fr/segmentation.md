---
title: "Segmentation"
description: "La segmentation découpe une base en groupes homogènes par comportement ou par valeur, pour que des groupes différents reçoivent un traitement différent."
aka: ["segmentation", "customer segmentation"]
category: data
tags: ["segmentation", "rfm"]
related: ["/glossary/rfm/", "/glossary/cohort/", "/glossary/churn/", "/glossary/ltv/", "/projects/rfm/"]
keywords: ["segmentation", "clusters", "segments"]
updated: 2026-10-01
---

## Définition

La segmentation est la division des utilisateurs en groupes semblables en comportement ou en valeur à l'intérieur d'un groupe, et différents entre groupes. Les segments sont construits par règles (RFM, seuils de métriques) ou découverts par algorithme (clustering). Le but est le même : des groupes différents demandent un produit différent et un message différent.

## Comment calculer

On choisit d'abord les axes — comportement, valeur, canal, cycle de vie. Les segments par règles se fixent sur des seuils de métriques. Pour le clustering, on normalise les variables et on les passe à k-means, à une classification hiérarchique ou à un modèle de mélange ; le nombre de classes se choisit sur des métriques internes et sur l'interprétabilité.

## Pièges

Un segment sans action ne délivre rien : on part d'une hypothèse et d'une intervention, puis on découpe. Les classes surapprennent le bruit et se défont au recalcul. La composition des segments dérive avec le temps, il faut donc recalculer régulièrement. Mélanger axes comportementaux et de valeur dans une même découpe donne des groupes ininterprétables.
