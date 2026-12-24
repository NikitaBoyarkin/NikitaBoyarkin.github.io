---
title: Tour de contrôle des livraisons
description: "Un agrégat de 550 710 lignes jour × ville × canal × catégorie : schéma en étoile DuckDB, prévision en origine glissante, goulots et 14 requêtes à fenêtres."
star:
  situation: "La livraison se mesure en un temps moyen unique, alors que la vraie question — où le temps se perd et si la capacité couvre la prévision — exige une lecture par catégorie, canal et ville"
  task: "Construire une boucle reproductible : ETL, marts, prévision des commandes, analyse des goulots, hypothèses testables et couche SQL aux optimisations mesurées"
  action: "Schéma en étoile DuckDB, backtest en origine glissante de quatre modèles, décomposition du temps et courbe de charge, Mann-Whitney avec intervalles bootstrap, 14 requêtes à fenêtres et 3 paires d’optimisation sous EXPLAIN ANALYZE"
  result: "Meilleur WAPE 6,01 % à h = 7 avec seasonal_naive ; le temps de livraison ne suit presque pas la charge (rho = −0,092), mais les snacks prennent 40,0 min contre 26,6 min pour la pizza ; la part du canal mp gagne 5,7 pp"
track: analytics
hero: /images/delivery.svg
ogImage: /images/og/delivery.png
impact:
  - "WAPE de prévision : seasonal_naive 6,01 % à h = 7 et 6,25 % à h = 14 ; holt_winters ne gagne qu’à h = 1 (3,91 %)."
  - "Le temps de livraison ne croît pas avec le volume : rho = −0,092, l’écart entre déciles de charge extrêmes est de 0,64 min."
  - "La catégorie pèse plus que le canal : snacks ≈ 40,0 min contre pizza ≈ 26,6 min, soit +13,4 min (+50 %)."
  - "La part de mp dans la paire mp + web passe de 81,9 % à 87,6 % (+5,7 pp, p = 2,1e-11)."
  - "14 requêtes SQL à fenêtres ; meilleure optimisation 4 à 6× sur 130 079 lignes (62–71 → 11–17 ms)."
  - "Les week-ends ne sont pas plus lents : −0,93 %, p = 1,1e-41 — un effet significatif de sens opposé, donc l’hypothèse est rejetée et non maquillée en effet faible."
tools:
  - python
  - sql
  - duckdb
  - superset
date: 2026-10-25
updated: 2026-11-08
github: https://github.com/NikitaBoyarkin/delivery-control-tower
demo: https://nikitaboyarkin.github.io/delivery-control-tower/
sources: []
related:
  - /projects/sql/
  - /projects/cohort/
  - /projects/ab/
  - /posts/sql-window-functions/
faq:
  - question: "Pourquoi le temps de livraison ne dépend-il pas de la charge ?"
    answer: "Sur l’agrégat jour × ville × canal × catégorie, la corrélation de Spearman entre volume et temps vaut rho = −0,092, et le temps moyen passe de 31,88 à 31,24 min entre déciles extrêmes. L’écart s’explique par la catégorie, pas par le nombre de commandes."
  - question: "Quel modèle de prévision a été retenu ?"
    answer: "Aux horizons 7 et 14 jours, seasonal_naive : WAPE 6,01 % et 6,25 %. Holt-Winters ne gagne qu’à un jour (3,91 %), et le gradient boosting ne bat la référence saisonnière à aucun horizon."
  - question: "Quel champ ne doit pas être lu comme du chiffre d’affaires ?"
    answer: "Le champ de coût est une métrique monétaire aux unités source non confirmées : sa devise n’est pas documentée. avg_price ne se réconcilie pas avec lui (221,8 contre 138,9) et n’entre dans aucun calcul."
---

## Situation

La livraison se mesure d’habitude en un seul nombre, le temps moyen, ce qui ne suffit pas à voir où le processus perd du temps : la lecture par catégorie, canal et ville montre des causes différentes, et une prévision des commandes est nécessaire pour dimensionner la capacité à l’avance.

