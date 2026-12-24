---
title: "Volta — Modélisation de la CLV"
description: "Trois méthodes de valeur vie client : historique, courbe de rétention et Gamma-Gamma. L’ordre Power > Growth > Casual > Dormant tient sur les trois."
star:
  situation: "Pour fixer les plafonds de CAC et les priorités de rétention, il faut une estimation de la valeur future, pas seulement du revenu passé"
  task: "Assumer une estimation de valeur tournée vers l’avenir plutôt qu’un total de revenu passé, pour fixer plafonds de CAC et priorités de rétention"
  action: "CLV historique sur les réalisations, courbe de rétention ajustée en loi de puissance, et Gamma-Gamma probabiliste"
  result: "Power > Growth > Casual > Dormant tient sur les trois méthodes ; Gamma-Gamma Power 5 166 € contre Dormant 27,7 € — un écart d’environ 187×"
part: clv
order: 7
layer: extended
impact:
  - "3 méthodes : historique / courbe de rétention / Gamma-Gamma"
  - "Ordre robuste Power > Growth > Casual > Dormant"
  - "Gamma-Gamma Power 5 166 € contre Dormant 27,7 €"
tools:
  - "Python"
  - "pandas / NumPy"
  - "SciPy / Statsmodels"
  - "scikit-learn"
  - "Matplotlib / Seaborn"
  - "uv + ruff"
charts:
  - "clv-by-method"
github: https://github.com/NikitaBoyarkin/case-clv
---

# Volta — Modélisation de la CLV

## Situation

Pour fixer les plafonds de CAC et les priorités de rétention, il faut une estimation de la valeur future, pas seulement du revenu passé.

## Tâche

J’ai assumé la base des plafonds de CAC et des priorités de rétention : comparer plusieurs façons de valoriser l’avenir d’un client et montrer laquelle résiste à l’examen. La décision ne pouvait pas reposer sur le revenu passé.

## Actions

J’ai valorisé les clients de trois façons indépendantes pour que la conclusion ne dépende pas d’une seule méthode. Chaque méthode est plus exigeante que la précédente — des réalisations à une courbe de rétention, puis à un modèle probabiliste.

**Préparation des données.** J’ai décomposé le revenu de chaque client en fréquence et panier moyen, ramené les montants dans une seule devise et les ai appariés à la durée de vie. J’ai retiré les transactions ponctuelles et anormales, et découpé les clients actifs selon leurs segments existants pour que la valeur se calcule à l’intérieur de chaque segment.

**CLV historique.** La première méthode est la somme directe du revenu réel sur la fenêtre observée. Elle est honnête mais systématiquement basse : elle ne voit que les clients ayant déjà atteint la fin de la fenêtre et ignore les achats futurs.

**Courbe de rétention.** La deuxième est une courbe de rétention en loi de puissance ajustée sur les cohortes. Elle prolonge la durée de vie observée et construit le revenu attendu sur l’horizon, ce qui donne une prévision et non un fait.

**Modèle probabiliste.** La troisième est Gamma-Gamma sur un modèle fréquence-montant : elle estime la valeur future par une distribution de probabilité sur la fréquence et le panier moyen. C’est l’estimation la plus gourmande en données et je l’ai utilisée comme borne haute.

**Validation.** J’ai comparé l’ordre des segments sur toutes les méthodes : un classement stable est le test clé ici. J’ai ensuite vérifié de combien les méthodes prédictives dépassent l’historique, pour que la valeur future ne soit pas surestimée.

## Résultat

- L’ordre **Power > Growth > Casual > Dormant** est robuste sur les trois méthodes.
- Gamma-Gamma : **Power 5 166 €** contre **Dormant 27,7 €** — un écart d’environ 187×.
- Les méthodes prédictives sont **2,9 à 5,9×** au-dessus de l’historique.

## Recommandations

- Utiliser la CLV prédictive comme plafond de CAC par segment.
- Prioriser la rétention de Power et Growth (la plus grande valeur à risque).
- Ne pas se fier à la CLV historique pour des décisions tournées vers l’avenir.

## Documentation

- [GitHub → case-clv](https://github.com/NikitaBoyarkin/case-clv)
