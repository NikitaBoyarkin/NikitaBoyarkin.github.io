---
title: "Volta — Rétention et cohortes"
description: "Les triangles de cohortes montrent une rupture après le correctif KYC : M1 +11,8 pp, M3 +9,2 pp et +282 k€/an de LTV. La LTV Premium vaut 2,7× celle du Free."
star:
  situation: "Déployer n’est pas la fin : l’effet du correctif KYC a été vérifié sur la rétention par triangles de cohortes, pas sur une moyenne plate"
  task: "Assumer le contrôle de rétention et une méthode qui ne dilue pas l’effet dans une seule moyenne"
  action: "Courbes et matrice de rétention par cohorte, test t de Welch pré et post avec d de Cohen, IC bootstrap, LTV par offre sur ARPU × rétention"
  result: "Les cohortes post-correctif tiennent 61 à 67 % à M1 contre 51 à 53 % avant ; M3 +9,2 pp, LTV Premium 2,7× le Free, +282 k€/an"
part: retention
order: 3
layer: core
impact:
  - "Rupture de +11,8 pp à M1"
  - "Rétention M3 +9,2 pp"
  - "+282 k€/an de LTV incrémentale ; LTV Premium 2,7× le Free"
tools:
  - "Python"
  - "pandas / NumPy"
  - "SciPy / Statsmodels"
  - "scikit-learn"
  - "Matplotlib / Seaborn"
  - "uv + ruff"
charts:
  - "cohort-retention-heatmap"
  - "retention-pre-post"
  - "retention-free-vs-premium"
github: https://github.com/NikitaBoyarkin/case-retention
---

# Volta — Rétention et cohortes

## Situation

Déployer n’est pas la fin : l’effet du correctif KYC a été vérifié sur la rétention avec des triangles de cohortes (mois d’inscription × âge de la cohorte) plutôt qu’avec « la moyenne de tout le monde ».

## Tâche

J’ai assumé le contrôle de rétention et le choix d’une méthode qui ne dilue pas l’effet dans une moyenne unique.

## Actions

J’ai lu l’effet de rétention à travers des triangles de cohortes plutôt qu’une moyenne plate — par mois d’inscription et par âge de cohorte, pour que la rupture reste visible dans le temps.

- **Matrice de cohortes.** Courbes de cohortes et matrice de rétention M0 à M11 : lignes par mois d’inscription, colonnes par âge de cohorte.
- **Comparaison avant et après.** Test t de Welch et d de Cohen, IC bootstrap à M1, M3 et M6 : cohortes séparées en avant et après le correctif KYC, puis comparaison de la rétention aux mois clés.
- **LTV par offre.** LTV propre à chaque offre décomposée en ARPU × rétention, pour voir ce qui rend le Premium plus rentable que le Free.
- **Robustesse.** Vérification que l’écart tient aux mois tardifs, pas seulement au premier — l’effet ne doit pas s’éteindre.
- **Nettoyage des cohortes.** Cohortes incomplètes et fenêtres d’observation courtes écartées, pour que la rupture ne soit pas un artefact de périodes inégales.
- **Outillage.** Python et pandas/NumPy pour les cohortes, SciPy/Statsmodels pour les tests, Matplotlib/Seaborn pour la heatmap et les courbes ; exécution via uv + ruff.

## Résultat

- Rupture : les cohortes post-correctif (2024-09 et après) tiennent M1 ≈ **61 à 67 %** contre **51 à 53 %** avant.
- **M3 +9,2 pp** ; l’effet ne s’éteint pas — l’écart persiste à M6.
- **LTV Premium = 2,7× le Free** — l’écart vient presque entièrement de l’ARPU, pas de la rétention : la matrice de cohortes n’a pas de découpe par offre.
- Effet portefeuille : **+282 k€/an** de LTV incrémentale.

## Recommandations

- Cibler les montées en gamme sur les utilisateurs Free à forte intention dans les deux premiers mois — le levier le plus fort.
- Surveiller la décroissance des cohortes, pas seulement la rétention moyenne.
- Lire les dernières cellules de la diagonale avec prudence (peu de périodes d’observation).

## Documentation

- [GitHub → case-retention](https://github.com/NikitaBoyarkin/case-retention)
