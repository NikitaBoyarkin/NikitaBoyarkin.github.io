---
title: "Métrique garde-fou"
description: "Une métrique garde-fou est une métrique qu'une expérience ne doit pas dégrader : elle attrape les dégâts collatéraux pendant que la cible monte."
aka: ["guardrail metric", "guardrail", "counter metric"]
category: experiment
tags: ["ab-testing", "product"]
related: ["/glossary/north-star-metric/", "/glossary/ab-test/", "/glossary/srm/"]
keywords: ["guardrail", "counter metric", "side effect"]
updated: 2026-10-03
---

## Définition

Une métrique garde-fou est une métrique de contrainte que le changement ne doit pas dégrader : temps de chargement, taux d'erreur, désabonnements, charge support. La métrique principale répond « est-ce mieux », le garde-fou répond « est-ce que quelque chose d'autre s'est dégradé ».

## Comment calculer

On choisit les garde-fous avant le lancement et on les garde dans le même test, à côté de la métrique cible. Le seuil est une dégradation autorisée, en unités absolues ou en écarts-types, en tenant compte de la multiplicité. La décision combine les deux : l'effet est réel et aucun garde-fou ne franchit son seuil.

## Pièges

Un garde-fou sans seuil fixé à l'avance devient une raison de refuser tout test gagnant. Trop de garde-fous sans correction pour comparaisons multiples produisent de fausses alertes. L'erreur inverse est tout aussi réelle : un garde-fou rare ou bruité n'attrapera pas une dégradation authentique.
