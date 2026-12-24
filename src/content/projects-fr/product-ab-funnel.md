---
title: A/B produit et entonnoir — conversion contre rétention
description: "Un entonnoir 12 000 → 9 623 → 3 384 et un A/B sur 2 552 utilisateurs : +19,59 % d’activation → payant (p = 0,000946), verdict SHIP, à pas égal conversion > rétention."
star:
  situation: "Un service B2C par abonnement doit décider s’il déploie un nouveau parcours d’onboarding et ne sait pas quel levier rapporte le plus"
  task: "Relier le résultat de l’expérience à l’entonnoir, à la rétention par cohorte et à l’économie unitaire, puis rendre un seul verdict de direction"
  action: "A/B avec contrôle SRM, ITT et puissance, entonnoir jusqu’au paiement, cohortes et LTV, puis comparaison conversion contre rétention à pas égal"
  result: "SHIP : activation → payant +19,59 % (p = 0,000946) sans dégradation des garde-fous ; à pas égal, la conversion ajoute +10,00 % à la LTV contre +8,65 % pour la rétention"
track: analytics
hero: images/product-ab-funnel.svg
ogImage: /images/og/product-ab-funnel.png
bet: "Le pari : déployer non parce que la conversion serait « plusieurs fois plus forte », mais parce que son effet est mesuré et significatif, tandis que la rétention n’a ni expérience ni estimation d’effet."
impact:
  - "SHIP : conversion activation → payant +19,59 % relatif (p = 0,000946), aucun SRM (χ² = 0,0392, p = 0,843)"
  - "Contrôle ITT payants par inscription : +16,41 % (p = 0,007967) — le signe de l’effet ne dépend pas du dénominateur"
  - "Entonnoir 12 000 → 9 623 → 3 384 : l’étape activation → payant porte 6 239 des 8 616 pertes (72 %) ; l’entrée seulement 19,81 %"
  - "À un pas égal de +10 %, la conversion ajoute +10,00 % à la LTV, la rétention +8,65 % (≈ 1,2 fois) — seul le levier conversion est mesuré"
  - "16 tests sur 5 fichiers, données synthétiques, graine 42, CSV bruts versionnés"
tools:
  - Python
  - pandas / NumPy
  - DuckDB
  - SciPy
  - matplotlib
  - pytest
  - uv
github: https://github.com/NikitaBoyarkin/product-ab-funnel-analytics
date: 2026-10-14
updated: 2026-11-24
related:
  - /projects/volta/
  - /projects/ab/
  - /projects/rfm/
  - /posts/unit-economics-ltv/
faq:
  - question: "Pourquoi le verdict est-il SHIP si l’activation baisse dans le traitement ?"
    answer: "La baisse d’activation n’est pas significative (−2,66 %, p = 0,147), alors que l’effet sur la conversion payante est significatif et confirmé par le contrôle ITT (+16,41 %, p = 0,007967). La baisse n’est pas construite dans le générateur et se lit comme du bruit."
  - question: "Pourquoi la métrique est-elle calculée parmi les utilisateurs activés ?"
    answer: "L’étape cible est le paiement conditionnel à l’activation : elle porte 72 % des pertes de l’entonnoir. Le risque de conditionner sur une variable post-traitement est neutralisé par l’analogue ITT, qui donne le même signe et le même ordre de grandeur."
  - question: "Quel levier est le plus fort, conversion ou rétention ?"
    answer: "À un pas égal de +10 %, la conversion ajoute +10,00 % à la LTV et la rétention +8,65 %, soit environ 1,2 fois moins. Seul le levier conversion est mesuré et significatif."
  - question: "Le résultat vaut-il comme preuve sur un vrai produit ?"
    answer: "Non : les données sont synthétiques (graine 42) et l’effet de la variante est construit dans le générateur. Le cas démontre la méthode et la décision, pas une propriété d’un service réel."
---

## Situation

Un service B2C par abonnement investit dans l’acquisition, mais le revenu plafonne. Les données vivent sur trois grains — utilisateur, événement, transaction — et 8 616 inscriptions sur 12 000 ne paient jamais. Toute métrique monétaire doit déclarer son dénominateur, sinon les chiffres divergent d’un découpage à l’autre. L’équipe teste un nouveau parcours d’onboarding, et la question de direction n’est pas « la variante marche-t-elle » mais « faut-il la déployer, et quel levier — conversion ou rétention — déplace le plus de revenu ».

