---
title: "Calibrer les méthodes A/B par simulation : vérifier une méthode avant la production"
date: 2026-08-05
updated: 2026-08-23
category: guide
image: /images/og/ab-calibration-simulation.png
tags:
  - ab-testing
  - statistics
  - python
excerpt: "Une p-value sortie d'un manuel ne prouve pas une méthode — une simulation, si. Comment éprouver chaque module A/B par un contrôle A/A sous l'hypothèse nulle et une courbe de puissance sous l'effet : CUPED, peeking, métriques de ratio, mSPRT."
related:
  - /projects/ab/
  - /posts/bayesian-ab-testing/
  - /projects/volta/
keywords:
  - calibrer méthodes A/B par simulation
  - erreur de type I test A/A
  - courbe de puissance A/B
  - réduction de variance CUPED
  - erreur de type I peeking
  - mSPRT toujours valide
draft: false
---

## Version courte

Les méthodes statistiques se vendent sur des promesses asymptotiques : « avec de grands échantillons, le t-test se comporte ainsi ».

Mais en test A/B produit, on ne travaille presque jamais dans les conditions où ces promesses ont été démontrées : on regarde les données en cours d'expérience, on compare des métriques de ratio (CTR, RPC), on ajoute des covariables, on découpe par segments.

La seule façon honnête d'apprendre comment une méthode se comportera sur vos données, c'est de la lancer sur une simulation dont l'effet vrai est connu. Deux tests obligatoires par module :

- **Test A/A sous l'hypothèse nulle** : aucun effet ; on vérifie que la part de résultats « significatifs » vaut ≈ α (0,05 en général), et non 0,12.
- **Courbe de puissance sous un effet réel** : un effet existe ; on vérifie que la méthode le détecte avec la probabilité attendue, au lieu de rester muette.

## Exemple

Une simulation A/A sur 1 000 tirages : deux groupes identiques sont chargés, on compte la part de p < 0,05.

```python
import numpy as np
from scipy import stats

rng = np.random.default_rng(42)
N = 10_000
alpha = 0.05

hits = 0
for _ in range(1_000):
    a = rng.normal(0, 1, N)
    b = rng.normal(0, 1, N)
    _, p = stats.ttest_ind(a, b)
    hits += p < alpha

print(f"Type I error: {hits / 1_000:.3f} (target <= {alpha})")
```

Courbe de puissance : la même boucle, mais le groupe B reçoit un effet `d`, et l'on trace la part de résultats significatifs en fonction de `d`.

```python
effects = np.linspace(0, 0.15, 16)
powers = []
for d in effects:
    hits = 0
    for _ in range(500):
        a = rng.normal(0, 1, N)
        b = rng.normal(d, 1, N)
        _, p = stats.ttest_ind(a, b)
        hits += p < alpha
    powers.append(hits / 500)
```

La courbe le montre : un effet de 0,05 à N = 10 000 est détecté presque toujours, un effet de 0,01 presque jamais. C'est la réponse à « l'échantillon est-il assez grand » — sans aucun recours à l'asymptotique.

## Comment l'écrire

1. **Un générateur à vérité connue.** Toujours avec une graine, un effet vrai connu (0 ou `d`), des exécutions reproductibles.
2. **Contrôle sous l'hypothèse nulle (A/A).** Lancer à effet = 0. La part de résultats significatifs doit rester dans le bruit autour de α. Une dérive vers le haut signifie que la méthode invente une significativité qui n'existe pas.
3. **Contrôle de puissance et de couverture.** Lancer à l'effet `d`, pris dans une plage réaliste. La part de résultats significatifs, c'est la puissance. S'y ajoute la « couverture » des intervalles de confiance : l'intervalle doit contenir la valeur vraie dans ~95 % des exécutions.
4. **Faire tourner les cas particuliers de votre vrai pipeline.** Pas un t-test abstrait, mais les transformations exactes de la production : CUPED, métrique de ratio, découpes par segment, correction de comparaisons multiples.

## Comment le comprendre

### Pourquoi le peeking naïf gonfle l'erreur de type I

