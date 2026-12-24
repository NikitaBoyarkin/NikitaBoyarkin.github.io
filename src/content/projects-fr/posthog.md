---
title: TaskFlow — pipeline d’analytique produit avec PostHog
description: "Test d’onboarding sur un flux d’événements amorcé : complétion 55,9 % → 70,8 % (+26,6 %), χ² = 40,10, p < 0,0001 à un SRM de p = 0,90 ; 6,3 % des inscriptions complétées atteignent une offre payante."
star:
  situation: "Un portfolio analytique part d’habitude d’un CSV prêt à l’emploi ; celui-ci commence plus tôt — par l’instrumentation de l’application"
  task: "Définir des événements sans fuite de données personnelles, les faire arriver dans l’outil, et transformer des événements bruts en décisions"
  action: "Catalogue d’événements typé, nettoyage des données personnelles ; A/B avec chi-deux, uplift, intervalle de Wilson, SRM ; miroir SQL, tableau de bord Streamlit, CI, Docker"
  result: "Test d’onboarding sur un flux amorcé : complétion 55,9 % → 70,8 % (+26,6 %, χ² = 40,10, p < 0,0001, SRM p = 0,90), et 6,3 % des inscriptions complétées atteignent une offre payante"
track: product
hero: images/posthog.svg
ogImage: /images/og/posthog.png
impact:
  - Catalogue d’événements typé (source unique de vérité) et capture PostHog (capture, identify, group) avec nettoyage des données personnelles
  - Drapeau de fonctionnalité → variante d’onboarding A/B ; analyse A/B avec chi-deux, uplift, intervalle de Wilson et contrôle SRM
  - Rétention par cohorte à J+n, délai de conversion, revenu et LTV, conversion première fonctionnalité → offre payante
  - Les mêmes métriques en SQL (référence BI et entretien) et un tableau de bord Streamlit interactif
  - "A/B d’onboarding : 55,9 % → 70,8 % (+26,6 % relatif), χ² = 40,10, p < 0,0001, SRM p = 0,90 — répartition propre"
  - "Entonnoir jusqu’à l’argent : 6,3 % des inscriptions complétées atteignent une offre (107 sur 1 709), 1 712 $ de revenu à 1,00 $ d’ARPU ; délai médian inscription → première action clé de 2,0 h"
  - CI (pytest et ruff), Docker et render.yaml pour un déploiement en un clic
tools:
  - Python
  - PostHog
  - FastAPI
  - Streamlit
  - pandas / matplotlib
  - pytest / ruff
  - Docker
github: https://github.com/NikitaBoyarkin/posthog-saas-analytics
date: 2026-08-14
updated: 2026-11-01
private: true
demo: demos/posthog/index.html
diagram: "diagrams/posthog-saas-analytics.html"
diagramLabel: "Schéma de flux de données"
related:
  - /projects/supabase/
---

## Situation

La plupart des portfolios analytiques partent d’un CSV prêt à l’emploi. Ce projet commence plus tôt, par l’instrumentation d’une application : définir des événements sans fuite de données personnelles, les faire arriver dans l’outil d’analytique, et transformer des événements bruts en décisions. Le pipeline couvre tout le cycle — générer du trafic, capturer les événements, analyser, restituer, déployer.

## Tâche

Travailler depuis l’instrumentation plutôt que depuis un export fourni : porter le plan d’événements, le chemin de capture, puis l’analyse et le tableau de bord qui transforment les événements en décisions.

## Actions

```
app/                SaaS de démonstration (FastAPI + Jinja2) : routes et capture côté serveur
  analytics/        catalogue d’événements typé · enrobage PostHog (nettoyage) · drapeau
scripts/            simulate_events.py — 30 jours de trafic d’entonnoir réaliste
analysis/           entonnoir · cohorte · A/B · revenu et LTV · délai de conversion · usage · SQL
dashboard/          tableau de bord Streamlit interactif
```

- **Instrumentation.** Un catalogue d’événements typé comme source unique de vérité, capture côté serveur, nettoyage des données personnelles.
- **A/B.** Drapeau de fonctionnalité → variante d’onboarding ; chi-deux, uplift, intervalle de Wilson, contrôle SRM.
- **Métriques.** Entonnoir, rétention par cohorte à J+n, délai de conversion, revenu et LTV, conversion première fonctionnalité → offre payante.
- **Miroir SQL.** Les mêmes métriques en SQL, comme référence pour la BI et les entretiens.
- **Ingénierie.** pytest et ruff en CI, Dockerfile, render.yaml pour un déploiement en un clic.

## Résultat

La valeur tient à la complétude du cycle. Le catalogue typé et le nettoyage séparent l’instrumentation de production d’une démonstration : les événements sont définis à un seul endroit, aucune donnée personnelle ne fuit, et les métriques se reproduisent en Python comme en SQL.

- **Onboarding :** complétion 55,9 % → 70,8 % (+26,6 % relatif), χ² = 40,10, p < 0,0001 à un SRM de p = 0,90 — des seaux inégaux n’expliquent pas l’effet.
- **Argent et vitesse :** 6,3 % des inscriptions complétées atteignent une offre payante (107 sur 1 709) pour 1 712 $ de revenu à 1,00 $ d’ARPU ; le délai médian entre inscription et première action clé est de 2,0 h.

## Ce que j’ai compris

Une métrique n’est pas un nombre dans un tableau de bord mais une définition avec une adresse. Tant que les événements sont typés et vivent dans un catalogue, l’entonnoir, la cohorte et l’A/B comptent la même chose ; dès que la définition se disperse en requêtes ponctuelles, chaque nombre devient une version sans rien pour la contrôler. La confiance dans une métrique découle de la discipline d’instrumentation, pas du soin de l’analyste.

La seconde leçon est la symétrie du reporting. Refaire le même calcul en Python et en SQL n’est pas une duplication mais un contrôle : un désaccord entre les deux est un bug trouvé, pas une licence pour choisir le résultat commode. Le contrôle SRM est la même logique un cran plus haut : avant d’expliquer un effet, vérifier que les groupes comparés sont comparables.

## Limites

Le trafic vient d’un simulateur, pas d’utilisateurs réels : le flux est amorcé, donc chaque chiffre démontre les méthodes plutôt qu’un résultat de production. La valeur est la discipline d’instrumentation et le cycle complet, où chaque étape se reproduit.

## Documentation

Version française courte : l’étude complète (mesures, code, limites) est dans la [version anglaise](https://nikitaboyarkin.github.io/en/projects/posthog/).

- [GitHub → posthog-saas-analytics](https://github.com/NikitaBoyarkin/posthog-saas-analytics) — dépôt privé.
