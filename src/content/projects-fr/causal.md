---
title: Causal et uplift — CUPED et effets individuels
description: "CUPED réduit l’erreur-type de 26 % — même puissance avec 5,5 k utilisateurs par bras au lieu de 10 k — et un seuil de rentabilité préenregistré de 0,05 n’envoie la campagne qu’aux nouveaux."
star:
  situation: "Un test de Student à deux échantillons ignore la période précédente : les expériences demandent plus de trafic que nécessaire et les offres de rétention partent à tous"
  task: "Implémenter CUPED et la modélisation uplift, et prouver qu’aucun des deux n’est biaisé là où la vraie réponse est connue d’avance"
  action: "CUPED sur une covariable de période précédente et apprenants T et S sur LightGBM, vérifiés contre la vérité terrain avec AUUC et QINI"
  result: "CUPED réduit l’erreur-type de 26 % (5,5 k utilisateurs par bras au lieu de 10 k) et un seuil de rentabilité préenregistré de 0,05 n’envoie la campagne qu’aux nouveaux utilisateurs"
track: experiments
hero: images/causal.svg
ogImage: /images/og/causal.png
impact:
  - CUPED conserve l’ATE (0,270 → 0,276) et réduit l’erreur-type d’environ 26 %
  - Même puissance avec environ 5,5 k utilisateurs par bras au lieu de 10 k (intervalle à 95 % resserré de 1,35 fois)
  - "Les modèles uplift retrouvent l’ordre des segments : les nouveaux répondent 6 à 7 fois plus que les revenants, contre un écart de référence d’environ 8 fois"
  - Implémenté de zéro sur LightGBM — aucune dépendance à causalml ou econml
  - "Règle d’envoi préenregistrée : seuil de rentabilité 0,05 — la campagne part vers les nouveaux seulement, pas vers les revenants"
tools:
  - Python
  - LightGBM
  - scikit-learn
  - pandas / NumPy
  - matplotlib
  - pytest
  - uv
github: https://github.com/NikitaBoyarkin/causal-uplift
updated: 2026-11-06
date: 2026-09-18
demo: demos/causal/index.html
diagram: "diagrams/causal-uplift.html"
diagramLabel: "Schéma de flux de données"
related:
  - /projects/ab/
  - /posts/churn-uplift-discount/
  - /projects/crm-experiment-lab/
  - /projects/promo/
  - /projects/catboost-bakeoff/
  - /glossary/correlation-causation/
---

## Situation

Un test de Student à deux échantillons ne répond qu’à « le traitement marche-t-il en moyenne » et ignore la période précédente. Les expériences demandent donc plus de trafic que nécessaire, et les offres de rétention partent à tout le monde alors qu’une partie seulement de l’audience réagit.

## Tâche

Faire lire à l’expérience l’effet moyen et qui réagit réellement : réduire la variance sans nouveau trafic, estimer l’effet individuel, confronter les deux à une exécution synthétique à vérité connue.

## Actions

Données synthétiques et déterministes (graine 42), 20 000 utilisateurs : `segment` (`new` 30 %, `returning` 70 %) porte l’effet hétérogène, `x_pre` est une covariable antérieure corrélée au résultat (ρ ≈ 0,67), `treatment` est tiré 50/50, `tau_true` garde la vérité terrain pour l’évaluation seule. CUPED corrige l’estimation par `x_pre` ; les apprenants T et S sont écrits de zéro sur LightGBM, sans `causalml` ni `econml`.

| Méthode | ATE | Erreur-type | Intervalle à 95 % |
|---|---|---|---|
| Naïve | 0,270 | 0,019 | [0,232 ; 0,308] |
| CUPED | 0,276 | 0,014 | [0,247 ; 0,304] |

| Modèle | AUUC | QINI | uplift à 20 % | corr(τ) |
|---|---|---|---|---|
| T-learner | 0,0043 | 0,0014 | 0,072 | 0,50 |
| S-learner | 0,0057 | 0,0029 | 0,041 | 0,66 |
| Aléatoire | 0,0037 | 0,0008 | 0,022 | −0,007 |

## Résultat

CUPED achète de la puissance gratuitement : aucune nouvelle conception d’expérience, seulement un meilleur estimateur sur des données déjà collectées, à condition qu’une covariable antérieure existe. L’estimation ponctuelle ne bouge pas (0,270 → 0,276, dans le bruit), l’erreur-type baisse d’environ 26 % et l’intervalle se resserre de 1,35 fois : 10 k utilisateurs par bras deviennent 5,5 k.

À n = 6000, les métriques de courbe sont dominées par le bruit : le T-learner est à 0,81 σ de la référence nulle, le S-learner à 1,72 σ, et même l’oracle au vrai τ plafonne à 2,25 σ. Ce qui se reproduit, c’est l’ordre des segments : 0,110 contre 0,013 en vérité, 0,126 et 0,018 pour le T-learner, 0,120 et 0,019 pour le S — les nouveaux réagissent 6,3 à 6,8 fois plus (écart de référence 8,4 fois). Le seuil de rentabilité préenregistré de 0,05 n’envoie donc la campagne qu’aux `new`.

## Limites

Le τ latent vaut 0,60 (nouveaux) et 0,08 (revenants), mais l’uplift de conversion est d’environ 0,11 / 0,01, parce que la sigmoïde à conversion de base élevée (~71 %) amortit les grands effets latents : comparer un uplift binaire prédit au τ latent serait une erreur d’échelle, d’où la corrélation de rang et la récupération empirique par segment.

Sur des données réelles, l’ITE ne s’observe jamais ; des données synthétiques à effet hétérogène vrai sont la seule raison pour laquelle la récupération est vérifiable. C’est le problème fondamental de l’inférence causale, pas un défaut de la méthode.

## Documentation

Version française courte : l’étude complète (mesures, code, limites) est dans la [version anglaise](https://nikitaboyarkin.github.io/en/projects/causal/).

- [GitHub → causal-uplift](https://github.com/NikitaBoyarkin/causal-uplift)
