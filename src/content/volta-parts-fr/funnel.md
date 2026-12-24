---
title: "Volta — Analyse d’entonnoir"
description: "L’entonnoir d’activation de la néobanque : le KYC est le goulot à 56,6 % de conversion d’étape, l’inscription perd le plus en absolu (2 682). Vue par canal et par plateforme."
star:
  situation: "Premier projet de la boucle discover : où « Volta » perd ses utilisateurs à l’activation"
  task: "Assumer la reproductibilité du jeu de données et la mesure de la perte étape par étape, pas une estimation agrégée"
  action: "Conversion d’étape et perte absolue et relative à chaque étape, chi-deux par canal, iOS contre Android"
  result: "KYC — 56,6 % de conversion d’étape ; inscription — 2 682 utilisateurs ; 1 269 sur 10 000 atteignent la première transaction"
part: funnel
order: 1
layer: core
impact:
  - "KYC Complete — plus forte perte relative (56,6 %)"
  - "Inscription — plus forte perte absolue (2 682, 73,2 %)"
  - "Parrainage +11,7 pp contre le paid social ; iOS 13,6 % contre Android 11,7 %"
tools:
  - "Python"
  - "pandas / NumPy"
  - "SciPy / Statsmodels"
  - "scikit-learn"
  - "Matplotlib / Seaborn"
  - "uv + ruff"
charts:
  - "onboarding-funnel"
  - "funnel-waterfall"
  - "funnel-age-heatmap"
  - "channel-end-to-end-conversion"
github: https://github.com/NikitaBoyarkin/case-funnel
---

# Volta — Analyse d’entonnoir

## Situation

Premier projet de la boucle **discover** : trouver où la néobanque fictive « Volta » perd ses utilisateurs à l’activation. Les données sont synthétiques, issues d’un générateur à graine, donc reproductibles en CSV.

## Tâche

J’ai assumé la reproductibilité du jeu de données et la mesure de la perte étape par étape, plutôt qu’une estimation agrégée.

## Actions

J’ai décomposé l’entonnoir étape par étape pour que la perte soit visible à chaque transition, et pas seulement au bout du parcours.

- **Assemblage des données.** Événements d’activation construits depuis le générateur à graine et mis en forme en table « utilisateur × étape × statut », pour que les étapes soient comparables entre elles.
- **Métriques d’étape.** Pour chaque transition, la conversion d’étape et deux pertes : absolue (combien de personnes partent) et relative (quelle part échoue).
- **Découpes.** Comparaison des plateformes (iOS contre Android) et des canaux d’acquisition (parrainage contre paid social) à chaque étape, pour voir exactement où les trajectoires divergent.
- **Test de différence.** Écart entre canaux vérifié par un test du chi-deux, et non à l’œil sur des moyennes.
- **Visualisation.** Entonnoir, cascade de pertes et heatmap par âge, pour que le goulot se lise d’un coup d’œil.
- **Qualité des données.** Vérification que la progression est monotone (personne ne valide le KYC sans s’inscrire) et absence de doublons — sinon les étapes de l’entonnoir ne se réconcilient pas.
- **Outillage.** Python et pandas/NumPy pour l’agrégation, SciPy/Statsmodels pour le test, Matplotlib/Seaborn pour les graphiques ; le générateur étant à graine, un run reproduit exactement le même jeu.

## Résultat

- **KYC Complete** — plus forte perte relative : **56,6 % de conversion d’étape** (2 781 sur 4 917).
- **Inscription** — plus forte perte absolue : **2 682 utilisateurs, 73,2 % de conversion d’étape**.
- **Parrainage** convertit **+11,7 pp** mieux que le paid social ; **iOS** devance Android (**13,6 % contre 11,7 %**).
- Seuls **1 269 sur 10 000** atteignent la première transaction (12,7 %) — l’entonnoir perd environ 87 %.

## Recommandations

- Refaire l’UX du KYC — barre de progression (validée au projet 2), aides photo en temps réel.
- Simplifier l’inscription — A/B sur la suppression du champ téléphone (plus forte perte absolue).
- Renforcer le parrainage et réallouer 15 % du budget paid social.
- Lancer un sprint Android — audit QA pour combler l’écart avec iOS.

## Documentation

- [GitHub → case-funnel](https://github.com/NikitaBoyarkin/case-funnel)
