---
title: "Déséquilibre de répartition d'échantillon (SRM)"
description: "Le SRM est un écart entre la répartition observée et la répartition prévue. Sur un gros échantillon il signale une randomisation cassée, pas du bruit."
aka: ["SRM", "Sample Ratio Mismatch"]
category: experiment
tags: ["ab-testing", "statistics"]
related: ["/glossary/aa-test/", "/glossary/cuped/", "/glossary/p-value/", "/projects/ab/"]
keywords: ["SRM", "split", "randomisation"]
updated: 2026-10-01
---

## Définition

Le Sample Ratio Mismatch est un écart entre les parts de groupes observées et la répartition prévue. Avec un plan à 50/50, un 49.7/50.3 réel sur un gros échantillon n'est pas du bruit mais le signe que la randomisation, la journalisation ou le filtrage sont cassés. Le SRM empoisonne tout le test : il fausse à la fois l'erreur de type I et l'estimation de l'effet.

## Comment calculer

On utilise un test du khi-deux d'adéquation : $\chi^2 = \sum_i (O_i - E_i)^2 / E_i$ à $k-1$ degrés de liberté, où $O_i$ sont les tailles observées et $E_i$ les tailles attendues par groupe. On fixe un seuil strict, $p < 0.001$ : avec beaucoup de contrôles quotidiens, maîtriser les fausses alertes compte plus que la sensibilité. On vérifie la répartition à l'entrée de l'entonnoir, pas seulement sur les métriques collectées.

## Pièges

Le SRM est invisible sur petit échantillon : on teste sur le trafic complet. Le filtrage des bots et la survie peuvent créer ou masquer un déséquilibre. On ne « corrige » pas un SRM en repondérant après coup : on cherche la cause, puis on décide si le test est exploitable.
