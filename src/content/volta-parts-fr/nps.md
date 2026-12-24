---
title: "Volta — Tendances du NPS"
description: "Le NPS mensuel reste proche de zéro ; les moteurs les plus forts sont la qualité de l’app (+30,3) et le produit (+29,4), la première source d’insatisfaction les frais (−59,4)."
star:
  situation: "Les clients sont-ils promoteurs ou neutres, et quels moteurs déplacent réellement le NPS"
  task: "Voir où se situent les clients entre promoteur et neutre et quels moteurs déplacent le score"
  action: "NPS mensuel sur les vagues d’enquête ; NPS par moteur et composition des promoteurs"
  result: "Le NPS reste proche de zéro : pic à +12,9 (2024-10), plancher à −1,8 (2024-09) ; les frais à −59,4 sont le principal négatif, app_quality à +30,3"
part: nps
order: 12
layer: extended
impact:
  - "NPS proche de zéro — clients neutres"
  - "app_quality +30,3 et produit +29,4 — positifs"
  - "frais −59,4 et onboarding −23,6 — négatifs"
tools:
  - "Python"
  - "pandas / NumPy"
  - "SciPy / Statsmodels"
  - "scikit-learn"
  - "Matplotlib / Seaborn"
  - "uv + ruff"
charts:
  - "nps-monthly"
  - "nps-drivers"
github: https://github.com/NikitaBoyarkin/case-nps
---

# Volta — Tendances du NPS

## Situation

Les clients sont-ils promoteurs ou neutres ? Et quels moteurs déplacent le NPS.

## Tâche

J’ai assumé de transformer des réponses d’enquête brutes en une image sur laquelle l’équipe peut agir : ce que les clients ressentent vraiment et quels moteurs déplacent cette perception. L’objectif était une lecture récurrente, pas un rapport ponctuel.

## Actions

J’ai travaillé des données vers l’extérieur : d’abord collecter et nettoyer les réponses d’enquête, puis construire la métrique et la décomposer par moteur. J’ai calculé le NPS mensuel sur 18 mois d’enquête, ce qui donne une tendance plutôt qu’une lecture unique.

**Préparation des données.** J’ai fusionné les exports d’enquête en un seul jeu, ramené les échelles sur une échelle commune, écarté les réponses incomplètes et les doublons techniques, et rattaché les métadonnées client. J’ai vérifié que chaque répondant entre dans l’échantillon une seule fois.

**Métrique.** J’ai réparti les répondants en promoteurs, neutres et détracteurs, calculé l’indice principal par mois et lu la tendance. Dans la même passe, j’ai construit le NPS par moteur et la composition des promoteurs, pour que le score ne soit jamais lu isolément.

**Décomposition par moteur.** Pour chaque moteur, j’ai construit un NPS séparé — la part de promoteurs moins la part de détracteurs parmi ceux qui l’ont noté. Cela montre la contribution propre d’un moteur et rend les moteurs comparables entre eux.

**Validation.** J’ai vérifié la distribution des réponses entre vagues, écrêté les valeurs extrêmes et testé que la lecture tient sous une autre agrégation. J’ai ensuite confronté le résultat aux goulots identifiés dans les projets précédents du portefeuille.

## Résultat

- Le NPS reste proche de zéro : pic à **+12,9** (2024-10), plancher à **−1,8** (2024-09).
- **app_quality +30,3** et **produit +29,4** sont les moteurs les plus forts ; **frais −59,4** est la principale source d’insatisfaction.
- **onboarding −23,6** est cohérent avec le goulot KYC du projet 1.

## Recommandations

- Traiter la perception des frais (transparence, tarifs) — le plus gros négatif.
- Nettoyer l’activation (à rattacher au correctif KYC).
- S’appuyer sur la qualité de l’app comme force dans le discours.

## Documentation

- [GitHub → case-nps](https://github.com/NikitaBoyarkin/case-nps)
