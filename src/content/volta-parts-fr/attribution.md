---
title: "Volta — Attribution marketing"
description: "Attribution premier toucher, dernier toucher, linéaire et Shapley. Shapley, piloté par les données, réalloue le budget et place le parrainage en tête ; la conclusion résiste au choix de modèle."
star:
  situation: "Les modèles d’attribution ne désignent pas le même canal comme source du revenu — la comparaison tourne sur un seul jeu de données"
  task: "Assumer l’exécution côte à côte de modèles d’attribution concurrents, pour voir combien le canal crédité dépend du choix de modèle"
  action: "Jeu de parcours (touch_order × canal × revenu), attribution premier toucher, dernier toucher, linéaire et Shapley"
  result: "Le parrainage mène dans les quatre modèles (218 à 264 k€) ; Shapley le porte à 263,7 k€ et ramène le display à 125,0 k€"
part: attribution
order: 8
layer: extended
impact:
  - "4 modèles d’attribution, Shapley inclus"
  - "Shapley : parrainage 264 k€ contre display 125 k€"
  - "Le parrainage mène dans les quatre modèles"
tools:
  - "Python"
  - "pandas / NumPy"
  - "SciPy / Statsmodels"
  - "scikit-learn"
  - "Matplotlib / Seaborn"
  - "uv + ruff"
charts:
  - "attribution-models"
github: https://github.com/NikitaBoyarkin/case-attribution
---

# Volta — Attribution marketing

## Situation

Les modèles d’attribution donnent des réponses différentes sur le canal qui « apporte » le revenu — nous les comparons sur les mêmes données.

## Tâche

J’ai assumé de donner au marketing une base budgétaire qui survive au choix de modèle : montrer où les modèles s’accordent, où ils divergent, et pourquoi. La décision devait reposer sur plus d’un modèle commode.

## Actions

J’ai commencé par transformer le parcours client en une séquence ordonnée de touchers, et seulement ensuite crédité les canaux sur cette base. L’enjeu est de comparer les modèles sur le même journal de touchers, pas sur des exports différents.

**Préparation des données.** J’ai construit un journal de touchers où chaque événement porte un ordre, un canal et un revenu attribué, fusionné les doublons et ramené les canaux sur une liste de référence unique. J’ai vérifié que chaque conversion a au moins un toucher et étiqueté le parcours comme une séquence d’étapes.

**Implémentation des modèles.** J’ai implémenté les modèles heuristiques — premier toucher, dernier toucher et linéaire — comme de simples règles de crédit, et calculé l’attribution de Shapley comme la contribution d’un canal dans un jeu coopératif sur tous les ordres de touchers. Chaque modèle reçoit la même entrée, donc les écarts reflètent la méthode, pas les données.

**Comparaison.** J’ai réuni les résultats dans une table canal par modèle et regardé si le leader change et comment le budget se déplace entre haut et bas d’entonnoir. J’ai noté quels modèles sous-estiment les canaux hauts et surestiment le dernier clic.

**Validation.** J’ai vérifié que le revenu crédité sur les canaux fait bien le total, et que Shapley conserve la propriété d’additivité du modèle linéaire. J’ai ensuite testé la conclusion : le leader reste le leader sous chaque modèle.

## Résultat

- Le parrainage mène dans les quatre modèles (**218 à 264 k€**).
- Shapley réalloue : le parrainage monte à **263,7 k€**, le display tombe à **125,0 k€** contre environ 180 k€ sous les heuristiques.
- Les heuristiques sous-estiment les canaux hauts d’entonnoir et surestiment le dernier clic.

## Recommandations

- Réallouer le budget selon Shapley, pas selon le dernier toucher.
- Protéger le parrainage comme canal de tête.
- Ne pas décider d’un canal sur un seul modèle d’attribution.

## Documentation

- [GitHub → case-attribution](https://github.com/NikitaBoyarkin/case-attribution)
