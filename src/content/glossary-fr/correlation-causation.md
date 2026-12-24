---
title: "Corrélation et causalité"
description: "La corrélation montre que deux grandeurs varient ensemble ; la causalité dit que l'une entraîne l'autre. Sans mécanisme ni contrôle, rien n'est prouvé."
aka: ["correlation and causation", "correlation is not causation", "correlation vs causation"]
category: statistics
tags: ["statistics", "causal-inference"]
related: ["/glossary/uplift/", "/glossary/cuped/", "/glossary/bootstrap/", "/glossary/ab-test/", "/projects/causal/"]
keywords: ["correlation", "causation", "confounder"]
updated: 2026-10-03
---

## Définition

La corrélation est une association statistique : deux grandeurs varient ensemble. La causalité affirme que modifier l'une fait changer l'autre. Les données observationnelles donnent la première ; seule une intervention avec contrôle donne la seconde.

## Comment calculer

On teste une association observée contre les facteurs de confusion : un facteur commun qui pilote les deux grandeurs, ou un sens inversé. On retire le biais par randomisation (test A/B), par variables instrumentales ou par méthodes de contrôle, et on lit la taille d'effet et son incertitude dans un intervalle.

## Pièges

Le cas d'école est la saisonnalité et la sélection : ventes de glaces et noyades montent ensemble, mais la cause commune est l'été. Une régression contrôlant les variables observées ne sauve pas des facteurs non mesurés et ne produit pas d'estimation causale. Le retour à la moyenne après un pic ou un creux ressemble aussi à un effet d'intervention.
