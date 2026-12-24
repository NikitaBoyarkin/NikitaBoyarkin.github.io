---
title: "Volta — Segmentation des utilisateurs"
description: "KMeans avec K=4 issu des données : 12 % des clients font 41 % du revenu, 68 % en font 92 %. La migration entre segments vaut jusqu’à +310 k€/an."
star:
  situation: "L’effet tenait — restait à savoir qui sont ces utilisateurs et comment les monétiser"
  task: "Assumer la segmentation de la base et la règle que le nombre de clusters vient des données, pas de la commodité"
  action: "StandardScaler et KMeans, K choisi sur les données (coude du gain marginal, silhouette), projection ACP, scénarios de migration"
  result: "K=4 (Power 12 % / Growth 24 % / Casual 32 % / Dormant 32 %) ; Power fait 41 % du revenu, 68 % → 92 % ; migration +310 k€/an"
part: segmentation
order: 4
layer: core
impact:
  - "K=4 choisi sur les données (coude et silhouette)"
  - "12 % des utilisateurs → 41 % du revenu ; 68 % → 92 %"
  - "Migration entre segments : jusqu’à +310 k€/an"
tools:
  - "Python"
  - "pandas / NumPy"
  - "SciPy / Statsmodels"
  - "scikit-learn"
  - "Matplotlib / Seaborn"
  - "uv + ruff"
charts:
  - "segmentation-size-vs-revenue"
  - "segmentation-pareto-cumulative"
  - "segmentation-pca-scatter"
  - "segmentation-k-selection"
github: https://github.com/NikitaBoyarkin/case-segmentation
---

# Volta — Segmentation des utilisateurs

## Situation

L’effet tenait — la question restante était de savoir qui sont ces utilisateurs et comment les monétiser.

## Tâche

J’ai assumé la segmentation de la base et la règle que le nombre de clusters devait venir des données, pas de la commodité.

## Actions

J’ai construit la segmentation de telle sorte que le nombre de groupes et leurs frontières viennent des données, et non d’un schéma choisi à l’avance.

- **Variables.** Variables comportementales par utilisateur (fréquence et volume d’opérations, activité, produit) ramenées sur une échelle commune avec StandardScaler, pour qu’une variable de forte amplitude n’écrase pas les autres.
- **Choix de K.** KMeans exécuté sur une plage de solutions et nombre de clusters retenu sur un coude de gain marginal et le score de silhouette — dans le code, pas à l’œil.
- **Stabilité.** Vérification que les segments ne se disloquent pas quand la graine change, avec lecture des courbes d’inertie et de silhouette.
- **Projection.** Projection ACP pour voir la séparation des segments et confirmer que les clusters ne se recouvrent pas.
- **Valeur.** Comparaison de la taille de chaque segment avec sa part du revenu et calcul de la concentration de Lorenz.
- **Scénarios.** Migration des utilisateurs entre segments estimée en scénarios séparés, pas en un agrégat unique.
- **Outillage.** Python et pandas/NumPy, scikit-learn pour KMeans et l’ACP, Matplotlib/Seaborn pour les graphiques ; exécution via uv + ruff.

## Résultat

- **K=4** : Power 12 % / Growth 24 % / Casual 32 % / Dormant 32 % (tailles dérivées des données).
- **Power** fait **41 %** du revenu sur 12 % des utilisateurs ; **68 %** → **92 %**.
- Dormant (32 %) pèse encore **7,8 %** — la réactivation a du potentiel.
- Scénarios de migration : **+26 k€/mois (310 k€/an)**.

## Recommandations

- Défendre Power, faire monter Growth et Casual, réactiver Dormant.
- Bâtir la stratégie sur des probabilités, pas sur des étiquettes dures (les frontières sont souples).
- Valider la stratégie par les 4 A/B tests recommandés.

## Documentation

- [GitHub → case-segmentation](https://github.com/NikitaBoyarkin/case-segmentation)
