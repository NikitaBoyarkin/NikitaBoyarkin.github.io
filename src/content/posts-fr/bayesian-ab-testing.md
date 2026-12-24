---
title: "Pourquoi nous sommes passés au test A/B bayésien"
date: 2025-03-15
updated: 2026-08-25
category: decision-log
image: /images/og/bayesian-ab-testing.png
tags:
  - ab-testing
  - bayesian
  - statistics
  - article
excerpt: "Les p-values fréquentistes ont nourri une culture du peeking : 34 sur 127 expériences montraient une significativité, puis s'inversaient. Comment l'inférence bayésienne a changé le workflow."
related:
  - /projects/ab/
  - /posts/rfm-segmentation-practical/
  - /posts/cohort-retention-guide/
  - /posts/telegram-reporting-bot/
keywords:
  - test A/B bayésien
  - erreur peeking p-value
  - probability of direction A/B
draft: false
---

Sur l'année 2024, l'équipe a mené 127 expériences. 34 ont montré une significativité précoce, puis se sont inversées une fois la taille d'échantillon prévue atteinte. Le coût : des lancements reportés, des parties prenantes déçues et une méfiance grandissante envers les données. Cette note est un decision-log : pourquoi nous sommes passés de la p-value fréquentiste à l'inférence bayésienne.

## Version courte

Ce post explique pourquoi l'équipe a abandonné la p-value fréquentiste au profit de l'inférence bayésienne. Il décompose la mécanique du peeking, la métrique Probability of Direction et un exemple minimal sous PyMC. Le lecteur obtient une comparaison des approches fréquentiste et bayésienne, ainsi que des critères pratiques pour choisir entre elles — selon la durée de l'expérience, le nombre de métriques et les exigences d'interprétation.

## Le problème du peeking

L'approche fréquentiste classique suppose une taille d'échantillon fixe, définie avant le lancement de l'expérience. Chaque fois que vous consultez les résultats avant d'atteindre cette taille, vous gonflez l'erreur de type I. En pratique : « p < 0.05 sur la moitié de l'échantillon » n'est pas une preuve, c'est une loterie.

Nous avons essayé le sequential testing avec les frontières d'O'Brien–Fleming. Cela aide, mais les maths sont opaques pour les product managers : « pourquoi p < 0.05 maintenant, alors qu'on ne peut pas s'arrêter ? » — difficile à expliquer.

<iframe src="/demos/bayesian/index.html" title="Peeking de la p-value vs posterior bayésien : faites varier la taille d'échantillon et comparez le comportement de chaque métrique" height="460" loading="lazy" style="width:100%;border:0;border-radius:10px"></iframe>

## L'alternative bayésienne

L'inférence bayésienne ne répond pas à « y a-t-il un effet », mais à « quelle est la probabilité que l'effet soit positif ». Cette reformulation change la communication avec le produit.

La métrique clé est la **Probability of Direction (PoD)** : la probabilité que le traitement soit meilleur que le contrôle. PoD = 0,97 se lit comme « avec une probabilité de 97 % la variante B est meilleure ». Le product manager comprend cela sans cours de statistiques.

Un exemple minimal sous PyMC — comparaison de deux conversions via des priors bêta :

```python
import pymc as pm
import arviz as az

# Succès et tentatives par groupe
ctrl_s, ctrl_n = 320, 5000
trt_s,  trt_n  = 380, 5000

with pm.Model() as m:
    # Priors uniformes — sans hypothèses fortes
    p_ctrl = pm.Beta("p_ctrl", alpha=1, beta=1)
    p_trt  = pm.Beta("p_trt",  alpha=1, beta=1)
    # Vraisemblances — binomiales
    pm.Binomial("y_ctrl", n=ctrl_n, p=p_ctrl, observed=ctrl_s)
    pm.Binomial("y_trt",  n=trt_n,  p=p_trt,  observed=trt_s)
    # Différence et probabilité d'un effet positif
    delta = pm.Deterministic("delta", p_trt - p_ctrl)
    trace = pm.sample(2000, tune=1000, random_seed=42)

# Probability of Direction
pod = (trace.posterior["delta"] > 0).mean()
print(f"PoD = {float(pod):.3f}")
```

`az.summary(trace)` affichera les moyennes a posteriori, les HDI et la probabilité de direction. L'essentiel : le posterior se met à jour en douceur à mesure que les données arrivent, sans seuil « significatif / non significatif ».

## En pratique