Si vous regardez les données chaque jour et arrêtez dès que p < 0,05, la chance de voir une « significativité » sous l'hypothèse nulle augmente. Au 100e jour, cela arrive presque sûrement. Les correctifs formels sont les frontières de dépense d'alpha (Pocock, O'Brien–Fleming) ou les méthodes toujours valides (mSPRT), qui ne pénalisent pas l'arrêt précoce.

### Ce que CUPED apporte réellement

CUPED utilise une covariable mesurée avant la randomisation (rétention pré-test, nombre de sessions) pour retirer du bruit à la variable de résultat. La variance de l'effet se réduit de `(1 − ρ²)`, où ρ est la corrélation covariable–résultat. À ρ = 0,7, l'erreur type baisse d'environ 29 % — comme si l'on ajoutait ~2× d'échantillon sans le recruter.

### Les métriques de ratio cassent le t-test naïf

CTR = clics / impressions. Si l'on somme les clics et les impressions pour comparer « par utilisateur », l'erreur type est biaisée : le dénominateur est aléatoire. La bonne voie est la méthode delta : de l'asymptotique obtenue par un développement de Taylor. Un t-test naïf par unité signalera une « significativité » là où il n'y en a pas.

### mSPRT : regardez quand vous voulez

mSPRT (mixture Sequential Probability Ratio Test) est construit pour que la probabilité d'un faux positif reste contrôlée quel que soit le nombre d'analyses intermédiaires. Non pas « regardez moins souvent », mais « vous pouvez regarder autant que vous voulez ».

## Astuces

- Un test A/A est une calibration, pas un rituel : si le type I vaut 0,12, la méthode est cassée, ce n'est pas « juste du bruit ».
- Simulez sur votre propre distribution (revenu lognormal, impressions discrètes), pas sur une gaussienne — sinon vous calibrez pour le produit de quelqu'un d'autre.
- Vérifiez le scénario favorable et la dégradation : petits échantillons, événements rares, groupes déséquilibrés.
- Vérifiez la couverture des intervalles séparément de la puissance : un intervalle peut être « étroit et faux ».
- Après tout changement de méthode, refaites toute la calibration — une retouche à l'erreur type casse tout ce qui est en aval.

## En pratique

Dans la [boîte à outils de méthodologie A/B](/projects/ab/), chacun des 15 modules suit cette recette : générateur avec graine, contrôle A/A, courbes de puissance et de couverture.

Le résultat n'est pas « utilisez le t-test » mais un ensemble de choix vérifiés : contrôle SRM à l'entrée, CUPED, méthode delta pour le CTR, frontières de dépense d'alpha, effets par segment avec correction de Benjamini–Hochberg, contrôles de nouveauté et de primauté. Les tests vivent dans le dépôt et repassent en intégration continue — une méthode ne peut pas pourrir en silence sans que personne ne le remarque.

## Questions-réponses d'entretien

<details>
<summary>Comment s'assurer qu'une nouvelle méthode d'analyse A/B fonctionne ?</summary>

On la lance sur une simulation à vérité connue. Le premier test est A/A : à effet nul, la part de résultats « significatifs » doit rester dans le bruit autour de α (0,05 en général).

Le second est la puissance et la couverture : à un effet réaliste, la méthode doit le détecter avec la probabilité attendue, et les intervalles de confiance doivent contenir la valeur vraie dans ~95 % des exécutions. Calibrez sur votre propre distribution de données, cas particuliers de production inclus (métriques de ratio, peeking, découpes par segment).

— Nikita Boyarkin
</details>

<details>
<summary>Pourquoi le peeking naïf est-il dangereux, et que faire ?</summary>

Avec un suivi constant de la p-value, la chance de voir une « significativité » sous l'hypothèse nulle augmente à chaque analyse — à la fin de l'expérience, elle est loin des 5 % annoncés.

Soit des frontières de dépense d'alpha (Pocock, O'Brien–Fleming), qui répartissent le budget d'erreur entre les analyses à l'avance, soit des méthodes toujours valides comme mSPRT, qui autorisent une analyse à tout moment sans pénalité. Les deux approches se vérifient par la même simulation A/A.

— Nikita Boyarkin
</details>

## Liens

- [Boîte à outils de méthodologie A/B](/projects/ab/) — 15 modules calibrés par simulation
- [Volta, néobanque](/projects/volta/) — appliqué de bout en bout : CUPED + test A/A + Bonferroni
- [Pourquoi nous sommes passés au test A/B bayésien](/posts/bayesian-ab-testing/) — une autre lecture du peeking
