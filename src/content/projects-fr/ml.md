---
title: Fondamentaux du ML — pipeline scikit-learn
description: "Un pipeline scikit-learn sans fuite : tout le prétraitement dans un ColumnTransformer ajusté sur le seul apprentissage, un découpage déterministe et 21 tests."
star:
  situation: "Le prétraitement est le socle de tout travail ML ultérieur : une fuite du test dans l’apprentissage ou une imputation faite à la main invalide chaque modèle au-dessus"
  task: "Construire le prétraitement correctement pour le scikit-learn moderne : sans fuite, sans dépendre d’une graine, reproductible à chaque étape"
  action: "ColumnTransformer (SimpleImputer puis StandardScaler pour le numérique, OneHotEncoder pour le catégoriel) ajusté sur l’apprentissage seul ; découpage déterministe par tri sur (Country, Age) ; générateur de jeux et graphiques d’EDA"
  result: "Un découpage reproductible sans graine (Train (8, 5), Test (2, 5)), quatre jeux synthétiques et 21 tests (7 + 9 + 5) qui gardent le pipeline exécutable"
track: analytics
hero: images/ml.svg
ogImage: /images/og/ml.png
impact:
  - "Tout le prétraitement tient dans un ColumnTransformer ajusté sur le seul jeu d’apprentissage : aucune information de test ne fuit dans l’ajustement"
  - "Le découpage est déterministe — tri stable sur (Country, Age) au lieu d’une graine — donc il se reproduit sur n’importe quelle machine"
  - "Le générateur produit un jeu synthétique par étape du pipeline : 400, 300, 500 et 800 lignes"
  - "Un graphique d’EDA par jeu, dans un style dark_background unique à 300 dpi, plus un dashboard.png combiné"
  - "Code migré depuis les API supprimées (cross_validation, Imputer) vers le scikit-learn moderne"
  - "21 tests (7 + 9 + 5) sur data_preprocessing, eda_plots et generate_dummy_data — le pipeline tourne sur toute machine"
tools:
  - Python
  - scikit-learn
  - pandas
  - matplotlib
  - pytest
github: https://github.com/NikitaBoyarkin/ml
date: 2026-08-22
updated: 2026-11-06
demo: demos/ml/index.html
diagram: "diagrams/ml.html"
diagramLabel: "Schéma de flux de données"
related:
  - /projects/python/
  - /projects/ab/
  - /projects/churn/
  - /projects/rag/
sources:
  - designing-machine-learning-systems
---

## Situation

Toute tâche ML ultérieure — régression, classification, clustering — repose sur le prétraitement. Si le jeu de test fuit dans l’apprentissage, ou si les valeurs manquantes sont traitées à la main, chaque modèle au-dessus devient invalide et le résultat ne se reproduit plus sur une autre machine.

Le cours Machine Learning A-Z fournit la structure, mais son code (`sklearn.cross_validation`, `Imputer`, `OneHotEncoder(categorical_features=)`) a été retiré de scikit-learn en 0.22 : il faut le migrer vers l’API moderne.

## Tâche

Construire le prétraitement correctement pour le scikit-learn moderne : aucune fuite dans l’apprentissage, aucune dépendance à une graine, reproductibilité à chaque étape du pipeline.

## Actions

`python/data_preprocessing.py` construit un seul `ColumnTransformer` sur `Data.csv` :

- **Manquants** — imputation par la moyenne via `SimpleImputer`.
- **Catégorielles** — `OneHotEncoder` pour les variables, `LabelEncoder` pour la cible.
- **Découpage** — déterministe : les lignes sont triées de façon stable sur `(Country, Age)` et une ligne sur cinq devient le test, sans graine.
- **Mise à l’échelle** — `StandardScaler` sur les colonnes numériques seulement.

Le transformateur entier est ajusté sur le seul découpage d’apprentissage, donc aucune information de test ne fuit dans le prétraitement.

`python/generate_dummy_data.py` est un générateur déterministe (générateur aléatoire amorcé) pour les jeux supplémentaires, un par étape :

| Fichier | Lignes | Étape |
|------|------|----------------|
| `Data_large.csv` | 400 | prétraitement étendu |
| `Salary_Data_large.csv` | 300 | régression linéaire simple |
| `Housing_Data.csv` / `.sql` | 500 | régression multiple |
| `Customer_Churn.csv` / `.json` | 800 | classification |

`python/eda_plots.py` rend un graphique par jeu dans `output/` — une figure par jeu plus un `dashboard.png` combiné, tous dans le même style `dark_background`, API orientée objet matplotlib, 300 dpi.

## Résultat

Le livrable est un prétraitement correct et reproductible, pas un modèle : le jeu de test ne fuit pas dans l’apprentissage et le découpage se répète sur n’importe quelle machine.

- Prétraitement en un seul pipeline ajusté sur l’apprentissage : Train `(8, 5)`, Test `(2, 5)`.
- Six jeux du cours plus quatre jeux synthétiques (400, 300, 500 et 800 lignes).
- Graphiques d’EDA par jeu, style unique, 300 dpi, plus un tableau de bord combiné.
- Code migré vers l’API moderne de scikit-learn.
- 21 tests (7 + 9 + 5) gardent le pipeline exécutable : prétraitement, graphiques, générateur.

## Ce que j’ai compris

Le prétraitement est l’endroit où se gagne ou se perd en silence l’essentiel d’un résultat de ML. Un pipeline ajusté sur tout le jeu glisse le test dans l’apprentissage et gonfle tout ce qui est au-dessus ; la version correcte est ennuyeuse, et c’est le point : c’est elle qui donne un sens aux comparaisons de modèles.

La seconde leçon est la reproductibilité sans graine dont on espère se souvenir. Une graine est un paramètre caché, facile à perdre ; un découpage obtenu par tri sur des clés stables transforme « ça marchait sur ma machine » en propriété du code plutôt que de l’environnement.

## Limites

C’est un projet d’apprentissage : les jeux viennent du cours et d’un générateur, pas de la production. L’objectif est un pipeline correct et reproductible, pas la qualité d’un modèle sur des données réelles.

## Documentation

Version française courte : l’étude complète (mesures, code, limites) est dans la [version anglaise](https://nikitaboyarkin.github.io/en/projects/ml/).

- [GitHub → ml](https://github.com/NikitaBoyarkin/ml)
