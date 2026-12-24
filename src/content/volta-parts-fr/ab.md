---
title: "Volta — A/B sur la barre de progression du KYC"
description: "Une barre de progression au KYC gagne +5,72 pp (Z=5,82, p<0,0001) face à un MDE de +5 pp. CUPED, test AA et Bonferroni protègent la conclusion ; +208,5 k€ sur 12 mois."
star:
  situation: "Valider le constat de l’entonnoir : un instantané n’est pas une preuve, l’hypothèse de la barre de progression a donc été testée comme expérience"
  task: "Assumer la justesse de l’expérience : concevoir le test, l’exécuter et protéger la conclusion des pièges statistiques"
  action: "Taille d’échantillon pour le MDE, contrôle SRM, IC bootstrap, CUPED avec covariable sessions, test AA et Bonferroni"
  result: "Conversion KYC 55,8 % → 61,5 % : +5,72 pp à p<0,0001, au-dessus du MDE ; gate passé, +208,5 k€ sur 12 mois"
part: ab
order: 2
layer: core
impact:
  - "+5,72 pp de conversion KYC (Z=5,82, p<0,0001), au-dessus du MDE"
  - "Gate de ship : significativité ∧ lift ≥ MDE ∧ pas de SRM → ship"
  - "+208,5 k€ sur 12 mois, ROI 13,9× sur 15 k€ de dev (retour en 5,6 mois)"
tools:
  - "Python"
  - "pandas / NumPy"
  - "SciPy / Statsmodels"
  - "scikit-learn"
  - "Matplotlib / Seaborn"
  - "uv + ruff"
charts:
  - "kyc-ab-conversion"
  - "ab-power-curve"
github: https://github.com/NikitaBoyarkin/case-ab
---

# Volta — A/B sur la barre de progression du KYC

## Situation

Valider le constat de l’entonnoir : un instantané n’est pas une preuve, donc l’hypothèse (découper le KYC en étapes avec une barre de progression) a été testée comme une expérience.

## Tâche

J’ai assumé la justesse de l’expérience : concevoir le test d’hypothèse, l’exécuter et protéger la conclusion des pièges statistiques.

## Actions

Le projet est construit comme une expérience complète, pas comme la comparaison de deux instantanés : j’ai figé le design et la métrique de décision d’abord, vérifié la répartition, puis estimé l’effet et sa robustesse.

- **Design.** Métrique principale (conversion de l’étape KYC), hypothèse et effet minimal détectable fixés, puis dimensionnement de chaque bras sur cet effet.
- **Hygiène de répartition.** Contrôle du SRM (p=1,00) pour confirmer que le trafic a été divisé sans biais systématique, et comparaison des distributions de covariables avant le test.
- **Estimation de l’effet.** Comparaison des proportions des groupes et intervalle de confiance bootstrap sur le lift.
- **CUPED** avec « sessions avant le test » comme covariable (θ calculé sur le contrôle seul) — réduit la variance sans biaiser l’estimation.
- **Test AA** sous H₀ (erreur de type I = 0,050) et correction de comparaisons multiples (Bonferroni/Holm/BH) pour les découpes par segment.
- **Sensibilité et segments.** Lecture du comportement au niveau du MDE plutôt que d’une puissance post-hoc, et lecture séparée des segments pour distinguer un effet réel du bruit de comparaisons multiples.
- **Outillage.** Python et pandas/NumPy pour préparer les données, SciPy/Statsmodels pour les tests, scikit-learn pour les covariables, Matplotlib/Seaborn pour les graphiques ; les runs sont reproductibles via uv + ruff.

## Résultat

- Contrôle **55,8 %** → traitement **61,5 %** : **+5,72 pp**, IC 95 % [+3,78 %, +7,66 %], p<0,0001 — au-dessus du MDE de +5 pp.
- Pas de SRM ; covariables équilibrées en descriptif (tableaux croisés par device / age_group / canal) — le script ne calcule pas de test SMD formel.
- 6 segments sur 11 significatifs naïvement, 4 sur 11 après Bonferroni.
- Gate passé → déploiement de la barre de progression à 100 % ; impact business **+208,5 k€ sur 12 mois** (ROI 13,9×, retour en 5,6 mois).

## Recommandations

- Déployer la barre de progression à 100 % — le gate est passé.
- Garder le gate à trois conditions : il protège des changements statistiquement significatifs mais sans effet business.
- Retester chaque effet de segment individuellement après Bonferroni.

## Documentation

- [GitHub → case-ab](https://github.com/NikitaBoyarkin/case-ab)
