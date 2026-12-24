---
title: "Churn"
description: "Le churn est la part des utilisateurs qui cessent d'être actifs sur une période. C'est le revers de la rétention et une entrée directe du LTV."
aka: ["churn", "attrition"]
category: product
tags: ["retention", "customer-analytics"]
related: ["/glossary/retention/", "/glossary/ltv/", "/glossary/uplift/", "/glossary/rfm/", "/projects/churn/", "/posts/payment-failures-revenue/"]
keywords: ["churn", "attrition", "loss"]
updated: 2026-10-01
---

## Définition

Le churn est la part des utilisateurs qui cessent d'être actifs sur une période. C'est le revers de la rétention : plus la rétention est élevée, plus le churn est faible. Le churn est volontaire (l'utilisateur est parti) ou involontaire (un paiement a échoué), et chacun a sa mécanique et ses remèdes.

## Comment calculer

Le churn simple sur une fenêtre vaut $1 - \text{retention}$ sur la même période. Le churn périodique est la part des utilisateurs perdus parmi ceux actifs au début de la période ; le churn en survie passe par la durée de vie moyenne. Pour un abonnement, on distingue le churn d'utilisateurs du churn de revenu.

## Pièges

Un churn sans fenêtre ni définition d'activité ne veut rien dire : « churné » dépend du seuil d'inactivité. Un churn bas ne signifie pas la croissance — le produit peut simplement ne pas acquérir de nouveaux utilisateurs. Le churn involontaire se traite très différemment du volontaire et exige sa propre découpe. Une moyenne sur toute la base cache des segments au churn plusieurs fois supérieur.
