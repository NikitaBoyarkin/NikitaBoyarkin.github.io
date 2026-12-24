---
title: GMV en baisse — analyse de cause racine sur données réelles
description: "Une baisse de GMV de −10 % injectée sur les vraies données UCI Online Retail II : l’arbre de métrique attribue 56,2 % au décile 1 du Royaume-Uni, et le total se réconcilie à 0,00 £."
star:
  situation: "Une alerte « le GMV a chuté de 10 % » ne dit pas où l’argent est parti : le même total est aussi compatible avec l’effondrement d’un segment qu’avec un déclin général"
  task: "Décomposer la baisse jusqu’à un segment concret et prouver que l’attribution est complète, pas une tranche commode"
  action: "Arbre de métrique GMV = utilisateurs × commandes par utilisateur × panier sur la population nommée, décomposition pays × décile, un terme invité séparé, contributions de Shapley, tableau de bord de direction"
  result: "Le décile 1 du Royaume-Uni explique 56,2 % de la baisse nommée (−195 218,25 £) et l’attribution complète se réconcilie à 0,00 £ face à un déclin global de −10,0 %"
track: analytics
dataset: real
hero: images/gmv-drop-rca-en.svg
ogImage: /images/og/gmv-drop-rca.png
impact:
  - "Réconciliation : GMV_nommé + GMV_invité == GMV_total et les deltas des deux termes somment au delta total, avec un résidu de 0,00 £"
  - "Décile 1 du Royaume-Uni : −195 218,25 £ = 56,2 % de la baisse nommée et 36,9 % de la baisse de l’univers des déciles"
  - "Panier 538,79 £ → 326,14 £ (−39,5 %) — la signature de l’injection : les plus grosses factures ont été retirées, pas les moyennes"
  - "Terme invité +232 018,44 £ : les invités pèsent 33,4 % du GMV de novembre et ne sont jamais cachés dans le panier"
  - "Arbre de facteurs sur la population nommée : utilisateurs +58 313,86 £, commandes par utilisateur +24 719,26 £, panier −430 402,20 £, résidu au point milieu −202,43 £ (0,06 %)"
  - "9 tests : réconciliation des facteurs, verdict dans le palier de vérité injecté, régression contre un arbre pollué par les invités"
tools:
  - Python
  - pandas
  - DuckDB
  - Plotly
  - SQL
  - PyYAML
  - pytest
  - uv + ruff
date: 2026-10-20
updated: 2026-10-25
bet: "La baisse vient d’une concentration sur un segment, pas d’un déclin général : une cause partagée aurait donné une contribution plate sur les déciles."
failureBar: "L’attribution doit se réconcilier à 0,00 £ avec des termes explicites, et le verdict de segment doit tomber dans le palier de vérité injecté ; sinon l’analyse est rejetée."
retro: "L’hypothèse a tenu : le décile 1 du Royaume-Uni produit 56,2 % de la baisse nommée. Deux échecs antérieurs — le mélange de populations dans l’arbre et le titre « 169 % de la baisse » — sont devenus des tests de régression au lieu d’une note de bas de page."
related:
  - /projects/sql/
  - /projects/marketplace-liquidity/
  - /posts/analyst-interview-cases/
---

## Situation

L’alerte disait « le GMV a chuté de 10 % d’un mois sur l’autre », sur les vraies transactions UCI Online Retail II. Le total ne répond pas à la seule question qui compte : **où** l’argent est parti. Le même chiffre est aussi compatible avec l’effondrement d’un gros segment, avec un changement d’assortiment, ou avec un tarissement des achats d’invités. Tant que la cause n’est pas décomposée par segment, chaque action est une supposition.

## Tâche

Décomposer la baisse jusqu’à un segment concret et prouver que l’attribution est complète plutôt qu’une tranche commode.

## Actions

- **Injection.** Une baisse déterministe amorcée : `dropped_gmv 470070.1`, `customers 544`, `dropped_invoices 537`, `target_mom 0.9` dans `ground_truth.json`. La vérité terrain fixe non seulement l’ampleur mais le palier de segment dans lequel le verdict doit tomber.
- **Arbre de métrique.** `GMV_total = GMV_nommé + GMV_invité` et `GMV_nommé = utilisateurs × commandes par utilisateur × panier`. Les trois facteurs décrivent la population **nommée** (`NOT is_cancellation AND customer_id IS NOT NULL`) ; le revenu des invités n’entre jamais dans le panier ni dans les commandes par utilisateur.
- **Décomposition.** Segments = pays × décile de GMV d’avant-fenêtre, sur la même population que l’arbre ; les contributions viennent d’une décomposition de Shapley et non d’un simple écart d’un état à l’autre, seule la première restant additive quand les facteurs interagissent.
- **Tableau de bord.** Un rapport de direction avec les constats : réconciliation, arbre, segments principaux et réserves de population.
- **Contrôles.** Neuf tests : somme des facteurs plus résidu égale le delta nommé, identité avec le terme invité, chiffres d’affiche épinglés avec tolérances, verdict dans le palier injecté, et une régression qui échoue si la base de l’arbre est de nouveau polluée par les invités.

## Résultat

- **Réconciliation (novembre contre octobre) :** nommé 1 039 318,79 £ → 691 747,28 £ (−347 571,51 £) ; invités 115 660,51 £ → 347 678,95 £ (+232 018,44 £) ; total 1 154 979,30 £ → 1 039 426,23 £ (−115 553,07 £, −10,0 %). Les deux identités tiennent à la précision du flottant : résidu **0,00 £**.
- **Arbre sur la population nommée :** utilisateurs **+58 313,86 £**, commandes par utilisateur **+24 719,26 £**, panier **−430 402,20 £**, résidu au point milieu **−202,43 £** (0,06 % de la baisse nommée).
- **Panier :** 538,79 £ → 326,14 £ (−39,5 %) — l’injection a retiré les plus grosses factures, l’effondrement du panier est la signature de la cause.
- **Cause racine :** Royaume-Uni, décile 1, **−195 218,25 £**, soit **56,2 %** de la baisse nommée et 36,9 % de celle de l’univers des déciles.
- **Attribution complète, reste nul :** univers des déciles −529 190,59 £ + clients dont le premier achat tombe dans la fenêtre +181 619,08 £ + invités +232 018,44 £ = **−115 553,07 £**. La vue par déciles ne peut pas voir les deux derniers groupes : ils sont désormais des termes explicites, pas un écart « inexpliqué ».
## Limites

Les données sont réelles, mais la baisse est **injectée** et amorcée : le cas teste la justesse de la méthode, pas la reproduction d’un incident réel. Une tranche par déciles ne voit par construction ni les invités ni les clients dont le premier achat tombe dans la fenêtre — les deux sont portés en termes, donc le total se réconcilie alors que la vue « par cause » reste incomplète dans un seul tableau. Les contributions de Shapley sont additives sur la population choisie ; les porter à la base complète sans les termes n’est pas valide. Le résidu de −202,43 £ (0,06 %) est une propriété d’une décomposition au point, pas une erreur : il est rapporté et couvert par un test à tolérance.

## Documentation

Version française courte : l’étude complète (mesures, code, limites) est dans la [version anglaise](https://nikitaboyarkin.github.io/en/projects/gmv-drop-rca/).

- `PRD.md` — énoncé du problème et critères d’acceptation, à la racine du projet.
- `uv run pytest` — 9 tests, dont la réconciliation et le contrôle du palier de vérité.
