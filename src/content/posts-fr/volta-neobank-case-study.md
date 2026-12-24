---
title: "Étude de cas Volta : entonnoir, A/B et retention sur données synthétiques de néobanque"
date: 2026-08-20
updated: 2026-09-27
category: decision-log
image: /images/og/volta-neobank-case-study.png
tags:
  - ab-testing
  - retention
  - statistics
  - funnel
  - segmentation
excerpt: "Cycle complet d'analytique produit sur une néobanque synthétique : où l'entonnoir perdait des utilisateurs, comment CUPED et le test A/A ont contenu l'erreur de type I, ce qu'ont révélé les triangles de cohortes et pourquoi 4 segments valent mieux que 125 cellules."
related:
  - /projects/volta/
  - /posts/cohort-triangles-retention/
  - /posts/cohort-retention-guide/
  - /posts/ab-calibration-simulation/
  - /posts/bayesian-ab-testing/
keywords:
  - analytique produit néobanque
  - entonnoir KYC conversion
  - test A/B CUPED
  - analyse de rétention par cohortes
  - segmentation clients banque
draft: false
---

## Version courte

Volta est une étude de cas de portfolio pédagogique : l'analytique d'une néobanque sur données synthétiques, où chaque résultat est reproductible (pipelines avec graine) et chaque décision passe un ship-gate. Quatre projets consécutifs : **entonnoir** → **test A/B** → **retention** → **segmentation**. Ci-dessous, non pas un « rapport de résultats », mais un journal de décisions : où les utilisateurs se perdaient, comment nous avons empêché les statistiques de mentir, et ce que cela a donné.

## Contexte : pourquoi des données synthétiques

Pas de données de production bancaire, et les jeux de données pédagogiques ne donnent pas de vue systémique. Les données sont donc générées avec une graine fixe : pipeline déterministe, identique d'un passage à l'autre. Cela change la culture de travail : toute conclusion peut être revérifiée par un relancement, et non « sur parole ». Le synthétique ne remplace pas les données réelles, mais pour la méthodologie il est plus honnête que des données tierces dont on tait l'origine.

## Entonnoir : où l'onboarding perdait des utilisateurs

L'entonnoir d'onboarding jusqu'à la première action productive a été mesuré. Le goulot d'étranglement en conversion par étape est **KYC** (**56,6 %**) ; c'est l'inscription qui perd le plus en valeur absolue (**2 682** utilisateurs) — deux métriques différentes, qui désignent deux étapes différentes.

Hypothèse : un formulaire trop long et l'absence de confirmation intermédiaire. La modification du parcours (KYC découpé en étapes avec indicateur de progression) a fait passer la conversion de **55,8 % → 61,5 %** : **+5,72 pp avec Z = 5,82, p < 0,0001**, au-dessus du MDE de **+5 pp**.

Estimation de l'effet : sur une audience réaliste, cela représente ≈ **208,5 K € sur 12 mois**, soit un ROI d'environ **13,9×** pour **15 K €** de coût de développement (payback 5,6 mois). Le LTV à vie est ici converti en ARPU mensuel puis sommé sur les cohortes de l'année — sinon le même lifetime serait compté douze fois.

Les chiffres sont synthétiques, mais la mécanique d'estimation reste la même que pour un correctif réel : conversion × nombre d'utilisateurs × ARPU × mois de vie de la cohorte.

## A/B : comment nous avons empêché les statistiques de mentir

Le résultat de l'entonnoir — « un effet existe » — devait être vérifié comme une expérience, et non comme une coupe instantanée. Dispositif du test :

