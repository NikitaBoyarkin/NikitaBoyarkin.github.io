---
title: "Volta — Détection d’anomalies"
description: "Isolation Forest obtient le meilleur F1 (50,4 %) et capte montant, heure et fréquence. Le Z-score est précis mais prudent ; les trois détecteurs sont notés contre la vérité terrain."
star:
  situation: "Fraude et anomalies forment un problème fortement déséquilibré — les détecteurs doivent être comparés honnêtement à la vérité terrain"
  task: "Comparer honnêtement les détecteurs de fraude et d’anomalies à la vérité terrain, malgré le déséquilibre des classes"
  action: "Variables : montant, heure, fréquence ; Z-score, IQR, Isolation Forest, précision, rappel et F1 notés contre la vérité"
  result: "Isolation Forest — meilleur F1 (50,4 %, 401 détections) ; Z-score — précision 80,5 % pour un rappel de 24,7 % (123 détections)"
part: anomalies
order: 9
layer: extended
impact:
  - "IF — meilleur F1 (50,4 %), 401 détections"
  - "Z-score : précision 80,5 % pour un rappel de 24,7 %"
  - "Notation vérifiée contre la vérité terrain"
tools:
  - "Python"
  - "pandas / NumPy"
  - "SciPy / Statsmodels"
  - "scikit-learn"
  - "Matplotlib / Seaborn"
  - "uv + ruff"
charts:
  - "anomaly-detection"
  - "anomaly-hour-amount"
github: https://github.com/NikitaBoyarkin/case-anomalies
---

# Volta — Détection d’anomalies

## Situation

Fraude et anomalies forment un problème fortement déséquilibré : les détecteurs doivent être comparés honnêtement à la vérité terrain.

## Tâche

J’ai assumé le verdict honnête : quel détecteur faire confiance sous un fort déséquilibre de classes, et dans quel mode l’utiliser — pour le criblage ou pour des alertes de haute précision. La comparaison ne pouvait pas tenir sur une seule métrique de détection.

## Actions

J’ai posé la comparaison de façon à mesurer les détecteurs équitablement sur une classe rare : ce qui compte n’est pas seulement ce qui est attrapé, mais le prix des fausses alertes. J’ai donc assemblé les variables d’abord, exécuté chaque détecteur, puis noté la sortie contre les étiquettes.

**Préparation des données.** J’ai construit un jeu de variables par événement : montant, heure de la journée et fréquence des transactions. J’ai normalisé l’échelle des montants pour que les valeurs extrêmes ne fixent pas l’échelle de tout le reste, et étiqueté chaque enregistrement contre la vérité terrain.

**Base de référence.** D’abord un simple seuil sur le Z-score : à quelle distance de la moyenne se situe un objet, en unités de dispersion. L’estimation est claire et précise mais prudente — elle ne signale que les valeurs aberrantes les plus évidentes.

**Seuil robuste.** Ensuite l’IQR : il cherche les points au-delà de l’écart interquartile et tolère donc les queues épaisses là où la moyenne est biaisée. C’est un compromis entre simplicité et robustesse.

**Modèle.** Enfin Isolation Forest : il isole les anomalies par découpes aléatoires et capte les combinaisons comme « heure nocturne et montant élevé », que les seuils à une dimension manquent.

**Validation.** J’ai calculé précision, rappel et F1 pour chaque détecteur contre les étiquettes, et regardé où les détecteurs gagnent en payant en fausses alertes. Cela a mis au jour le mode auquel chaque méthode appartient.

## Résultat

- **Isolation Forest** obtient le meilleur F1 (**50,4 %**, 401 détections).
- **Z-score** est précis mais prudent : précision **80,5 %** pour un rappel de **24,7 %** (123 détections).
- L’IQR est un compromis mais reste derrière IF.

## Recommandations

- IF pour le criblage large, Z-score pour les alertes de haute précision.
- Surveiller les amas « heure nocturne × montant élevé ».
- Calibrer le seuil sur le taux de faux positifs acceptable.

## Documentation

- [GitHub → case-anomalies](https://github.com/NikitaBoyarkin/case-anomalies)
