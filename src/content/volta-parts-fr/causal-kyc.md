---
title: "Volta — Validation causale du KYC (DiD)"
description: "Les différences en différences donnent un effet causal du correctif KYC sur la rétention M3 : +9,09 pp (IC 95 % [+6,21, +11,96]), tendances plates, placebo ≈ 0, |SMD| max 0,157 < 0,2."
star:
  situation: "Le correctif KYC a coïncidé avec une meilleure rétention, mais un test t avant et après reste une corrélation : il ignore la tendance commune"
  task: "Assumer le passage de la corrélation à une estimation causale par différences en différences, contre un flux que le correctif n’a pas touché"
  action: "Traité — KYC in-app, comparaison — KYC partenaire ; pré et post naïf, DiD, DiD ajusté sur covariables ; tendances parallèles, placebo, seuil SMD"
  result: "Rétention M3 : ATT DiD +9,09 pp (IC 95 % [+6,21, +11,96]) ; activation naïf +6,29 pp contre DiD +4,92 pp"
part: causal-kyc
order: 23
layer: causal
impact:
  - "Rétention M3 : ATT DiD +9,09 pp (IC 95 % [+6,21, +11,96]), p<0,001"
  - "Le pré et post naïf gonfle l’activation : +6,29 pp contre DiD +4,92 pp"
  - "Diagnostics passés : tendances préalables p=0,29 à 0,70 ; placebo ≈ 0 ; |SMD| max 0,157"
tools:
  - "Python"
  - "pandas / NumPy"
  - "SciPy / Statsmodels"
  - "scikit-learn"
  - "Matplotlib / Seaborn"
  - "uv + ruff"
charts:
  - "causal-naive-vs-did"
  - "causal-recovery"
github: https://github.com/NikitaBoyarkin/case-causal-kyc
---

# Volta — Validation causale du KYC (DiD)

## Situation

Le projet 3 a montré que le correctif KYC coïncidait avec une meilleure rétention, mais un test t de Welch avant et après reste une corrélation, pas une estimation causale : il ignore la tendance mensuelle commune. Ce projet teste la même affirmation par un design de différences en différences contre un flux que le correctif n’a pas touché.

## Tâche

J’ai assumé de transformer la lecture du correctif KYC d’une corrélation en une estimation causale, en construisant une comparaison avec un flux que le correctif n’a pas touché.

## Actions

Le design compare un flux que le correctif a modifié avec un flux qu’il n’a pas touché — c’est ce qui tient lieu d’expérience. Voici les données, les estimations et les diagnostics qui testent si l’estimation est causale et non simplement corrélationnelle.

- Design : traité — KYC in-app (soumis à la barre de progression), comparaison — KYC partenaire (assisté par un agent ; le correctif ne s’applique pas), césure 2024-09.
- N = 84 000 (50 400 traités / 33 600 comparés), 24 cohortes d’inscription (2023-01 à 2024-12).
- Estimations : pré et post naïf, DiD 2×2, et DiD ajusté sur covariables (âge, appareil, activité antérieure) avec erreurs standard groupées par cohorte.
- Diagnostics : tendances parallèles (pente de l’écart en période pré), placebo sur une fausse césure en 2024-01, équilibre des covariables (SMD), recouvrement des scores de propension.
- Les données sont synthétiques : le générateur injecte un ATT connu (+5,7 / +8,5 / +9,0 pp), c’est donc une démonstration de méthode — l’estimateur doit retrouver l’effet.

**Pourquoi ainsi.** Des données synthétiques avec un effet planté servent à tester la méthode : si l’estimateur retrouve une grandeur connue, on peut lui faire confiance sur des données observationnelles réelles, où la vérité est inconnue.

**Choix de l’estimateur.** J’ai retenu un DiD ajusté sur covariables parce qu’il tolère une composition différente des deux flux et réduit la sensibilité à un déséquilibre aléatoire des caractéristiques ; j’ai groupé les erreurs standard par cohorte d’inscription, sinon la corrélation à l’intérieur d’une cohorte surestimerait la précision.

## Résultat

L’estimateur a retrouvé l’effet planté et les diagnostics passent — l’écart peut donc se lire comme causal.

- **Rétention M3 : ATT DiD +9,09 pp** (IC 95 % [+6,21, +11,96], p<0,001) — l’estimation causale rejoint le projet 3 (+9,2 pp).
- **Activation : naïf +6,29 pp → DiD +4,92 pp** (IC 95 % [+4,07, +5,77]) — le pré et post surestime l’effet parce qu’il ne retire pas la tendance commune.
- Rétention M1 : DiD +7,49 pp (IC 95 % [+5,92, +9,05]).
- Diagnostics passés : tendances préalables plates (p = 0,70 / 0,36 / 0,29), placebo ≈ 0 (chaque IC couvre 0), |SMD| max = 0,157 < 0,2.
- Récupération : 3 IC à 95 % sur 3 couvrent l’effet injecté — l’estimateur retrouve la vérité.

## Recommandations

- Séparer les preuves : l’A/B randomisé (+5,72 pp) porte la décision de livraison ; le DiD valide causalement les affirmations observationnelles (rétention).
- Étiqueter les chiffres pré et post comme corrélation : activation naïf +6,29 pp contre DiD +4,92 pp — le pré et post surestime.
- Garder le seuil de diagnostics (tendances parallèles, placebo, SMD < 0,2) avant de publier toute affirmation causale.

## Documentation

- [GitHub → case-causal-kyc](https://github.com/NikitaBoyarkin/case-causal-kyc)