- **CUPED** avec la covariable « nombre de sessions avant le test » — une partie du bruit a été retirée sans agrandir l'échantillon.
- **Test A/A** avant le lancement : Type I error = **0,050**, dans le bruit autour de **5 %** — la méthode ne s'attribue pas de significativité imaginaire.
- **Bonferroni** pour plusieurs métriques (conversion, temps jusqu'à la complétion, part des abandonnés) — contrôle de la multiplicité.
- **Ship-gate** : publication uniquement si l'intervalle de confiance ne traverse pas zéro et si l'effet est cohérent avec le seuil métier.

La leçon tient moins aux chiffres qu'à l'ordre : d'abord calibrer l'instrument, puis conclure. Un test A/A coûte peu ; un critère silencieusement cassé coûte cher.

## Retention : ce que les triangles ont révélé

La rétention a été calculée par triangles de cohortes (mois d'inscription × âge), et non par une « moyenne sur toutes les cohortes ».

En diagonale, on voit que les cohortes post-correctif tiennent **61–67 %** en M1 contre **51–53 %** pour les anciennes, avec **+9,2 pp de rétention M3**, soit **+282 K €/an de LTV incrémental** (même estimation synthétique).

L'observation par âge montre que le nouvel onboarding améliore aussi bien la première semaine (on atteint la valeur plus vite) que le troisième mois (moins de churn après la « lune de miel »). Sans triangles, cette conclusion serait restée cachée derrière la moyenne.

Une réserve, ajoutée par la suite : le pre/post donne une corrélation, et non une causalité — il ignore la tendance mensuelle commune.

L'effet a donc été revérifié par un plan difference-in-differences : **ATT +9,09 pp, IC 95 % [+6,21 ; +11,96]**, pre-trends plats, placebo ≈ **0** ; l'activation par l'estimation naive donne **+6,29 pp** contre **+4,92 pp** avec DiD. Le saut sur la diagonale n'est pas une coïncidence de tendance.

## Segmentation : 4 profils au lieu de 125 cellules

Sur un ensemble de traits comportementaux (transactions/mois, panier moyen, épargne, connexions, P2P, revenu), nous avons fait de la clusterisation et non du RFM classique : chez une néobanque, « activité » est plus large que les achats.

Résultat : **4 segments avec une stratégie de monétisation propre** : Power Users (upsell), Growth Users (cross-sell), Casual Users (campagnes de retention), Dormant Users (réactivation). Règle : un segment = une action = une métrique de succès.

## Là où l'effet n'a pas fonctionné

L'effet moyen est une façon commode de ne rien remarquer.

Le découpage HTE du A/B par âge donne : les 35–44 ans **+11,0 pp** (**p < 0,001**), tandis que les **45+ n'obtiennent que +1,4 pp, de façon non significative**.
Pourtant, sur le canal de parrainage, les 45+ convertissent le moins bien de tous les segments (**4,8 %** contre **29,6 %** pour l'ancre) — et pourtant, au sein des 45+, le parrainage reste le meilleur canal (**64,1 %**). Le frein tient à la confiance, non à l'UX, et découper le formulaire ne le soigne pas.

Deuxième limite : la taille. Les cohortes post-correctif sont peu nombreuses, donc les estimations sont bruitées. **+282 K €/an** est un ordre de grandeur, pas une prévision.

## Leçons

| Leçon | Ce qui la confirme dans l'étude de cas |
|---|---|
| **Calibrer d'abord l'instrument** | Test A/A avant le lancement : le Type I error est resté dans le bruit autour de **5 %** — le critère ne s'est pas attribué de significativité. Moins coûteux qu'une semaine passée à démêler une fausse significativité. |
| **Cohortes d'un seul âge** | Comparer « nouvelles et anciennes » sans tenir compte de l'âge biaise vers le haut. Les triangles ne sont pas un ornement, mais un moyen de ne pas mentir. |
| **Un segment sans action est inutile** | **4** segments avec une stratégie de monétisation propre fonctionnent mieux que **125** cellules sans elle. |
| **Le synthétique est honnête s'il est signé** | Tous les chiffres sont synthétiques, mais la mécanique d'estimation (conversion × utilisateurs × LTV) reste la même que pour un correctif réel. |
| **L'effet moyen masque les segments** | Découpage HTE : 35–44 ans **+11,0 pp** contre 45+ **+1,4 pp** (non significatif). |

## En pratique

L'étude de cas est reproductible de bout en bout : les données sont générées par un pipeline avec graine, chacun des quatre projets est un script distinct avec ship-gate.
L'ordre d'exécution est aussi celui des décisions : entonnoir → A/B → retention → segmentation.

L'ordre compte plus que la méthode : d'abord calibrer l'instrument, puis conclure. Ainsi, même le synthétique fournit une méthodologie transposable à des données réelles.

## Liens

- [Volta Neobank — Product Analytics](/projects/volta/) — les quatre parties de l'étude de cas, avec code et graphiques
- Parties de l'étude de cas : [entonnoir](/projects/volta/funnel/) · [A/B de la barre de progression](/projects/volta/ab/) · [retention](/projects/volta/retention/) · [segmentation](/projects/volta/segmentation/)
- [Analyse du KYC 45+](/projects/volta/kyc-45/) — d'où vient l'effet non significatif dans le segment le plus âgé
- [Validation causale du KYC (DiD)](/projects/volta/causal-kyc/) — estimation causale à la place du pre/post
- [Analyse de rétention par cohortes](/posts/cohort-retention-guide/) — comment construire la matrice triangulaire
- [Calibration des méthodes A/B par simulation](/posts/ab-calibration-simulation/) — comment chaque module a été vérifié
- [Pourquoi l'agrégat ment : les triangles de cohortes](/posts/cohort-triangles-retention/) — l'outil avec lequel la retention a été lue
- [Pourquoi nous sommes passés au test A/B bayésien](/posts/bayesian-ab-testing/) — un cadre alternatif pour les mêmes questions