Dans le projet [volta-banking](https://github.com/NikitaBoyarkin) — test A/B de la barre de progression KYC — j'ai utilisé l'approche **fréquentiste** : chi-square test sur la complétion du KYC, MDE +5 pp, α = 0,05, power = 80 %, durée de 28 jours, taille d'échantillon fixe. Plus un bootstrap 95 % CI sur la différence de conversion. Résultat : +4,82 pp, p < 0,0001, effet confirmé sur 7 segments sur 11.

Pourquoi pas Bayesian dans ce test précis :

- MDE et taille d'échantillon validés à l'avance avec les parties prenantes — le peeking est exclu par la procédure, non par la statistique.
- Un seul critère principal, courte durée — le test fréquentiste est plus rapide et plus compréhensible pour l'équipe.
- Le bootstrap CI a donné une estimation de l'effet lisible pour le business, sans MCMC.

Où Bayesian aurait été plus honnête :

- Expériences longues où les parties prenantes consultent chaque semaine — le peeking est inévitable, PoD résiste aux inspections répétées.
- Plusieurs métriques liées — un modèle hiérarchique bayésien les traite ensemble, sans corrections de Bonferroni.
- Arrêts anticipés — quand il faut décider « continuer ou non » avant la fin prévue, le posterior donne la probabilité de l'effet à l'instant présent.

Dans les deux cas, l'essentiel n'est pas la méthode, mais la discipline : fixez à l'avance l'hypothèse, la métrique primaire, le MDE et la durée. Sans cela, même Bayesian ne sauvera rien.

## Questions-réponses d'entretien

<details>
<summary>❓ En quoi le test A/B bayésien diffère-t-il de l'approche fréquentiste sur la question à laquelle chacune répond ?</summary>

L'approche fréquentiste répond « quelle est la probabilité d'observer des données aussi extrêmes, ou plus, sous l'hypothèse que l'hypothèse nulle est vraie » — c'est la p-value ; elle ne dit rien de la probabilité de l'hypothèse.

L'approche bayésienne répond « quelle est la probabilité que l'effet soit positif, compte tenu des données et des priors » — c'est une affirmation directe sur le paramètre.

La différence est fondamentale : la p-value porte sur les données à hypothèse fixée, le posterior sur l'hypothèse à données fixées.

— Nikita Boyarkin
</details>

<details>
<summary>❓ Qu'est-ce que le peeking et pourquoi gonfle-t-il l'erreur de type I ?</summary>

Le peeking consiste à vérifier la p-value à plusieurs reprises avant d'atteindre la taille d'échantillon prévue. À α = 0,05, chaque vérification donne 5 % de chance d'un faux positif si l'hypothèse nulle est vraie. Avec k vérifications, la probabilité d'au moins un faux déclenchement croît comme `1 − (1 − α)^k` — avec 10 vérifications, environ 40 %.

Solutions : une taille d'échantillon fixe et une décision prise à son atteinte, le sequential testing avec frontières corrigées (O'Brien–Fleming, alpha-spending), ou un posterior bayésien qui se met à jour correctement lors des inspections.

— Nikita Boyarkin
</details>

<details>
<summary>❓ Comment choisir un prior pour un test A/B bayésien, et que se passe-t-il avec des données faibles ?</summary>

Données faibles : peu d'observations ou un événement rare. Le prior détermine alors la conclusion. Beta(1,1) est uniforme, non informatif, un point de départ sûr.

Si l'on dispose d'une conversion historique, prenez un prior informatif (par exemple une Beta dont la moyenne égale la conversion historique). Anti-patron : un prior très étroit et fort sur de petites données — il écrasera les observations.

Règle : sur un petit échantillon, indiquez explicitement le prior et faites une analyse de sensibilité (vérifiez la conclusion avec deux priors différents).

— Nikita Boyarkin
</details>

<details>
<summary>❓ Dans quels cas le test A/B bayésien est-il inférieur à l'approche fréquentiste ?</summary>

1. **Taille d'échantillon fixe validée à l'avance** — si le MDE, la durée et le critère d'arrêt sont approuvés avant le lancement, le test fréquentiste est plus simple et moins coûteux en calcul.
2. **Un seul critère principal, expérience courte** — le test z/χ² classique ne nécessite pas d'échantillonnage MCMC et est compréhensible par tout DS sans bagage bayésien.
3. **Exigences réglementaires / d'audit** — dans certains secteurs (pharmacie, fintech sous supervision), l'approche fréquentiste reste la norme de facto, et un posterior bayésien peut ne pas passer la validation.
4. **Transparence de l'analyse de puissance** — pour un test fréquentiste, la power et le MDE se calculent analytiquement ; pour le bayésien, par simulations, ce qui est plus difficile à communiquer.

En résumé : Bayesian n'est pas une balle d'argent, mais un outil pour les scénarios avec peeking, métriques multiples et besoin d'interprétabilité pour des parties prenantes non techniques.

— Nikita Boyarkin
</details>

## Conclusion

Le passage à l'inférence bayésienne n'annule pas la discipline de l'expérimentation, mais change la langue dans laquelle la data science parle au produit. Au lieu de « p < 0,05 — significatif, p ≥ 0,05 — non significatif » apparaît un continuum de probabilités, résistant aux inspections répétées et compréhensible sans cours de statistiques.

| Critère | Approche fréquentiste | Approche bayésienne |
|---|---|---|
| Question | Quelle est la probabilité de telles données sous H₀ ? | Quelle est la probabilité de l'effet compte tenu des données ? |
| Résistance au peeking | Faible (gonfle α) | Élevée (le posterior se met à jour correctement) |
| Interprétation pour le produit | p-value, intervalles de confiance | PoD, HDI, probabilité de l'effet |
| Métriques multiples | Corrections (Bonferroni, FDR) | Modèles hiérarchiques sans corrections |
| Arrêt anticipé | Sequential testing + frontières | Posterior sur les données courantes |
| Complexité de calcul | Faible (formules analytiques) | Moyenne (MCMC / variational inference) |
| Analyse de puissance | Analytique | Par simulations |

**Quand choisir quoi :**

- **Bayesian** — expériences longues, peeking inévitable, plusieurs métriques liées, besoin d'une interprétation business « avec une probabilité de X % ».
- **Frequentist** — test court avec un seul critère, MDE validé, exigences réglementaires, équipe sans expérience bayésienne.

Dans les deux cas, l'essentiel reste l'hypothèse, la métrique primaire et la taille de l'effet, fixées avant le lancement. Sans cela, ni la p-value ni le posterior ne sauveront quoi que ce soit.
