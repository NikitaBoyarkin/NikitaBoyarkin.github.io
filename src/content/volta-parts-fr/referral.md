---
title: "Volta — Parrainage par segment"
description: "Entonnoir de parrainage par segment JTBD : ancre 29,6 % contre Digital Newcomers 45+ 4,8 % et familles 8,6 %. L’écart s’ouvre à l’acceptation, pas au KYC."
star:
  situation: "Le parrainage est le meilleur canal de l’entonnoir : reste à tester s’il tient hors du segment ancre"
  task: "Assumer la vérification que la force du canal tient hors de l’ancre, et la règle de ne pas le passer à l’échelle à l’aveugle"
  action: "Entonnoir de parrainage par segment JTBD, chi² segment × statut, test z de deux proportions, effet du canal dans les segments en creux"
  result: "Ancre 29,6 % contre 4,8 % pour les 45+ et 8,6 % pour les familles ; l’écart s’ouvre à l’acceptation (78 % contre 26 % et 40 %), in-app 20,6 % contre lien 14,3 %"
part: referral
order: 17
layer: market-jobs
impact:
  - "Ancre 29,6 % contre 4,8 % pour les 45+ et 8,6 % pour les familles"
  - "Écart à l’acceptation (78 % contre 26 % et 40 %)"
  - "chi² p<0,001 ; z ancre contre segments en creux = 43,3"
tools:
  - "Python"
  - "pandas / NumPy"
  - "SciPy / Statsmodels"
  - "scikit-learn"
  - "Matplotlib / Seaborn"
  - "uv + ruff"
charts:
  - "referral-conversion-by-segment"
github: https://github.com/NikitaBoyarkin/case-referral
---

# Volta — Parrainage par segment

## Situation

Le parrainage est le meilleur canal de l’entonnoir. Nous testons s’il tient au-delà de l’ancre.

## Tâche

J’ai assumé la vérification que la force du canal tient hors de l’ancre, et la règle de ne pas le passer à l’échelle à l’aveugle.

## Actions

J’ai décomposé le parrainage par étape d’entonnoir et par segment pour voir exactement où la force du canal se perd hors de l’ancre.

- **Entonnoir.** Entonnoir de parrainage (envoyé → accepté → KYC → première transaction) construit séparément pour chaque segment JTBD.
- **Test de différence.** Segments comparés par un chi-deux sur la table « segment × statut » et un test z de deux proportions (ancre contre segments en creux).
- **Point de rupture.** Localisation de l’étape où l’écart s’ouvre, au lieu de s’arrêter à la conversion de bout en bout.
- **Canal.** Effet de la méthode d’invitation sur la conversion, à l’intérieur des segments en creux.
- **Verdict d’échelle.** Consignation du fait que le budget ne peut pas être monté sans incitations par segment.
- **Outillage.** Python et pandas/NumPy pour l’entonnoir, SciPy/Statsmodels pour les tests, Matplotlib/Seaborn pour le graphique de conversion par segment.

## Résultat

- **Ancre 29,6 %** contre **45+ 4,8 %** et **familles 8,6 %** (chi² p<0,001, z=43,3).
- L’écart s’ouvre à l’**acceptation** (78 % contre 26 % et 40 %), pas au KYC.
- In-app 20,6 % contre lien 14,3 % au global, mais à l’intérieur des segments en creux on reste très loin de l’ancre.

## Recommandations

- Ne pas monter le budget parrainage à l’aveugle.
- D’abord des incitations par segment (assistance pour les 45+, cashback pour les familles), ensuite étendre le parrainage.
- Retravailler la proposition de valeur du parrainage pour les segments en creux.

## Documentation

- [GitHub → case-referral](https://github.com/NikitaBoyarkin/case-referral)
