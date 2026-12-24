---
title: "CatBoost contre LightGBM — comparatif sur uplift, churn et conversion"
description: "La promotion de masse perd 29,5 k ₽ pour 10 000 contacts ; cibler le décile d’uplift le plus haut rapporte +59,5 k ₽ avec CatBoost et +12,9 k ₽ avec LightGBM."
star:
  situation: "L’affirmation que CatBoost gagne sur les variables catégorielles se vérifie sur une graine et sans effet connu : l’avantage de la bibliothèque et l’avantage du ciblage se confondent"
  task: "Comparer CatBoost et LightGBM sur des données de forme produit, et séparer l’avantage de la bibliothèque de celui de la modélisation uplift et du prix des contraintes"
  action: "Deux générateurs synthétiques à coefficients connus, apprenants S et T de scikit-uplift, Qini avec bootstrap apparié, argent calculé depuis le panier et le coût du contact, SHAP issu du modèle, chaque cellule du README épinglée par un test"
  result: "Cibler le décile supérieur rapporte +59,5 k ₽ pour 10 000 contacts contre −29,5 k ₽ en promotion de masse, et l’écart de Qini de +0,0137 entre CatBoost et LightGBM ne se referme pas dans le bootstrap"
track: experiments
dataset: synthetic
hero: images/catboost-bakeoff.svg
ogImage: /images/og/catboost-bakeoff.png
proof:
  - value: "+59.5k ₽"
    label: "Profit du S-learner CatBoost pour 10 000 contacts, contre −29,5 k ₽ en promotion de masse"
    kind: measured
  - value: "+0.0137 Qini"
    label: "CatBoost contre LightGBM, bootstrap à 95 % [+0,0080 ; +0,0205], part de rééchantillonnages positifs 1,00"
    kind: measured
  - value: "0.00001 AUC"
    label: "le prix des contraintes monotones dans le modèle de churn — la qualité tient, l’explication devient défendable"
    kind: derived
impact:
  - "La promotion de masse perd de l’argent : −29,5 k ₽ pour 10 000 contacts, à un ATE observé de 7,9 % et un coût de contact de 10 ₽"
  - "Ciblage sur le décile d’uplift supérieur : S-learner CatBoost +59,5 k ₽, oracle +48,0 k ₽, LightGBM +12,9 k ₽"
  - "Qini : S-learner CatBoost 0,055, T-learner 0,053, LightGBM 0,040 ; l’écart CatBoost–LightGBM vaut +0,0137 [+0,0080 ; +0,0205]"
  - "S-learner contre T-learner : +0,0012 [−0,0014 ; +0,0035], 81 % de rééchantillonnages positifs — un écart dans le bruit, énoncé comme tel"
  - "Churn : ROC-AUC 0,8346 pour CatBoost contre 0,8114 pour LightGBM ; les contraintes monotones coûtent 0,00001 d’AUC, des codes entiers au lieu de cat_features coûtent 0,0033"
  - "26 tests vérifient chaque cellule des tableaux du README contre reference/metrics_reference.json — changer le modèle sans réépingler un chiffre fait passer la suite au rouge"
tools:
  - Python
  - CatBoost
  - LightGBM
  - scikit-uplift
  - pandas
  - SHAP
  - pytest
  - uv + ruff
date: 2026-11-30
updated: 2026-11-30
github: https://github.com/NikitaBoyarkin/catboost-bakeoff
bet: "La promotion de masse perd de l’argent non parce que l’effet est absent, mais parce que l’effet moyen passe sous le coût d’un contact : seul un ciblage sur un effet hétérogène rapporte."
failureBar: "Un verdict sur la bibliothèque n’est accepté que comme différence appariée avec intervalle : si le bootstrap couvre zéro, l’écart est déclaré bruit — ce qui est exactement arrivé au S-learner contre le T-learner."
retro: "L’hypothèse que CatBoost gagne sur les catégorielles à forte cardinalité a tenu sur le churn (+0,0232 d’AUC) et sur l’uplift (+0,0137 de Qini), mais elle n’est pas devenue « CatBoost gagne toujours » : en vitesse LightGBM est trois fois plus rapide, et sur fit-trek l’avantage de la bibliothèque se noie dans 190 positifs."
related:
  - /projects/causal/
  - /projects/crm-experiment-lab/
  - /projects/churn/
  - /projects/ml/
---

## Situation

