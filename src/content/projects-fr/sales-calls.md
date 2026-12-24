---
title: Tableau de bord des appels commerciaux
description: "Un tableau de bord Streamlit pour des appels commerciaux par IA sur 16 891 appels : entonnoir en 4 étapes, fuite par type et plongée dans les transcriptions."
star:
  situation: "Un flux d’appels par IA est un entonnoir en 4 étapes sur 16 891 appels synthétiques ; l’export ne dit pas quelle étape perd le client"
  task: "Sortir la décomposition des appels de la relecture manuelle et nommer l’étape de l’entonnoir qui perd le plus de clients"
  action: "Étiquettes d’étape tirées des marqueurs du script modélisé, fuite décomposée par type, perte de contacts pondérée, engagement par heure"
  result: "Une réponse en une minute : quelle étape perd le client et quoi corriger ; l’entonnoir produit la perte de contacts pondérée et un premier scénario d’A/B"
track: analytics
hero: images/sales-calls.svg
ogImage: /images/og/sales-calls.png
impact:
  - "16 891 appels synthétiques, étiquetage déterministe par marqueurs du script"
  - "Entonnoir en 4 étapes : accueil → offre → rendez-vous → qualification"
  - "Fuite principale décomposée par type (silence, raccrochage, refus) et perte de contacts pondérée"
  - "Engagement par heure et par jour — quand appeler"
  - "Point d’accroche pour étiquetage LLM (llm_labels.csv) — le pipeline reste reproductible sans lui"
tools:
  - Python
  - Streamlit
  - pandas
github: https://github.com/NikitaBoyarkin/sales-calls-dashboard
date: 2026-06-16
updated: 2026-06-16
demo: demos/sales-calls/index.html
related:
  - /projects/streamlit/
  - /posts/streamlit-dashboard-prototype/
---

## Situation

Un flux d’appels par IA est un entonnoir : accueil → offre → rendez-vous → qualification. L’export de production stocke les appels mais ne dit pas à quelle étape le bot perd le client. L’objectif est de transformer l’export brut en réponse en une minute : où se situe la fuite, pour quelles raisons, quand appeler, et quoi corriger — le script, le moment ou la qualité du bot.

## Tâche

Faire dire à l’export l’étape où le bot perd les gens : cartographier la fuite, ses raisons et le correctif côté script, moment d’appel et qualité du bot.

## Actions

| Bloc | Ce qu’il répond |
|-------|-----------------|
| Indicateurs et entonnoir | vue d’ensemble et emplacement de la cassure principale |
| Décomposition de l’étape 1 | la fuite principale par type : silence, raccrochage, refus |
| Où agir | transitions de l’entonnoir par perte de contacts pondérée |
| Réactions clients | ce qu’il faut corriger dans le script, à partir de la queue engagée |
| Quand appeler | engagement par heure et par jour |
| Qualité du bot | défauts prêts à l’emploi : bug d’industrie, bouclage, temps mort |
| Plongée dialogue | filtrer une tranche et lire les transcriptions de décrochage |

L’étiquetage est déterministe : le script étant modélisé, l’étape atteinte se lit dans les marqueurs des réponses du bot — accueil et consentement, offre, rendez-vous, qualification. La raison du décrochage à l’étape 1 et le type de réaction sont des heuristiques de texte. Aucun LLM n’intervient dans le pipeline, tout est reproductible ; un fichier `llm_labels.csv` placé à côté est fusionné automatiquement si l’on veut renforcer l’étiquetage des réactions.

Le jeu `data/calls_demo.csv` est **entièrement synthétique** : produit par `make_demo_data.py`, déterministe sur une graine fixe, sans aucun numéro, nom ou enregistrement réel. Les chiffres reproduisent la *forme* d’un export de production typique, donc le tableau de bord raconte une histoire réaliste sur des données sûres.

## Résultat

Le tableau de bord donne une réponse en une minute : quelle étape perd le client et quoi corriger. L’étiquetage déterministe, sans LLM sur le chemin critique, rend les chiffres vérifiables. L’entonnoir produit un point de croissance — la perte de contacts pondérée et un premier scénario d’A/B.

## Ce que j’ai compris

Quand le script est modélisé, l’étape de l’entonnoir se lit dans la transcription de façon déterministe, ce qui supprime la raison principale de relire les appels à la main. La valeur du tableau de bord n’est pas le graphique mais le déplacement : au lieu de « quelqu’un a écouté les appels », on a « le pipeline les étiquette de la même façon à chaque fois ».

La seconde leçon : l’entonnoir montre où est la fuite, la perte de contacts pondérée montre où la corriger rapporte le plus. Comparer les étapes en effectifs bruts enverrait l’effort vers la plus grosse étape, pas vers celle qui coûte le plus d’occasions manquées.

## Limites

Le jeu est synthétique et les étiquettes viennent des marqueurs d’un script modélisé : sur un bot vivant aux réponses plus libres, les heuristiques demanderaient une révision. La valeur de la fiche est la méthode de décomposition d’un export sur données sûres, pas les valeurs d’entonnoir. Le tableau de bord est bâti sur une fourche d’un dépôt de base (`vmamaevawork-bit/sales-calls-dashboard`) : la couche analytique est la mienne, l’échafaudage d’origine ne l’est pas.

## Documentation

Version française courte : l’étude complète (mesures, code, limites) est dans la [version anglaise](https://nikitaboyarkin.github.io/en/projects/sales-calls/).

- [GitHub → sales-calls-dashboard](https://github.com/NikitaBoyarkin/sales-calls-dashboard)
