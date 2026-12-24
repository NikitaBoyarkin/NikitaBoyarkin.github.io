---
title: SERP Rank Lab
description: "Sur un journal synthétique : l’argent achète +34,45 % de revenu par recherche contre −16,84 % de CTR, tandis que le déploiement rend −14,26 % et un verdict de non-déploiement."
star:
  situation: "Un produit de métarecherche gagne sur la position qu’occupe une offre, donc classement et monétisation ne se mesurent pas avec le même chiffre"
  task: "Mesurer combien de revenu produit un classement pour l’argent, et ce que ce revenu coûte en clics"
  action: "Deux politiques réalisables sur un même jeu d’information, un déploiement par user_id avec garde-fous et règle d’arrêt, puis un diagnostic par la source du signal"
  result: "Sur un journal synthétique : +34,45 % de revenu par recherche contre −16,84 % de CTR ; le déploiement rend −14,26 % (p = 0,11) et −16,05 % de conversion, donc ne pas déployer"
track: analytics
hero: images/serp-rank.svg
ogImage: /images/og/serp-rank.png
impact:
  - "Deux politiques réalisables sur un même jeu d’information : l’argent achète +34,45 % de revenu par recherche (1 111,30 contre 826,56 ₽) au prix de −16,84 % de CTR (0,1435 contre 0,1726)."
  - "Le prix de ce choix en roubles est de 982 ₽ par clic abandonné : le revenu qu’un clic doit porter pour que l’échange soit neutre."
  - "Déploiement par user_id : production 1 221,28 contre 1 047,08 ₽ par recherche → −14,26 % (p = 0,11, intervalle [−31,94 % ; +3,41 %]), CTR −13,06 % (p < 1e-5), conversion de réservation −16,05 % (p = 0,009) → ne pas déployer."
  - "Diagnostic : la production gagne sur son mélange, pas sur son objectif — le mélange intègre la pertinence réelle du simulateur (serp_sim.py:452-458), que les modèles appris n’ont pas. Le goulot est le signal, pas l’objectif."
  - "NDCG et argent divergent (0,985 contre 0,883), et le classeur CTR entraîné à 826,56 perd contre un tri par prix à 843,91 — le NDCG hors ligne est une mauvaise porte de mise en production."
tools:
  - Python
  - DuckDB
  - Streamlit
  - NumPy / SciPy
  - pytest
  - uv
github: https://github.com/NikitaBoyarkin/serp-rank-lab
date: 2026-10-11
updated: 2026-11-06
bet: "Le goulot est le signal, pas l’objectif : tant qu’un classeur ne voit pas la pertinence que voit le mélange de production, toute optimisation pour l’argent achète des clics, pas du revenu."
rejected:
  - option: "Déployer directement l’objectif de revenu : hors ligne il rend +34,45 % de revenu par recherche"
    why: "L’écart hors ligne ne se transporte pas au déploiement : −14,26 % de revenu, avec des garde-fous de CTR et de conversion franchis significativement."
    cost: "Refuser coûte +34,45 % de revenu par recherche dans le modèle — mais c’est le prix d’un clic perdu : 982 ₽ par clic."
  - option: "Un classeur CTR entraîné pour remplacer le mélange de production"
    why: "Il perd même contre un tri par prix (826,56 contre 843,91) : les journaux de clics ne portent aucun du signal de pertinence que le mélange de production intègre."
    cost: "Le cas ne livre aucun classeur ML ; le gain est dans la donnée, pas dans le modèle."
  - option: "Le titre « +38 % de revenu » issu de la paire d’oracles"
    why: "Les deux politiques oracles lisent la vérité terrain du simulateur, et l’anticorrélation affinity/price_index est une hypothèse de modélisation (ceiling_oracle.label: modeled)."
    cost: "Le titre honnête est plus petit : +34,45 % au lieu de +38 %, et il vient déjà avec un prix en CTR."
demo: demos/serp-rank/index.html
diagram: "diagrams/serp-rank-lab.html"
diagramLabel: "Schéma de flux de données"
related:
  - /projects/volta/
  - /projects/ab/
  - /projects/cohort/
  - /projects/promo/
faq:
  - question: "Pourquoi ne pas déployer si le revenu hors ligne est plus haut ?"
    answer: "L’écart de +34,45 % est un chiffre de modèle, alors que le déploiement rend −14,26 % (p = 0,11) avec des garde-fous franchis : CTR −13,06 %, conversion de réservation −16,05 %. La règle d’arrêt se déclenche sur un garde-fou, pas sur le revenu."
  - question: "Où sont passés les +38 % ?"
    answer: "C’était l’écart de la paire d’oracles : les deux politiques lisent la vérité du simulateur, et l’anticorrélation affinity/price_index est une hypothèse. Ce plafond est étiqueté modeled ; sur un jeu d’information, le gain d’argent est de +34,45 %."
  - question: "Que coûte le revenu en clics ?"
    answer: "982 ₽ par clic abandonné. L’argent achète +34,45 % de revenu par recherche au prix de −16,84 % de CTR ; le seuil de rentabilité énonce la valeur du clic à laquelle l’échange est neutre."
  - question: "Pourquoi la politique de production gagne-t-elle si elle n’optimise pas l’argent ?"
    answer: "Son mélange intègre la pertinence réelle (serp_sim.py:452-458). Les modèles appris n’ont pas ce signal : ils perdent contre la source de données, pas contre l’objectif."
  - question: "Le NDCG peut-il rester la porte de mise en production ?"
    answer: "Non : la politique à 0,985 de NDCG gagne moins que celle à 0,883, et le classeur entraîné à 826,56 perd contre un tri par prix à 843,91. La métrique hors ligne et l’argent vont en sens opposés."