## Tâche

Construire une boucle analytique reproductible : poser la donnée dans des marts, la vérifier par des contrôles de qualité nommés, produire une prévision et la comparer honnêtement à une référence, localiser les goulots, tester des hypothèses préenregistrées et montrer une couche SQL aux optimisations mesurées.

## Actions

- **Données et marts.** table agrégée d’une épreuve publique d’analyste : 550 710 lignes jour × ville × canal × catégorie du 2022-01-01 au 2022-06-30, 264 villes, 3 canaux, 4 catégories ; un second fichier de 130 079 commandes sur deux villes anonymisées sert à la couche SQL. L’ETL va du brut au parquet de staging, `quality.py` contrôle effectifs, unicité du grain et plages, `marts.py` construit un schéma en étoile DuckDB de six dimensions, deux tables de faits et trois marts. `tickets` désigne les commandes (33 167 293), `qty` les articles (57 576 550), soit 1,736 article par commande.
- **Prévision.** Backtest en origine glissante : fenêtre de test de 28 jours, quatre plis, réajustement tous les 7 jours, quatre modèles aux horizons 1, 7 et 14 ; les variables du jour t n’utilisent que des observations strictement antérieures.

| Modèle | h = 1 | h = 7 | h = 14 |
|---|---:|---:|---:|
| naive | 22,68 | 12,53 | 12,54 |
| seasonal_naive | 5,40 | **6,01** | **6,25** |
| holt_winters | **3,91** | 7,16 | 7,22 |
| hgb | 7,14 | 7,90 | 8,09 |

- **Goulots.** Décomposition canal × catégorie : snacks ≈ 40,0 min, drinks ≈ 30,0, pizza ≈ 26,6, desserts ≈ 25,0, le canal ne déplaçant le temps que de dixièmes de minute. Courbe de charge : le temps moyen par décile de volume passe de 31,88 à 31,24 min, rho = −0,092. Le classement des villes par pente de `avg_time ~ qty` place Усолье-Сибирское (indice 2,02) en tête, mais le R² des pentes va de 0,0004 à 0,0185 : une aide à la priorisation, pas une tendance prouvée.
- **Hypothèses.** H1 « la part de mp croît plus vite que web » : +5,70 pp, p = 2,07e-11, [5,35 ; 6,03], soutenue. H2 « les week-ends sont plus lents » : −0,93 %, p = 1,1e-41, [−1,09 ; −0,76], rejetée — effet significatif de sens opposé.

## Résultat

La prévision atteint 6,01 % de WAPE à l’horizon hebdomadaire avec la référence saisonnière ; le modèle complexe ne la bat pas, et la recommandation dit exactement cela. Le goulot est la catégorie, pas la charge : les snacks prennent 40,0 min contre 26,6 min pour la pizza, 13,4 min (+50 %) de plus dans tous les canaux. Le mix de canaux se déplace, la part de mp gagnant 5,7 pp en six mois. Un résultat négatif — H2 sur les week-ends — est rejeté par la règle préenregistrée.

## Limites

Les données sont agrégées au grain jour × ville × canal × catégorie : aucun détail par commande, coursier ou restaurant. `cost` est une métrique monétaire à devise non confirmée, `avg_price` ne se réconcilie pas avec elle et n’est pas utilisé. L’échantillon de commandes couvre deux villes anonymisées. Le backtest compte quatre plis, donc des écarts de quelques centièmes de point ne sont pas significatifs. Rien ici n’est causal : les tests sont associationnels. La recette Superset est écrite mais n’a jamais été démarrée, faute de Docker sur la machine de build — le README le dit au lieu de le cacher.

## Documentation

Version française courte : l’étude complète (mesures, code, limites) est dans la [version anglaise](https://nikitaboyarkin.github.io/en/projects/delivery/).

- [GitHub → delivery-control-tower](https://github.com/NikitaBoyarkin/delivery-control-tower)
- [Tableau de bord en ligne](https://nikitaboyarkin.github.io/delivery-control-tower/)