L’affirmation que CatBoost bat LightGBM sur les variables catégorielles se répète en entretien, mais rien ne permet de la vérifier sur sa propre pile : un jeu réel ignore le vrai effet, et une comparaison sur une seule graine ne prouve rien, un avantage réel et un découpage chanceux se ressemblant. Deux questions du produit se posent par-dessus : à qui envoyer la promotion, et qu’est-ce qui pilote réellement le churn.

## Tâche

Comparer CatBoost et LightGBM sur des données de forme produit, et séparer trois effets que l’on mélange d’habitude en une seule conclusion : le gain du traitement natif des catégorielles, le gain de la modélisation uplift face à la promotion de masse, et le prix des contraintes.

## Actions

- **Données à vérité connue.** `src/dgp.py` : essai randomisé sur 160 000 clients, effet hétérogène et chiens qui dorment — dans les segments loyaux l’effet est négatif, donc effet moyen et ciblage divergent. `src/churn_dgp.py` : churn sur 60 000 clients, facteurs monotones, intercepts aléatoires pour 300 villes et 120 campagnes. Les vrais `p0`, `p1` et `tau` sont stockés à part et n’entrent jamais en apprentissage. Graine unique, 42.
- **Uplift.** `SoloModel` et `TwoModels` de `scikit-uplift` sur CatBoost et LightGBM, Qini et uplift@10 % sur un jeu de test où les deux bras sont visibles, argent calculé en `uplift@10 % × 10 000 × panier − 10 ₽ × 10 000`.
- **Churn.** Quatre variantes sur un même découpage : `cat_features`, le même avec contraintes monotones, le même en codes entiers, LightGBM avec le type `category` ; SHAP vient du modèle lui-même, donc l’explication décrit l’objet mis en production.
- **Troisième jeu.** Conversion essai → abonnement sur `fit-trek`, 999 utilisateurs, variables calculées avant l’essai : une vérification de méthode sur des données non utilisées pour le réglage.
- **Épinglage.** 26 tests vérifient chaque cellule du README contre `reference/metrics_reference.json`.

## Résultat

**Uplift.** ATE observé 7,9 % contre 6,9 % en vérité. À 10 ₽ le contact et 89,5 ₽ de panier, la promotion de masse renvoie **−29,5 k ₽** pour 10 000 contacts ; le décile supérieur rapporte **+59,5 k ₽** avec le S-learner CatBoost (Qini 0,055), +35,0 k ₽ avec le T-learner, +12,9 k ₽ avec LightGBM, +48,0 k ₽ pour l’oracle au vrai `tau`.

**CatBoost contre LightGBM.** Bootstrap apparié sur le Qini : **+0,0137 [+0,0080 ; +0,0205]**, 1,00 de rééchantillonnages positifs — l’écart est réel. **S-learner contre T-learner :** +0,0012 [−0,0014 ; +0,0035], 81 % de positifs, l’intervalle couvre zéro : l’avantage apparent est un décile chanceux, et le défaut se choisit sur la simplicité.

**Churn.** Base 36,9 %. ROC-AUC : CatBoost avec `cat_features` **0,8346**, avec contraintes monotones 0,8346, en codes entiers 0,8313, LightGBM 0,8114. Prix des décisions en ΔROC-AUC : contraintes monotones **0,00001** — gratuit, et « plus de jours silencieux → plus de risque » devient défendable ; codes entiers **0,0033**, faible, mais le sens s’en va car l’arbre découpe sur `city_137 > city_082` ; CatBoost **0,0232** d’avance. Le top 5 SHAP retrouve le générateur, et non un artefact de découpage.

## Limites

Données synthétiques : les coefficients sont choisis, donc « CatBoost est meilleur » vaut pour ce schéma. Une seule graine : les intervalles couvrent l’incertitude de test, pas celle du générateur. Un découpage 50/50 est une simplification, un CRM réel étant plus proche de 90/10. Le profit est calculé depuis l’ATE observé et doit être confirmé par une expérience tenue à part. `fit-trek` a été produit par un script : contrôle de méthode, pas validation externe.

## Documentation

Version française courte : l’étude complète (mesures, code, limites) est dans la [version anglaise](https://nikitaboyarkin.github.io/en/projects/catboost-bakeoff/).

- [GitHub → catboost-bakeoff](https://github.com/NikitaBoyarkin/catboost-bakeoff)
- `reference/metrics_reference.json` — la référence à laquelle chaque chiffre du README est épinglé.