## Tâche

Répondre en une passe : la variante produit-elle un gain significatif sur la conversion cible sans casser les parts de bras ni les garde-fous, où l’entonnoir perd ses utilisateurs et quelle étape porte l’essentiel de la perte, et quel levier déplace le plus de revenu. La comparaison des leviers exige un pas unique, sinon la conclusion comparerait des grandeurs différentes.

## Actions

- **Entonnoir au grain utilisateur.** `signup → activation → paid_subscription` calculé dans DuckDB sur utilisateurs uniques : `MIN(ts)` par étape, puis `COUNT(*) FILTER` avec la règle d’ordre `t_k >= t_(k-1)`. Un `COUNT(*)` naïf sur les événements gonfle les étapes, donc le grain est fixé à l’utilisateur.
- **A/B.** Cohorte de 2 552 utilisateurs (1 271 en contrôle, 1 281 en traitement) ; premier contrôle, le SRM par χ², sans lequel les p-values en aval sont invalides. La métrique cible est `payant conditionnel à l’activation`, parce que c’est l’étape où la décision investit.
- **Garde-fous et robustesse.** Métrique secondaire : taux d’activation. Garde-fous : part de remboursements et part de résiliations parmi les payants. Pour retirer le risque de conditionnement sur une variable post-traitement, la même hypothèse est vérifiée par un analogue ITT, `payants par inscription`, sur tout le bras.
- **Comparaison à pas égal.** L’économie unitaire sur douze mois donne une LTV par utilisateur acquis, puis les deux leviers bougent du même pas relatif de +10 %.

## Résultat

| Étape | Utilisateurs | Conversion d’étape, % | Conversion globale, % |
|---|---:|---:|---:|
| inscription | 12 000 | 100,00 | 100,00 |
| activation | 9 623 | 80,19 | 80,19 |
| abonnement payant | 3 384 | 35,17 | 28,20 |

L’étape `activation → payant` absorbe 6 239 des 8 616 pertes, soit 72 % de la chute ; l’entrée en perd 2 377 (19,81 %). Côté A/B, le SRM est propre (χ² = 0,0392, p = 0,843), la métrique cible passe de 36,11 % à 43,19 % (+7,07 pp, +19,59 %, p = 0,000946), avec un intervalle à 95 % de [+8,00 % ; +31,18 %], une puissance atteinte de 0,911 et un MDE de 16,30 % relatif. L’analogue ITT donne +16,41 % (p = 0,007967) : le signe ne dépend pas du dénominateur. Les garde-fous ne se dégradent pas (remboursements 3,39 % → 3,20 %, résiliations 48,82 % → 46,53 %).

| Levier | LTV par utilisateur acquis, ₽ | Gain sur la base de 1 594,59 ₽ |
|---|---:|---:|
| conversion, +10 % | 1 754,05 | +10,00 % |
| rétention, +10 % | 1 732,45 | +8,65 % |

Le rapport est d’environ 1,2 fois, pas de « plusieurs fois ». **Verdict : SHIP** — non parce que la conversion est spectaculairement plus forte, mais parce que son effet est mesuré et significatif, alors que la rétention n’a ni expérience ni estimation d’effet.

## Limites

Les données sont entièrement synthétiques : l’effet de la variante, la forme de la courbe de rétention et l’entonnoir sont construits dans le générateur (graine 42), donc un résultat significatif est attendu par construction et ne prouve rien sur un produit réel. La métrique cible est conditionnée à l’activation, une variable post-traitement : le contrôle ITT réduit ce risque sans le supprimer. La rétention n’a pas d’expérience : la comparaison des leviers est un modèle à pas égal, pas un effet mesuré. Les LTV sont bornées à une fenêtre de 12 mois, et le test était dimensionné pour détecter 16,30 % relatif et plus.

## Documentation

Version française courte : l’étude complète (mesures, code, limites) est dans la [version anglaise](https://nikitaboyarkin.github.io/en/projects/product-ab-funnel/).

- [GitHub → product-ab-funnel-analytics](https://github.com/NikitaBoyarkin/product-ab-funnel-analytics)
- [Constat sur l’entonnoir](https://github.com/NikitaBoyarkin/product-ab-funnel-analytics/blob/main/docs/insights/05-funnel.md)
- [Constat sur l’A/B](https://github.com/NikitaBoyarkin/product-ab-funnel-analytics/blob/main/docs/insights/06-ab.md)
