---
title: "Test A/B"
description: "Un test A/B compare deux versions d'un produit sur des groupes répartis au hasard, en isolant l'effet d'un changement de la variance naturelle d'une métrique."
aka: ["A/B test", "AB test", "split test"]
category: experiment
tags: ["ab-testing", "statistics"]
related: ["/glossary/p-value/", "/glossary/statistical-power/", "/glossary/aa-test/", "/glossary/srm/", "/glossary/mde/"]
keywords: ["A/B test", "experiment", "randomisation"]
updated: 2026-10-03
---

## Définition

Un test A/B est une expérience contrôlée : les utilisateurs sont répartis au hasard entre contrôle et traitement, le contrôle voit le produit actuel et le traitement le changement. L'écart de métrique entre les bras estime l'effet de ce changement.

## Comment calculer

On compare la moyenne ou la proportion de la métrique entre les bras et on teste la significativité : test t pour les moyennes, test z pour les proportions, bootstrap pour les distributions non gaussiennes. On lit l'effet avec un intervalle de confiance, pas à partir de la seule p-value. La métrique, le MDE et la taille d'échantillon se figent avant le lancement.

## Pièges

Regarder les données en cours de route et s'arrêter au premier résultat significatif gonfle le taux d'erreur de type I. Plusieurs métriques sans correction pour comparaisons multiples produisent de faux positifs. Une répartition modifiée, des événements journalisés différemment selon le bras ou des bots cassent la randomisation — c'est exactement ce que le contrôle SRM attrape.
