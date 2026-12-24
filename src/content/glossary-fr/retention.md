---
title: "Rétention"
description: "La rétention est la part d'utilisateurs qui reviennent dans le produit après leur première interaction. Mesure centrale de valeur et d'attachement."
aka: ["retention", "user retention"]
category: product
tags: ["retention", "cohort-analysis"]
related: ["/glossary/cohort/", "/glossary/retention-curve/", "/glossary/churn/", "/glossary/funnel/", "/projects/cohort/"]
keywords: ["retention", "return", "cohort"]
updated: 2026-10-01
---

## Définition

La rétention est la part d'utilisateurs qui reviennent après leur première action, sur une période donnée. La rétention classique compte ceux qui reviennent strictement un jour précis, la rétention glissante dans une fenêtre, la rétention non bornée un jour quelconque après le départ. Le sens de la métrique dépend entièrement de la définition de « revenu » et de la fenêtre retenue.

## Comment calculer

On groupe les utilisateurs en cohortes par jour de départ puis, pour chaque période, on calcule la part encore active : $R_t = \text{returned on day } t / N_0$. On assemble le résultat en une matrice de cohortes dont les colonnes sont les périodes depuis le départ. On énonce la définition d'activité à part : ouverture de l'app, action clé, ou paiement.

## Pièges

Sans définition d'activité explicite, la rétention ne veut rien dire : le même chiffre donne des métriques différentes à des seuils différents. La première période est la plus bruitée. On compare les cohortes sur une même longueur de fenêtre. Les événements calendaires et la saisonnalité faussent les comparaisons entre cohortes.
