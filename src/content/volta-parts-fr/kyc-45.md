---
title: "Volta — Analyse approfondie du KYC pour les 45+"
description: "A/B lu par âge en HTE : +11,0 pp pour les 35-44 et +5,3 pp pour les 18-24, mais +1,4 pp pour les 45+ (non significatif). Le parrainage convertit le mieux les 45+ — la friction est la confiance."
star:
  situation: "Le correctif KYC a relevé la conversion globale — reste à vérifier s’il ferme spécifiquement le segment senior"
  task: "Assumer la décomposition par segment et la règle que le gain global ne se vend pas comme un correctif pour les seniors"
  action: "HTE par tranche d’âge (test z de deux proportions), complétion du KYC par canal, chi-deux âge × complétion"
  result: "35-44 +11,0 pp (p<0,001), 45+ +1,4 pp (non significatif), 45+ en traitement 53,2 % contre 61,2 %"
part: kyc-45
order: 16
layer: market-jobs
impact:
  - "35-44 +11,0 pp (p<0,001) ; 45+ +1,4 pp (non significatif)"
  - "45+ en traitement 53,2 % contre 61,2 % pour les 25-34"
  - "Le parrainage convertit le mieux les 45+ (64,1 %)"
tools:
  - "Python"
  - "pandas / NumPy"
  - "SciPy / Statsmodels"
  - "scikit-learn"
  - "Matplotlib / Seaborn"
  - "uv + ruff"
charts:
  - "kyc-lift-by-age"
github: https://github.com/NikitaBoyarkin/case-kyc-45
---

# Volta — Analyse approfondie du KYC pour les 45+

## Situation

Le correctif KYC a relevé la conversion globale — mais ferme-t-il spécifiquement le segment senior, celui qui décrochait le plus de l’entonnoir.

## Tâche

J’ai assumé la décomposition par segment et la règle que le gain global ne doit pas être vendu comme un correctif pour les seniors.

## Actions

J’ai décomposé le gain global par tranche d’âge pour vérifier s’il fonctionne de la même façon pour tous — et si le gain de conversion masque un échec chez les utilisateurs seniors.

- **Découpe HTE.** Gain KYC calculé séparément par tranche d’âge et testé par un test z de deux proportions pour chacune.
- **Contrôle dans le traitement.** Confirmation que l’écart entre tranches d’âge persiste à l’intérieur du traitement, et pas seulement dans le contrôle.
- 45+ contre 25-34 : complétion du KYC par canal.
- **Chi-deux.** Association entre âge et complétion testée à l’intérieur du traitement par une table de contingence.
- **Canaux.** Comparaison de la façon dont les canaux d’acquisition terminent le KYC, et identification du canal qui réduit le mieux l’écart.
- **Portée.** Consignation du fait que le correctif d’UX seul ne ferme pas le segment senior — il n’est donc pas livré comme solution universelle.
- **Outillage.** Python et pandas/NumPy pour les découpes, SciPy/Statsmodels pour les tests, Matplotlib/Seaborn pour le graphique du gain par âge.

## Résultat

- **35-44 +11,0 pp** (p<0,001) et **18-24 +5,3 pp** (p<0,05) — significatifs ; **45+ +1,4 pp** (p=0,59, non significatif) — le correctif ne ferme pas les 45+.
- L’écart des 45+ persiste dans le traitement : **53,2 % contre 61,2 %** pour les 25-34 (chi² p<0,001).
- Le **parrainage (confiance)** convertit le mieux les 45+ (**64,1 %**), avec l’écart le plus faible (−2,4 pp contre −10,6 pp sur le site).

## Recommandations

- Ne pas livrer un correctif purement UX pour les 45+ — la barrière est la confiance.
- Voie séparée : activation assistée (visio ou KYC en agence) plus canal partenaire et parrainage.
- Tester l’économie de la voie de confiance (projet 18).

## Documentation

- [GitHub → case-kyc-45](https://github.com/NikitaBoyarkin/case-kyc-45)
