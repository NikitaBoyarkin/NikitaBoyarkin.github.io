---
title: "Volta — Prédiction du churn"
description: "Random Forest gagne +0,03 de ROC-AUC sur la régression logistique ; le premier moteur du churn est le taux d’erreur appareil (23,7 %), pas le solde ni l’activité."
star:
  situation: "Le churn était traité comme un problème marketing, alors que le levier de rétention devait être choisi dans les données"
  task: "Assumer le choix du levier de rétention à partir des données, et non d’une intuition marketing"
  action: "Régression logistique contre Random Forest, ROC-AUC et importance des variables, résumé SHAP et décomposition locale d’une prédiction"
  result: "Random Forest gagne +0,03 de ROC-AUC sur la LR ; premier moteur : taux d’erreur appareil 23,7 %, puis usage_frequency 18,7 % et days_since_last_activity 16,5 %"
part: churn
order: 5
layer: extended
impact:
  - "RF +0,03 de ROC-AUC sur la LR"
  - "Premier moteur — device_error_rate (23,7 %)"
  - "SHAP pour interpréter une prédiction locale"
tools:
  - "Python"
  - "pandas / NumPy"
  - "SciPy / Statsmodels"
  - "scikit-learn"
  - "Matplotlib / Seaborn"
  - "uv + ruff"
charts:
  - "churn-feature-importance"
  - "churn-roc-curves"
  - "churn-shap-importance"
github: https://github.com/NikitaBoyarkin/case-churn
---

# Volta — Prédiction du churn

## Situation

Le churn n’est pas seulement un problème marketing : il faut savoir ce qui provoque réellement le départ pour choisir un levier.

## Tâche

J’ai assumé le choix du levier de rétention à partir des données, et non d’une intuition marketing.

## Actions

J’ai traité le churn comme un problème de sélection de levier : d’abord comparer les modèles, ensuite regarder quelles variables déplacent réellement le risque, et seulement après comprendre pourquoi un utilisateur donné tombe en zone de risque.

- **Comparaison de modèles.** Régression logistique entraînée comme base interprétable et Random Forest comme modèle souple, comparés par ROC-AUC pour voir si la complexité ajoutée se paie.
- **Importance des variables.** Moteurs classés par importance, pour voir ce qui passe devant le solde et l’activité.
- **Résumé SHAP.** Calcul du |SHAP| moyen par variable — un classement global stable des moteurs, pas seulement l’importance interne du modèle.
- **Décomposition locale.** Pour un utilisateur, prédiction décomposée en contributions de variables afin d’expliquer le risque point par point.
- **Outillage.** Python et pandas/NumPy pour préparer les données, scikit-learn pour les modèles et le ROC-AUC, SHAP pour les décompositions, Matplotlib/Seaborn pour les graphiques.

### Local SHAP

<img src="/images/volta/churn_shap_local.png" alt="Décomposition SHAP d’une prédiction" width="1464" height="842" loading="lazy" decoding="async" />

*Pourquoi un utilisateur précis est à risque élevé : la contribution de chaque variable.*

## Résultat

- Random Forest gagne **+0,03 de ROC-AUC** sur la LR — un gain modeste mais robuste.
- Premier moteur : le **taux d’erreur appareil (23,7 %)**, puis usage_frequency (18,7 %) et days_since_last_activity (16,5 %).
- Le solde et l’activité passent après la fiabilité du produit.

## Recommandations

- Orienter la prévention du churn vers la fiabilité produit et le support, pas seulement vers les offres.
- Utiliser SHAP pour un scoring ciblé du risque.
- Surveiller le taux d’erreur appareil comme métrique garde-fou de rétention.

## Documentation

- [GitHub → case-churn](https://github.com/NikitaBoyarkin/case-churn)
