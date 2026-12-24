---
title: "Churn + uplift : à qui accorder une remise (ciblage causal)"
date: 2026-08-27
category: guide
image: /images/og/churn-uplift-discount.png
tags:
  - retention
  - churn
  - causal-inference
  - uplift
excerpt: "Prédire le churn ne fait que la moitié du travail. L'autre moitié consiste à comprendre à qui la remise permettra de retenir l'utilisateur, et à qui elle est inutile, voire nuisible. Un pipeline à deux niveaux : diagnostic du churn → ciblage causal par modèles d'uplift."
related:
  - /posts/cohort-retention-guide/
  - /projects/volta/
  - /posts/feature-impact-analysis/
  - /projects/promo/
keywords:
  - analyse du churn
  - modèle d'uplift
  - à qui accorder une remise
  - ciblage causal
  - CATE
draft: false
---

## Version courte

Les utilisateurs partent, et la première réaction du produit est de distribuer des remises à tous ceux qui sont « à risque ». C'est une erreur : certains seraient restés de toute façon (un ticket pour nulle part), d'autres partiront quoi qu'on leur propose, et pour quelques-uns la remise les repoussera même.

Le bon pipeline comporte deux niveaux. D'abord le diagnostic du churn : qui part, pourquoi, quels segments et quels indicateurs avancés. Ensuite le ciblage causal : parmi ceux qui sont « à risque », chez qui la remise produit un effet causal positif — un CATE supérieur à zéro.

Il ne faut toucher que ces personnes-là. La métrique de succès n'est pas le churn score, mais l'uplift mesuré sur un groupe A/B randomisé.

## Qui part : typologie du churn

Avant de construire un modèle, fixez la définition du churn. Sans règle unique, les métriques et les conclusions dérivent. Le hard churn : l'utilisateur n'a effectué aucune action cible sur la fenêtre `T` (7, 14, 30 jours). Le soft churn : chute brutale de l'activité par rapport à la période de référence.

Les types de churn se répartissent selon deux axes. Selon l'origine : volontaire (l'utilisateur a supprimé son compte, s'est désabonné) et involontaire (l'abonnement n'a pas été renouvelé, la banque a bloqué la carte). Selon le moment : précoce (départ dans les premiers jours ou semaines, avant la fin de l'onboarding) et tardif (a cessé de se connecter deux ans plus tard).

