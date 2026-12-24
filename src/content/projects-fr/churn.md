---
title: Prédiction du churn — modèle de rétention sans fuite
description: "Modèle de churn sans fuite : rappel@top-10 % 0,544 et lift 5,44 à 0,916 d’AUC sur un découpage chronologique — 1,75 seulement sur le sous-groupe à risque."
star:
  situation: "Un modèle de churn pour un produit par abonnement : un découpage aléatoire fait fuiter l’activité future dans l’apprentissage"
  task: "Noter le modèle pour que sa qualité hors ligne ne soit pas un artefact de fuite"
  action: "Variables calculées à la date d’instantané, cible d’inactivité future, découpage chronologique, décisions pilotées par le rappel@décile et le lift"
  result: "Les 10 % les plus risqués attrapent 54,4 % des partants à 5,44 de lift, mais seulement 1,75 sur le sous-groupe à risque : 69,7 % de la cohorte est par construction un négatif quasi certain"
track: analytics
hero: images/churn.svg
ogImage: /images/og/churn.png
impact:
  - Découpage chronologique en trois instantanés (apprentissage, validation, test) — aucune activité future ne fuit dans l’apprentissage
  - Cible de churn = fenêtre d’inactivité de 30 jours à venir, appliquée aux seuls utilisateurs récemment actifs
  - "Métrique de décision : rappel@top-10 % = 0,544, lift@top-10 % = 5,44"
  - Brier 0,063 pour LightGBM contre 0,062 pour une régression logistique bien ajustée — une égalité honnête, pas une victoire du boosting
  - "Le score devient une décision d’argent : coût de l’offre et valeur du client retenu fixent le plancher de probabilité sous lequel la campagne ne part pas"
tools:
  - Python
  - LightGBM
  - scikit-learn
  - pandas / NumPy
  - matplotlib
  - pytest
  - uv
github: https://github.com/NikitaBoyarkin/churn-prediction
updated: 2026-11-01
date: 2026-09-18
demo: demos/churn/index.html
diagram: "diagrams/churn-prediction.html"
diagramLabel: "Schéma de flux de données"
related:
  - /posts/churn-uplift-discount/
  - /projects/ml/
  - /posts/payment-failures-revenue/
faq:
  - question: "Pourquoi un découpage chronologique plutôt qu’aléatoire ?"
    answer: "Un découpage aléatoire fait fuiter l’activité future dans l’apprentissage : la qualité hors ligne devient un artefact de la fuite plutôt qu’un effet du signal."
  - question: "Comment la cible de churn est-elle définie ?"
    answer: "Comme une fenêtre d’inactivité de 30 jours à venir, appliquée aux seuls utilisateurs récemment actifs."
  - question: "Quelle est la qualité du modèle ?"
    answer: "ROC-AUC 0,916 : dans le décile le plus risqué, le modèle attrape 54,4 % des vrais partants à 5,44 de lift."
  - question: "Pourquoi le rappel plutôt que l’AUC seule comme métrique de décision ?"
    answer: "Une campagne de rétention travaille le haut de la liste de risque, donc la décision suit le rappel@top-10 % et le lift."
  - question: "Pourquoi regarder le Brier ?"
    answer: "Le Brier est sensible à la calibration : 0,063 pour LightGBM contre 0,062 pour une logistique bien ajustée — une égalité. Le 0,099 antérieur venait d’une référence déséquilibrée."
sources:
  - designing-machine-learning-systems
---

## Situation

La difficulté d’un modèle de churn pour un produit par abonnement n’est pas l’algorithme mais la discipline : les variables doivent être calculées à la date d’instantané, la cible doit être une fenêtre d’inactivité à venir, et le découpage doit être chronologique. Un découpage aléatoire place l’activité future d’un utilisateur en apprentissage et son passé en test : le modèle affiche un joli chiffre que la production ne livre jamais.

## Tâche

Obtenir un modèle de churn dont le score hors ligne survive au contact de la production : construire les variables à la date d’instantané, définir la cible comme une fenêtre future, et découper le temps sans le laisser entrer dans l’apprentissage.

## Actions

Données synthétiques et déterministes (graine 42) : 12 000 utilisateurs inscrits entre juin 2023 et janvier 2024, ancienneté pilotée par le canal, probabilité d’activité quotidienne pilotée par l’offre ; le taux de base d’instantané (0,174) est un artefact du mélange, pas une part de churn.

- **Variables à la date d’instantané** — récence, activité sur 7, 14 et 30 jours, ancienneté, tendance récente, sessions moyennes, plus `channel`, `device`, `country`, `plan`.
- **Cible sans fuite** — churn = aucune activité dans `[instantané, instantané+30 j]` pour un utilisateur actif sur les 30 jours précédents ; les utilisateurs morts depuis longtemps sont exclus plutôt qu’étiquetés.
- **Découpage chronologique** — apprentissage au 2024-01-15, validation au 2024-02-14, test au 2024-03-15.
- **Métrique métier d’abord** — ROC-AUC et PR-AUC sont rapportés, mais la décision suit le rappel et le lift dans le décile le plus risqué.
- **Modèles et tests** — LightGBM avec SHAP natif (`pred_contrib=True`), référence logistique bien ajustée (sans `class_weight="balanced"`), 39 tests pytest dont des propriétés anti-fuite : supprimer l’activité postérieure à l’instantané ne change aucune variable.

| Métrique (instantané de test) | LightGBM | LogReg |
|---|---|---|
| ROC-AUC | 0,916 | **0,917** |
| PR-AUC | 0,824 | **0,828** |
| Rappel@top-10 % | **0,544** | 0,537 |
| Lift@top-10 % | **5,44** | 5,37 |
| Brier | 0,063 | **0,062** |

## Résultat

LightGBM et la régression logistique font jeu égal : les variables synthétiques sont presque linéaires, et le modèle linéaire n’est pas moins bon — il devance même légèrement sur l’AUC, la PR-AUC et le Brier. Le constat honnête est que le boosting ne gagne aucun trophée ici ; le projet démontre un dispositif d’évaluation sans fuite, pas la supériorité du GBM.

`recency_days` est si fort que le plafond de lift est bas pour tout modèle. Le vrai correctif est le dénominateur : sur le sous-groupe réellement à risque (1 692 utilisateurs sur 5 581), le lift tombe à 1,75 et le Brier monte à 0,163 / 0,157, parce que les métriques d’affiche sont gagnées surtout sur des utilisateurs qui ne pouvaient pas churner dans la fenêtre.

- **Seuil d’argent :** espérance d’un contact = probabilité de churn × valeur du client retenu − coût de l’offre ; sous ce seuil, la campagne ne part pas.

## Limites

Les variables synthétiques sont presque linéaires : l’avantage du boosting en classement n’est pas informatif ici. Le projet démontre un dispositif d’évaluation sans fuite et une calibration de score, pas que le GBM bat la logistique. Le plafond de lift est fixé par la force de `recency_days`, pas par la qualité du modèle ; sur d’autres données l’écart pourrait être plus grand.

## Documentation

Version française courte : l’étude complète (mesures, code, limites) est dans la [version anglaise](https://nikitaboyarkin.github.io/en/projects/churn/).

- [GitHub → churn-prediction](https://github.com/NikitaBoyarkin/churn-prediction)
