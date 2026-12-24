---
title: "p-value"
description: "La p-value est la probabilité d'observer un effet au moins aussi marqué si l'hypothèse nulle est vraie. Ce n'est pas la chance que l'effet soit dû au hasard."
aka: ["p-value", "p value"]
category: statistics
tags: ["statistics", "ab-testing"]
related: ["/glossary/statistical-power/", "/glossary/mde/", "/glossary/aa-test/", "/glossary/srm/", "/glossary/bootstrap/", "/projects/ab/"]
keywords: ["p-value", "null hypothesis", "significance"]
updated: 2026-10-01
---

## Définition

Une p-value est la probabilité d'observer une statistique de test au moins aussi extrême que celle obtenue, en supposant l'hypothèse nulle vraie. Ce n'est ni la probabilité que l'effet soit dû au hasard, ni $P(H_0 \mid \text{data})$. Une p-value faible montre seulement que les données se réconcilient mal avec le nul ; elle ne dit rien de la taille de l'effet.

## Comment calculer

On la calcule à partir de la statistique de test et de sa distribution sous le nul : $p = P(T \ge t_{\text{obs}} \mid H_0)$. Analytiquement pour les tests t et z, ou par test de permutation et bootstrap quand la distribution est inconnue. La version bilatérale double la queue.

## Pièges

Une p-value ne remplace ni un intervalle de confiance ni une taille d'effet : un effet significatif peut être trivial. Les tests multiples gonflent la part de fausses découvertes, donc on applique une correction (BH, Holm). Regarder en cours de route et s'arrêter à la significativité gonfle l'erreur de type I. Une p-value ne prouve pas une hypothèse, elle échoue seulement à la rejeter.