À part : le churn payant parmi les utilisateurs payants et l'engourdissement saisonnier de l'activité (aucune connexion en été, mais retour à l'automne). La saisonnalité n'est pas du churn : il faut un segment distinct, sinon la métrique est faussée.

| Type | Ce que c'est | Signal |
|------|-------------|--------|
| Volontaire | L'utilisateur est parti de lui-même | Suppression du compte, désabonnement |
| Involontaire | Le produit a exclu l'utilisateur | Abonnement non renouvelé, blocage de carte |
| Précoce | Départ dans les premiers jours/semaines | Onboarding non terminé |
| Tardif | Départ après une longue utilisation | A cessé de se connecter après des mois |
| Payant | Churn parmi les payants | Résiliation de l'abonnement |
| Saisonnier | Engourdissement temporaire | Pas de connexions en été, retour en automne |

Action : choisissez un seuil d'inactivité et fixez-le comme baseline. Des seuils différents changent la métrique et les conclusions. Ne comparez le churn rate qu'à l'intérieur de segments homogènes — les payants partent pour d'autres raisons que les utilisateurs gratuits.

## Pourquoi les utilisateurs partent : indicateurs avancés et segmentation

Après la définition du churn vient la segmentation. Répartissez les utilisateurs par cohortes, plateforme, offre. Comparez le comportement de ceux qui sont partis et de ceux qui sont restés : fréquence des actions, temps passé dans le produit, NPS. Objectif : trouver 3 à 5 indicateurs avancés qui apparaissent à l'avance, et non au moment du départ.

| Indicateur | Pourquoi c'est important | Réaction |
|-----------|--------------------------|----------|
| Baisse de la fréquence des connexions | Perd l'habitude | Push / réactivation |
| Onboarding non terminé | N'a pas perçu la valeur | Astuce, assistance au 2e jour |
| Consultation de « Supprimer le compte » | Signal explicite d'intention | Chat déclenché / offre |
| Baisse de la fonctionnalité clé | Baisse de l'engagement | Newsletter personnalisée |
| Baisse du NPS | Signal précoce d'insatisfaction | Retour d'information + offre de rétention |

Conclusions actionnables tirées des schémas typiques :

- Le churn précoce tient le plus souvent à un onboarding raté — améliorez la première session.
- Le churn payant se prédit mieux par la baisse de l'usage de la fonctionnalité clé que par le NPS.
- Un retour après 30+ jours d'inactivité est peu probable — concentrez-vous sur les 7 à 14 premiers jours.
- Biais de survie : si vous n'analysez que ceux qui sont restés, vous risquez de passer à côté des causes de départ.

Pour repérer les indicateurs avancés, l'analyse de survie (Kaplan–Meier, Cox PH via `lifelines`) et les corrélations conviennent. Validez sur un échantillon out-of-time : un indicateur qui fonctionne sur le train mais ne tient pas sur l'échantillon différé n'est pas un indicateur.

## Scoring du churn : le modèle de churn

La variable cible est binaire (parti / resté). Les features se regroupent en quatre blocs.

| Groupe | Exemples |
|--------|----------|
| Comportement | Fréquence des connexions, sessions, événements clés, temps depuis la dernière visite |
| Monétisation | ARPU, LTV, montant des derniers paiements, temps depuis le dernier achat |
| Produit | Nombre de fonctionnalités utilisées sur la période, erreurs, contacts avec le support |
| Contexte | Canal d'acquisition, pays, appareil, âge du compte |

Modèles : la régression logistique comme baseline, XGBoost / LightGBM / forêt aléatoire comme modèles opérationnels. Métriques : ROC-AUC, precision@k, recall, F1. Les classes sont presque toujours déséquilibrées (churn de 5 à 15 %), donc regardez la courbe PR et la calibration, pas seulement l'AUC.

```python
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.metrics import precision_recall_curve, average_precision_score
from lightgbm import LGBMClassifier

# features — vue des utilisateurs sur la fenêtre d'activité
# target — churn_label (1 = parti dans la fenêtre T après la coupe)
X_train, X_test, y_train, y_test = train_test_split(
    features, target, test_size=0.2, stratify=target, random_state=42
)

model = LGBMClassifier(
    n_estimators=400, learning_rate=0.05, max_depth=6,
    class_weight="balanced", random_state=42
)
model.fit(X_train, y_train)

proba = model.predict_proba(X_test)[:, 1]
prec, rec, _ = precision_recall_curve(y_test, proba)
print(f"PR-AUC: {average_precision_score(y_test, proba):.3f}")

# churn_score pour tout le scoring
features["churn_score"] = model.predict_proba(features)[:, 1]
```

Le principal piège des features est les fuites du futur. Aucune feature ne doit contenir une information devenue connue après le moment de la décision d'intervention. Si vous avez entraîné le modèle avec « temps depuis le dernier achat » mesuré à la fin de la fenêtre alors que la décision se prend à son début, le modèle apprendra le churn futur et sera inutile.

## Ciblage par uplift : à qui accorder une remise

Le modèle de churn dit qui va partir. Il ne dit pas qui sera retenu par la remise. Ce sont deux tâches distinctes. La remise peut être inutile pour les utilisateurs fidèles (qui seraient restés de toute façon) et vaine pour ceux qui partiront quoi qu'il arrive. Il faut estimer un effet causal — le CATE (Conditional Average Treatment Effect).

Les utilisateurs se répartissent en quatre groupes selon leur réaction à l'incitation.

| Groupe | Réaction | Que faire |
|--------|----------|-----------|
| Sure things | Resteront même sans remise | Ne pas dépenser de budget |
| Persuadables | Partiraient sans remise, restent avec la remise | Accorder la remise |
| Lost causes | Partiront de toute façon | Ne pas dépenser de budget |
| Sleeping dogs | Peuvent partir à cause de la remise (la relance les agace) | Éviter |

L'objectif du modèle d'uplift est de trouver les Persuadables. Le churn score ne marche pas ici : un churn score élevé indique une probabilité de départ, pas une sensibilité à l'intervention. Les Lost causes ont aussi un churn score élevé — et la remise leur est inutile.

Approches d'estimation du CATE :

| Approche | Principe |
|----------|----------|
| Two-model (T-learner) | Deux modèles : un sur les treated, un sur les control. La différence des prédictions = uplift |
| S-learner | Un seul modèle avec l'indicateur treatment comme feature. Simple, mais sous-estime l'effet |
| X-learner | Correction du T-learner par pondération des segments |
| Causal Forest | Estimation non linéaire du CATE par un ensemble d'arbres avec splitting honnête |

Métriques : coefficient de Qini et AUUC (Area Under Uplift Curve), analogues du ROC-AUC pour l'effet causal. Validation finale : un test A/B randomisé avec estimation de l'ITT et du CATE.

```python
import pandas as pd
from causalml.inference.meta import XLearner
from causalml.inference.tree import CausalRandomForestRegressor
from sklearn.ensemble import RandomForestRegressor, RandomForestClassifier

# df — A/B historique sur la remise
# W — indicateur treatment (1 = a reçu la remise, 0 = control)
# Y — résultat binaire (1 = retenu)
# X — matrice de features (ceux du modèle de churn + contexte)

learner = XLearner(
    outcome_learner=RandomForestClassifier(n_estimators=300, random_state=42),
    effect_learner=RandomForestRegressor(n_estimators=300, random_state=42),
)
learner.fit(X=df[feature_cols], treatment=df["W"], y=df["Y"])

df["cate"] = learner.predict(X=df[feature_cols])

# classement : uplift × churn_score × LTV
df["target_value"] = df["cate"] * df["churn_score"] * df["ltv"]
df = df.sort_values("target_value", ascending=False)
```

Point important : un modèle d'uplift nécessite une expérience randomisée historique. Si les remises ont été distribuées non pas au hasard, mais « selon la logique métier » (à ceux qui se sont plaints), le modèle apprendra un biais de sélection et non l'effet de l'intervention. Sans A/B, impossible de construire un uplift honnête.

## Cas pratique : uplift=0.15, lift réel de 3 pp

Le modèle a prédit un uplift de 0,15 — l'utilisateur achèterait avec la remise 15 pp de plus que sans. Nous envoyons la campagne à 1 000 utilisateurs de ce type. Le lift réel est de 3 pp. Que se passe-t-il ?

C'est un écart significatif par rapport à la prédiction du modèle, et la cause en est le biais de l'approche two-model. Dans le T-learner, les variances des deux modèles s'additionnent, et aux bords de la distribution on obtient des prédictions d'uplift surestimées — des false-high. Le modèle est sûr de lui là où les données sont rares.

Diagnostic et correctif :

- Validez l'uplift sur un groupe réellement randomisé, non sur un hold-out issu de l'entraînement. Une vérification A/A sur un sous-échantillon aléatoire doit donner un lift ≈ 0.
- Passez du T-learner au X-learner ou à Causal Forest — ils corrigent le biais par pondération.
- Réentraînez sur un jeu de données plus vaste avec davantage de feature engineering sur les covariables (canal, offre, activité passée).
- Vérifiez le déséquilibre treatment/control : si les treated ne représentent que 5 % de l'échantillon, la variance dégrade l'estimation.

La remise n'est pas « trop faible » — ce n'est pas la cause. Et un uplift « toujours inférieur de 70 à 80 % à la prédiction » n'est pas une norme, mais le symptôme d'une validation cassée. Un modèle correct sur une randomisation correcte donne un lift proche du CATE prédit, dans les limites de l'intervalle de confiance.

## Pipeline

Pipeline complet, des données à la campagne :

1. Collecter les features sur la fenêtre d'activité (sans fuite du futur)
2. Entraîner le modèle de churn → churn_score
3. Utiliser un A/B historique sur la remise (ou en lancer un nouveau)
4. Entraîner le modèle d'uplift → CATE
5. Classer selon uplift × churn_score × LTV
6. Lancer la campagne pour les Persuadables
7. Mesurer le résultat dans un nouveau test A/B

La logique métier de la remise ne se réduit pas au CATE. Montant : fixe, en pourcentage ou personnalisé via la LTV. Canal : push / email / SMS / in-app — en tenant compte du coût et du risque de spam. Contraintes : budget de la campagne, fréquence des communications, durée de validité. Éthique et cannibalisation : la remise ne doit pas systématiquement dévaluer le produit — sinon vous obtenez une dégradation de la monétisation chez ceux qui payaient le plein tarif.

Pièges :

- Fuites du futur dans les features — la cause la plus fréquente de « le modèle fonctionne sur le train, est mort en production ».
- Déséquilibre treatment/control dans les données historiques.
- La remise est corrélée à la saisonnalité et aux promotions — il faut la contrôler via les covariables.
- L'effet peut dépendre du canal, non seulement du montant de la remise. Testez le canal séparément.

## Conclusions

- Fixez la définition du churn et le seuil d'inactivité avant de commencer l'analyse. Des seuils différents donnent des métriques et des conclusions différentes.
- Le churn précoce est un problème d'onboarding, le tardif une baisse de la fonctionnalité clé. Traitez-les par des mesures distinctes, non par une seule « offre de rétention pour tous ».
- Churn score ≠ uplift. Un churn score élevé chez les Lost causes : la remise leur est inutile. Le ciblage vise les Persuadables, non « tous ceux qui partent ».
- Un modèle d'uplift exige un A/B randomisé. Sur des données historiques biaisées, il apprendra un selection bias, pas un effet causal.
- L'approche two-model gonfle la variance et produit des uplifts false-high. Validez sur un groupe aléatoire honnête, passez au X-learner / Causal Forest.
- Classez selon `uplift × churn_score × LTV`, non sur le seul churn score. Le ticket doit aller là où l'effet causal est maximal, non là où le risque de départ est maximal.
