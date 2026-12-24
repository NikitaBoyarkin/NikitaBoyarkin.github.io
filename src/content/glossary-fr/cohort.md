---
title: "Cohorte"
description: "Une cohorte est un groupe d'utilisateurs partageant un même moment de départ ou un même événement. C'est la base de l'analyse de rétention par cohortes."
aka: ["cohort", "cohort analysis"]
category: product
tags: ["retention", "cohort-analysis"]
related: ["/glossary/retention/", "/glossary/retention-curve/", "/glossary/segmentation/", "/glossary/time-to-convert/", "/projects/cohort/"]
keywords: ["cohort", "start", "retention"]
updated: 2026-10-01
---

## Définition

Une cohorte est un groupe d'utilisateurs partageant un même signal d'entrée, en général la semaine ou le mois de leur première action. L'analyse par cohortes fige le moment de départ et observe ce qui arrive au groupe ensuite. Cela sépare l'effet des changements produit et trafic des illusions des métriques agrégées.

## Comment calculer

On étiquette chaque utilisateur dans une cohorte par date de départ puis, pour chaque cohorte, on calcule la métrique par période de vie (jour 1, 7, 30). On assemble une matrice « cohorte × période ». On compare les cohortes au même âge — le jour 30 d'une cohorte jeune ne se compare pas au jour 90 d'une cohorte ancienne.

## Pièges

Les petites cohortes sont bruitées : un effet se prend facilement pour une tendance. Un mix-shift entre cohortes fausse la comparaison — le produit a pu changer de canal d'acquisition. Période calendaire et âge de cohorte sont deux axes différents ; les confondre explique le produit par la saisonnalité. Un agrégat sans découpe par cohorte cache les échecs des groupes récents.
