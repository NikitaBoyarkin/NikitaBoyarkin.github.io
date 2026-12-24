---
title: Tableau de bord d’analytique produit (Streamlit)
description: "Un tableau de bord d’analytique produit sur un jeu SaaS synthétique (8 000 utilisateurs) : entonnoir AARRR, rétention par cohorte, revenu (MRR, ARPU, churn) et segmentation — 5 pages Streamlit."
star:
  situation: "Le portfolio montre tout le cycle AARRR sur un seul jeu de 8 000 utilisateurs synthétiques, et non une métrique isolée"
  task: "Construire les métriques pour qu’elles se lisent comme une histoire cohérente plutôt que comme des graphiques sans lien"
  action: "Graine déterministe et cache partagé : une seule base pour les pages Entonnoir, Rétention, Revenu et Segments ; 5 pages Streamlit"
  result: "Entonnoir, Rétention, Revenu et Segments lisent une base cohérente ; la même interface est devenue la couche de présentation du projet Supabase"
track: product
hero: images/streamlit.svg
ogImage: /images/og/streamlit.png
impact:
  - 8 000 utilisateurs synthétiques, de janvier 2024 à juin 2025, graine déterministe 42
  - "Entonnoir AARRR : app_open → signup → activate → start_trial → subscribe avec la chute à chaque étape"
  - Carte de chaleur de rétention par cohorte (mois d’inscription × mois depuis l’inscription)
  - "Revenu : croissance du MRR, MRR par offre, ARPU, churn de comptes"
  - "Segments : distributions, conversion et ARPU par segment, canal, pays et appareil"
tools:
  - Python
  - Streamlit
  - pandas / NumPy
github: https://github.com/NikitaBoyarkin/streamlit-app
date: 2026-08-14
updated: 2026-11-06
private: true
demo: demos/streamlit/index.html
diagram: "diagrams/streamlit-app.html"
diagramLabel: "Schéma d’architecture"
related:
  - /projects/supabase/
  - /posts/streamlit-dashboard-prototype/
---

## Situation

Un portfolio analytique doit montrer tout le cycle AARRR sur un jeu cohérent, pas une métrique isolée. Ce tableau de bord est une application autonome : la donnée est générée de façon déterministe, les métriques se reproduisent d’une exécution à l’autre, et la même interface est devenue plus tard la couche de présentation du projet Supabase.

## Tâche

Montrer le cycle complet de l’acquisition à la rétention sur un seul jeu de données : porter l’application, sa génération déterministe et la couche de métriques reproductible en dessous.

## Actions

Donnée : un jeu SaaS synthétique de 8 000 utilisateurs, de janvier 2024 à juin 2025, généré en mémoire avec une graine déterministe 42 et mis en cache par `@st.cache_data` — le jeu est identique d’une exécution à l’autre et partagé entre pages dans une session.

| Page | Ce qu’elle montre |
|------|---------------|
| Vue d’ensemble | Indicateurs (utilisateurs, payants, MRR, actifs à 30 jours, stickiness), tendance du DAU, inscriptions mensuelles, conversion par canal |
| Entonnoir | `app_open → signup → activate → start_trial → subscribe` avec la chute à chaque étape |
| Rétention | Carte de chaleur par cohorte (mois d’inscription × mois depuis l’inscription) |
| Revenu | Croissance du MRR, MRR par offre, ARPU, churn de comptes |
| Segments | Distributions, conversion et ARPU par segment, canal, pays et appareil |

## Résultat

Chaque question AARRR se lit sur une base cohérente : la graine déterministe fait que l’entonnoir, la rétention, le revenu et les segments parlent des mêmes utilisateurs, et les chiffres se vérifient. La même interface est devenue la couche de présentation du projet Supabase — seule la couche de données a changé.

## Ce que j’ai compris

Un tableau de bord convainc non par le nombre de graphiques mais parce qu’ils calculent tous depuis la même base. Tant que les pages d’entonnoir, de rétention et de revenu lisent un seul jeu sous une définition partagée de l’activité, un désaccord entre pages signale un bug de code plutôt qu’une autre lecture du produit. Le déterminisme n’est pas ici une commodité de débogage mais la condition sans laquelle une métrique ne peut même pas être discutée.

La seconde leçon est la séparation des couches, qui compte plus que le choix de bibliothèque : quand la couche de données passe d’un jeu généré à une base vive et que l’interface reste la même, il devient visible qu’un tableau de bord est un contrat entre la définition d’une métrique et son affichage — et ce contrat survit au changement de source.

## Limites

Les données sont synthétiques et générées en mémoire : les chiffres se reproduisent, mais ils ne décrivent aucun produit réel. La valeur du tableau de bord est la complétude du cycle et la cohérence des métriques entre pages, pas les valeurs elles-mêmes.

## Documentation

Version française courte : l’étude complète (mesures, code, limites) est dans la [version anglaise](https://nikitaboyarkin.github.io/en/projects/streamlit/).

- [GitHub → streamlit-app](https://github.com/NikitaBoyarkin/streamlit-app) — dépôt privé.
