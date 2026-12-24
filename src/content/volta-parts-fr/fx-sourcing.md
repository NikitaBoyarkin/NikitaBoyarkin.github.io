---
title: "Volta — Faisabilité du sourcing FX"
description: "Le seuil de 0,55 % n’est atteignable qu’à l’échelle du SOM (332 M€/mois, 122× le volume actuel) : un démarrage à froid, pas une impossibilité. Meilleure cotation : InterBank Prime à 0,745 %."
star:
  situation: "Le projet précédent a fixé le coût FX d’équilibre à 0,55 % mais a supposé qu’un tel prix s’achète"
  task: "Tester cette hypothèse en modélisant ce que les fournisseurs de liquidité cotent réellement"
  action: "Cotations log-linéaires en volume, volume nécessaire pour le seuil par interpolation log, classement des fournisseurs et terme de couverture"
  result: "Le seuil de 0,55 % exige environ 332 M€/mois à l’échelle du SOM ; les 2,7 M€/mois actuels sont environ 122× plus bas ; environ 0,20 pp par ordre de grandeur ; Interbank Prime à 0,745 %"
part: fx-sourcing
order: 19
layer: rat-v2
impact:
  - "Le seuil exige environ 332 M€/mois (122× aujourd’hui)"
  - "Environ 0,20 pp de remise par ordre de grandeur"
  - "Interbank Prime 0,745 % contre 1,059 % chez Aggregator X"
tools:
  - "Python"
  - "pandas / NumPy"
  - "SciPy / Statsmodels"
  - "scikit-learn"
  - "Matplotlib / Seaborn"
  - "uv + ruff"
charts:
  - "fx-sourcing-volume"
  - "fx-provider-ranking"
github: https://github.com/NikitaBoyarkin/case-fx-sourcing
---

# Volta — Faisabilité du sourcing FX

## Situation

Le projet 14 a établi le coût FX d’équilibre (0,55 %) mais a *supposé* qu’un tel prix s’achète. Ce projet modélise les cotations des fournisseurs de liquidité.

## Tâche

J’ai assumé de tester si le prix requis s’achète réellement : transformer « est-ce possible » en un modèle de la façon dont les fournisseurs cotent le prix en fonction du volume. La réponse devait dire quel volume débloque le niveau cible.

## Actions

Je n’ai pas modélisé une cotation mais la relation prix-volume : chez chaque fournisseur le prix baisse quand le volume monte, et cette relation décide si le niveau cible est atteignable. J’ai ensuite résolu le volume nécessaire pour atteindre le seuil.

**Préparation des données.** J’ai réuni les cotations des fournisseurs de liquidité avec leurs conditions de terme de couverture et de type d’opération. J’ai comparé les fournisseurs à volumes comparables et tout ramené sur une base unique de comparaison.

**Courbe prix-volume.** Pour chaque fournisseur, j’ai ajusté une relation log-linéaire entre prix et volume : sur une échelle logarithmique, la remise de volume devient une pente facile à comparer entre fournisseurs. On obtient une fonction, pas un point.

**Volume requis.** J’ai résolu le problème inverse par interpolation logarithmique : à quel volume le prix croise le niveau d’équilibre. La question passe alors de « cher ou bon marché » à un seuil de volume concret.

**Classement des fournisseurs.** J’ai classé les fournisseurs par coût total, terme de couverture inclus, et vérifié si le leader change sous d’autres hypothèses. J’ai aussi regardé l’effet d’une couverture longue comme seconde remise après le volume.

**Validation.** J’ai confronté les cotations modélisées à des références de marché et testé la stabilité du seuil de volume face à la dispersion des cotations.

## Résultat

- Le seuil de 0,55 % est atteignable à environ **332 M€/mois** — l’échelle du SOM (180 000 voyageurs).
- Le volume actuel (environ 2,7 M€/mois) est **environ 122× plus bas** ; le SOM passe le seuil avec 1,5× de marge.
- **Environ 0,20 pp** par ordre de grandeur ; **Interbank Prime à 0,745 %** est le meilleur fournisseur.

## Recommandations

- Le risque v2 n°2 est un démarrage à froid : construire le pont vers le volume (agrégation de volumes partenaires, offre voyage payante, couverture longue).
- Choisir le meilleur fournisseur et une couverture longue (la seconde remise après le volume).
- Suspendre le passage à l’échelle du voyage tant que le volume n’est pas atteint.

## Documentation

- [GitHub → case-fx-sourcing](https://github.com/NikitaBoyarkin/case-fx-sourcing)
