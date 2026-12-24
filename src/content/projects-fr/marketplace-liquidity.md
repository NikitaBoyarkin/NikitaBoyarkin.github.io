---
title: Liquidité d’un site de petites annonces — audit de mesurabilité
description: "Un marché synthétique avec corrigé planté : l’indicateur de vente se trompe de 21,4 %, une correction EM ramène chaque catégorie sous 3 pp, la visibilité payante échoue au témoin."
star:
  situation: "La plateforme ne voit jamais la vente : elle se conclut hors plateforme, donc la liquidité se compte sur la déclaration du vendeur et non sur une transaction réelle"
  task: "Mesurer de combien l’indicateur s’écarte de la vérité plantée par catégorie, et tester si une décision de visibilité payante survit à cette correction"
  action: "Un journal synthétique de 6 000 annonces et 40 000 sessions avec corrigé planté, un mélange vendu/non vendu estimé par EM sur signaux observables, une correction par catégorie et un test témoin randomisé avec garde-fous"
  result: "L’indicateur lit 0,2413 contre une vérité de 0,3070, soit une erreur de −0,0657 (−21,4 %) ; après correction la pire catégorie se trompe de 1,61 pp, et la visibilité payante donne −2,47 % de contacts par session à p = 0,308"
track: analytics
dataset: synthetic
hero: images/marketplace-liquidity.svg
ogImage: /images/og/marketplace-liquidity.png
impact:
  - "Indicateur contre vérité : 0,2413 contre 0,3070, soit −0,0657 (−21,4 %) sur une cohorte de 1 956 annonces"
  - "Après correction EM, la pire catégorie se trompe de 1,61 pp ; les cinq restent dans la tolérance de 3 pp"
  - "La lecture naïve de la visibilité payante affiche +113 % de contacts, mais c’est de la sélection : le test témoin donne −2,47 % par session à p = 0,308"
  - "Garde-fous : les emplacements payants déplacent des contacts organiques (−10,9 %) et leurs réponses convertissent moins (56,6 % contre 64,4 %)"
  - "61 tests : récupération de la vérité, sensibilité au séparateur, assertion qui doit échouer sur l’estimateur naïf, et interdiction AST de lire le corrigé"
tools:
  - Python
  - pandas
  - DuckDB
  - SciPy
  - SQL
  - pytest
  - uv + ruff
date: 2026-11-01
updated: 2026-11-01
github: https://github.com/NikitaBoyarkin/marketplace-liquidity-lab
bet: "L’indicateur de liquidité n’est pas biaisé uniformément : si l’erreur diffère par catégorie, une correction globale ne sert à rien, et la visibilité payante semblera gagner précisément là où le vendeur déclare mal."
failureBar: "La correction n’est acceptée que si les cinq catégories tombent à 3 pp de la vérité, et les modules d’analyse ne peuvent physiquement pas lire le corrigé — vérifié par un test AST, pas par discipline."
retro: "L’hypothèse a tenu sur le biais et échoué sur le bénéfice : le +113 % naïf était de la sélection, et le test témoin donne une estimation ponctuelle négative avec zéro dans l’intervalle."
related:
  - /projects/serp-rank/
  - /projects/rfm/
---

## Situation

Un site de petites annonces où la transaction se conclut hors plateforme. La plateforme journalise recherches, impressions, vues, contacts et retraits — jamais la vente. La liquidité se compte sur la déclaration du vendeur : `removal_reason == "sold"`.

L’indicateur paraît raisonnable jusqu’à ce qu’on le vérifie : un vendeur peut retirer une annonce à cause du prix, d’un concurrent ou d’un changement d’avis, et la métrique enregistre une vente. La question n’est pas de savoir si l’indicateur est faux, mais **de combien** et **si l’erreur est la même** d’une catégorie à l’autre.

## Tâche

Mesurer l’écart entre l’indicateur et la vérité plantée par catégorie, et tester si une décision de visibilité payante survit à cette correction.

## Actions

- **Base synthétique avec corrigé.** 6 000 annonces et 40 000 sessions de recherche sur 90 jours, 6 régions × 5 catégories, graine 42. La réponse — la vente latente — est écrite dans `_truth/ground_truth.json` et **inaccessible** à l’analyse : un test AST (`test_no_truth_leak.py`) interdit statiquement aux modules d’analyse d’importer ou d’ouvrir ce fichier.
- **Indicateur contre vérité.** `removal_reason == "sold"` comparé à la vérité latente sur la cohorte de 1 956 annonces publiées les 30 premiers jours : 0,2413 contre 0,3070, soit −0,0657, ou −21,4 % en relatif.
- **Correction.** Le signal de réponse observé est décomposé en deux composantes, vendu et non vendu, et le mélange est ajusté par EM sur les signaux de réponse et de délai. La correction est par catégorie, pas une constante : l’erreur de l’indicateur diffère entre elles.
- **Éprouver la correction.** Récupération de la vérité notée sur un segment tenu à part contre une tolérance de 3 pp, plus un test de sensibilité : retirer le séparateur `SOLD_REPLY_LAG_MAX = 4.5` ou déplacer la coupure à 2 jours doit casser la récupération — sinon le test ne prouve rien.
- **Visibilité payante.** Boost aléatoire dans la catégorie sur 10 % des annonces, contraste contre le témoin sur les contacts par session, garde-fous mesurés séparément : contacts organiques et taux de réponse.
- **Contrôles.** 61 tests : récupération de la vérité, sensibilité au séparateur, assertion qui doit échouer sur l’estimateur naïf, absence de fuite du corrigé, idempotence du générateur.

## Résultat

- **Erreur de l’indicateur :** 0,2413 contre 0,3070, soit **−0,0657** (**−21,4 %**) sur 1 956 annonces.
- **Après correction :** la pire catégorie se trompe de **1,61 pp** ; les cinq restent dans la tolérance de 3 pp.
- **Visibilité naïve :** 0,4702 → 1,0027 contact par annonce, **+113 %** — de la sélection, pas un effet.
- **Contraste causal :** **−0,0116** contact par session (**−2,47 %**), Welch p = 0,308, intervalle (−0,0346 ; 0,0084) : zéro n’est pas exclu.
- **Garde-fous :** contacts organiques **−10,9 %**, taux de réponse **56,6 %** contre 64,4 % pour les annonces non payantes.
- **Contrôle négatif :** l’estimateur naïf doit « s’améliorer », sinon le test échoue.

## Limites

Les données sont synthétiques : c’est une preuve sur un mécanisme de mesure, pas sur Avito. Le générateur définit un monde où le mélange est récupérable, donc la correction vérifie une spécification plutôt qu’une validation contre une source indépendante. La récupération dépend de l’adéquation du séparateur au générateur : sans lui la pire erreur monte à 12,1 pp, et à une coupure de 2 jours à 15,82 pp. Le signe de l’effet causal est suggestif et non stable : l’intervalle est large parce que les sessions sont traitées comme indépendantes alors que les acheteurs reviennent. Une graine, une fenêtre, aucune validation par annonce ni sensibilité à la longueur de fenêtre.

## Documentation

Version française courte : l’étude complète (mesures, code, limites) est dans la [version anglaise](https://nikitaboyarkin.github.io/en/projects/marketplace-liquidity/).

- [GitHub → marketplace-liquidity-lab](https://github.com/NikitaBoyarkin/marketplace-liquidity-lab)
- `docs/preregistration.md` — signes du biais par catégorie, fixés avant l’exécution.