---

## Situation

Un site de métarecherche ne vend aucun billet : son revenu est une commission de partenaire ou un coût par clic, multiplié par **la position** qu’occupait l’offre sur la page de résultats. Deux questions se posent donc : comment classer les offres, et combien de revenu une politique de classement produit par recherche.

La seconde est d’habitude remplacée par la première : le score de pertinence hors ligne monte pendant que l’argent ne suit pas. Ici les deux politiques peuvent être posées sur un seul et même jeu d’information, donc le prix du choix se mesure au lieu de se discuter.

## Tâche

Mener l’analyse de classement jusqu’à une décision : comparer deux politiques réellement activables, mesurer ce que le revenu coûte en clics, et tester si l’écart hors ligne se transporte à un déploiement.

## Actions


Deux politiques **réalisables** sont comparées sur le même jeu d’information (12 000 recherches) : `ctr_objective` optimise le clic, `revenue_objective` optimise l’argent. L’argent achète **+34,45 % de revenu par recherche** (1 111,30 contre 826,56 ₽) au prix de **−16,84 % de CTR** ; en roubles, le prix du choix est de **982 ₽ par clic abandonné**. Les politiques oracles restent hors du titre : les deux lisent la vérité du simulateur, donc leur écart est un plafond construit, étiqueté `modeled`.

Le déploiement affecte par `user_id`, le contrôle est la politique de production, la répartition 90/10 passe le SRM (p = 0,61). Métrique principale : revenu par recherche, variance par méthode delta groupée par utilisateur. Garde-fous : CTR, conversion de réservation, prix moyen du top 5, part d’offres au-dessus de la médiane de leur route. Règle d’arrêt : un garde-fou dégradé de plus de 10 % dans son sens néfaste et significatif à 5 % — ne pas déployer, quel que soit le revenu.

## Résultat

| Contrôle | Résultat | Lecture |
|-------|--------|---------|
| Revenu par recherche, deux politiques réalisables | 1 111,30 contre 826,56 ₽ (+34,45 %) | l’argent s’achète avec des clics |
| CTR des mêmes politiques | 0,1435 contre 0,1726 (−16,84 %) | le prix de cet achat |
| Seuil de rentabilité | 982 ₽ par clic abandonné | le revenu qu’un clic doit porter pour que l’échange soit neutre |
| Déploiement par user_id, revenu par recherche | 1 047,08 contre 1 221,28 ₽ (−14,26 %), p = 0,11 | l’écart hors ligne ne se transporte pas |
| Garde-fou CTR | −13,06 %, p < 1e-5 | le seuil de 10 % est franchi |
| Garde-fou conversion de réservation | −16,05 %, p = 0,009 | le seuil de 10 % est franchi |
| NDCG@10 contre revenu | 0,985 contre 0,883 | la métrique et l’argent vont en sens opposés |
| Classeur entraîné contre tri par prix | 826,56 contre 843,91 ₽ | l’hypothèse a échoué |

**Décision : ne pas déployer.** Hors ligne le revenu est 34,45 % plus haut, mais au déploiement la politique perd −14,26 % de revenu par recherche, −13,06 % de CTR et −16,05 % de conversion. Le verdict vient des garde-fous, pas du revenu.

Ce que cela change : la prochaine chose à améliorer est le signal, pas l’objectif. Tant que la donnée ne porte pas la pertinence que voit le mélange de production, toute optimisation d’argent achète un clic. C’est aussi pourquoi le NDCG hors ligne (0,985 contre 0,883) est une mauvaise porte de mise en production, et pourquoi le classeur entraîné (826,56) ne peut pas remplacer le mélange de production — il perd même contre un tri par prix (843,91). Le pipeline tourne de bout en bout depuis une graine fixe, génération du brut synthétique comprise.

## Limites

La couche SERP synthétique ressemblant à du vrai trafic est une **inférence** : aucun journal d’impressions réel n’existe pour cette surface, donc chaque chiffre de classement et d’A/B vient d’un modèle. Le plafond oracle (+38 %) découle de l’anticorrélation supposée entre `affinity` et `price_index` ; il est étiqueté `modeled` et ne joue aucun rôle dans la décision. L’expérience porte sur 6 000 recherches et son MDE vaut 15,57 % contre un effet observé de −14,26 % : l’effet est à la limite du détectable et la conclusion repose sur les garde-fous significatifs, pas sur la métrique principale. Deux îlots de données réelles (commandes et segments de réservation) n’ont aucune clé vers les clics et sont rapportés séparément, jamais fusionnés avec les métriques modélisées.

## Documentation

Version française courte : l’étude complète (mesures, code, limites) est dans la [version anglaise](https://nikitaboyarkin.github.io/en/projects/serp-rank/).

- [GitHub → serp-rank-lab](https://github.com/NikitaBoyarkin/serp-rank-lab)
