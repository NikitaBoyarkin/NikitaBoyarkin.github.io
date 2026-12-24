---
title: "Volta — CAC assisté contre LTV"
description: "La voie de confiance pour les 45+ est-elle rentable : LTV/CAC de 0,66 face à un seuil de 3 ; un CAC assisté de 120 € vaut environ 3× le parrainage et ne se rembourse pas (50 mois)."
star:
  situation: "Premier projet du cycle de validation : la recommandation antérieure d’une voie de confiance pour les 45+ passe au test de l’argent"
  task: "Assumer le verdict financier sur la recommandation antérieure — une voie de confiance séparée pour le segment senior"
  action: "LTV par utilisateur, CAC mixte par segment et par canal, LTV/CAC avec IC bootstrap, délai de retour, test t de Welch sur la LTV assistée"
  result: "L’ancre ne passe le seuil de 3 que par le parrainage, à 3,62 ; les 45+ ne passent aucun canal : assisté 0,41, mixte 0,66, retour en 50 mois"
part: assisted-cac
order: 18
layer: rat-v2
impact:
  - "LTV/CAC des 45+ à 0,66 (seuil de 3)"
  - "L’ancre ne passe 3,62 que par le parrainage"
  - "CAC assisté de 120 € ; retour en 50 mois"
tools:
  - "Python"
  - "pandas / NumPy"
  - "SciPy / Statsmodels"
  - "scikit-learn"
  - "Matplotlib / Seaborn"
  - "uv + ruff"
charts:
  - "assisted-ltv-cac"
github: https://github.com/NikitaBoyarkin/case-assisted-cac
---

# Volta — CAC assisté contre LTV

## Situation

Premier projet de validation RAT v2 : la recommandation v1 « une voie de confiance séparée pour les 45+ » passe au test de l’argent.

## Tâche

J’ai assumé le verdict financier sur la recommandation antérieure : une voie séparée pour le segment senior s’autofinance-t-elle, et pas seulement relève-t-elle la rétention. La décision devait reposer sur un calcul, pas sur le sens de l’effet.

## Actions

J’ai construit la vérification comme une comparaison économique de deux segments à travers les canaux, pas comme un verdict sur un canal. J’ai assemblé la valeur et le coût d’acquisition d’abord, puis réduit le tout à un seuil et testé l’écart statistiquement.

**Préparation des données.** Pour chaque utilisateur, j’ai assemblé la valeur comme revenu × marge sur coûts variables × mois de rétention, et découpé le coût d’acquisition par segment et par canal : parrainage, assisté, mixte. J’ai gardé les canaux séparés pour que le prix assisté ne soit pas dilué par des sources moins chères.

**Estimation du ratio.** J’ai réduit valeur et coût à un LTV/CAC et l’ai comparé au seuil que l’équipe applique à un lancement. J’ai aussi calculé le délai de retour de l’acquisition — combien de mois de valeur il faut pour récupérer le coût.

**Incertitude.** J’ai ajouté des intervalles de confiance bootstrap au ratio pour que le verdict ne dépende pas d’une estimation ponctuelle. Cela sépare un franchissement stable du seuil d’un simple bruit.

**Test statistique.** J’ai comparé la valeur assistée entre les deux segments, ancre et 45+, par un test t de Welch, qui n’impose pas l’égalité des variances. Cela teste si l’écart entre segments est significatif plutôt qu’une dispersion.

**Validation.** J’ai recalculé le coût d’acquisition depuis une source indépendante et vérifié qu’un changement d’hypothèse de rétention ne renverse pas le verdict.

## Résultat

- L’**ancre** ne franchit le seuil de 3 que par le parrainage : LTV/CAC **3,62**.
- Les **45+** ne franchissent aucun canal : assisté **0,41** ; mixte 45+ **0,66**.
- L’assisté donne la meilleure rétention (churn ×0,75), mais le CAC de 120 € l’emporte — **retour en 50 mois**.
- Test t de Welch : ancre − 45+ = **43,99 €** (p≈2e-13).

## Recommandations

- La « voie de confiance » de la v1 est juste en direction mais pas encore finançable — attente.
- Réduire le CAC assisté (KYC vidéo à distance, partage de coût avec des partenaires).
- La combiner avec un levier de monétisation sur les 45+ avant de passer à l’échelle.

## Documentation

- [GitHub → case-assisted-cac](https://github.com/NikitaBoyarkin/case-assisted-cac)
