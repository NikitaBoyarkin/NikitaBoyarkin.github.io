---
title: "Segmentation RFM"
description: "La segmentation RFM découpe les clients par récence, fréquence et montant. Une manière classique, à base de règles, de trouver les segments précieux."
aka: ["RFM", "RFM segmentation"]
category: data
tags: ["rfm", "segmentation"]
related: ["/glossary/segmentation/", "/glossary/ltv/", "/glossary/churn/", "/projects/rfm/"]
keywords: ["RFM", "segmentation", "recency"]
updated: 2026-10-01
---

## Définition

RFM est une méthode de segmentation bâtie sur trois axes comportementaux : Récence (depuis quand le client a acheté), Fréquence (à quelle fréquence) et Montant (combien). Chaque client reçoit un score par axe, et la combinaison des scores définit un segment. La méthode ne demande aucun entraînement et reste directement interprétable par le métier.

## Comment calculer

On construit des scores de 1 à 5 par axe à partir des percentiles de la base, ce qui donne un triplet comme 5-4-5. On définit les segments par des règles : les « champions » ont R, F et M hauts ; les « à risque » ont F et M hauts avec R bas. On affecte ensuite une action à chaque segment : retenir, réactiver, monter en gamme.

## Pièges

Les bornes de classes sont arbitraires et changent fortement le résultat : il faut les choisir exprès, pas par défaut. Le montant corrèle avec la fréquence, donc deux axes se dupliquent en partie. Sur une base petite, les scores sont bruités. Un segment sans action assignée ne sert à rien : le RFM consiste à travailler les groupes, pas à dessiner un graphique.
