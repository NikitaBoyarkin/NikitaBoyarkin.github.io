---
title: Analytique produit et A/B sur Supabase
description: "Analytique complète sur Supabase : un A/B amorcé fait passer la conversion de +11,1 pp (p ≈ 1,7e-10), avec un tableau de bord Streamlit qui lit les données vives via RLS."
star:
  situation: "Les portfolios analytiques montrent des métriques sur un CSV propre ; le difficile est l’analytique inscrite dans un vrai produit multi-tenant"
  task: "Prendre en charge le multi-tenant de bout en bout : authentification, isolation par organisation, ingestion des événements et résultat d’expérience calculé dans la base"
  action: "Des vues SQL calculent entonnoir, cohorte, MRR et DAU ; v_results calcule l’A/B en base ; la RLS isole les lignes par organisation"
  result: "A/B conclu sur un flux amorcé : contrôle 29,6 % contre 40,7 % pour le traitement, +11,1 pp à p ≈ 1,7e-10 (chi-deux) ; métriques calculées dans la base vive pour tout client"
track: product
hero: images/supabase.svg
ogImage: /images/og/supabase.png
impact:
  - "Bout en bout : interface Streamlit, Postgres sur Supabase et ingestion par Edge Function (authentification par clé d’API)"
  - Row Level Security sur chaque table — un utilisateur ne voit que les lignes de son organisation
  - Les vues SQL calculent entonnoir, cohorte, MRR, DAU, conversion par canal — le tableau de bord met en forme, il n’agrège pas
  - "Résultat d’A/B en base : contrôle 29,6 % contre 40,7 % pour le traitement, p ≈ 1,7e-10 (chi-deux)"
tools:
  - Python
  - Streamlit
  - Supabase (Postgres + RLS + Edge Functions)
  - SQL
  - supabase-py
github: https://github.com/NikitaBoyarkin/supabase-product-analytics
date: 2026-08-14
updated: 2026-11-06
demo: demos/supabase/index.html
diagram: "diagrams/supabase-product-analytics.html"
diagramLabel: "Schéma d’architecture"
related:
  - /projects/streamlit/
---

## Situation

La plupart des portfolios analytiques montrent des métriques sur un CSV propre. Le difficile reste invisible : comment l’analytique s’insère dans un vrai produit multi-tenant — authentification, isolation des données par organisation, chemin d’ingestion des événements, et une expérience dont le résultat se calcule dans la base et non dans un notebook.

## Tâche

Montrer l’analytique à l’intérieur d’un produit plutôt qu’à côté : prendre en charge le multi-tenant — authentification, isolation par organisation, ingestion, et résultat d’expérience calculé en base.

## Actions

- **Schémas.** `analytics` (organisations, clés d’API, utilisateurs, événements, abonnements, membres) et `experiments` (expériences, variantes, affectations, métriques).
- **Analytique en base.** Des vues SQL calculent entonnoir, rétention par cohorte, MRR, DAU et conversion par canal (`sql/002_views.sql`) : le tableau de bord met en forme, il n’agrège pas.
- **A/B en base.** `experiments.v_results` calcule par variante les affectés, les convertis et la conversion ; le chi-deux s’exécute par-dessus dans le tableau de bord.
- **Ingestion.** L’Edge Function valide une clé d’API (hachage SHA-256, jamais en clair) et insère l’événement via une fonction `security definer`.
- **Sécurité.** Chaque table a la Row Level Security activée : un utilisateur ne voit que les lignes de son organisation, donc le tableau de bord peut être exposé à de vrais utilisateurs et pas seulement lancé en local.

## Résultat

L’analytique est calculée là où vivent les données : les vues SQL et `v_results` font que métriques et résultats d’expérience sont cohérents pour tout client connecté à la base — tableau de bord, outil de BI ou requête ponctuelle voient les mêmes chiffres. L’A/B conclu donne 29,6 % pour le contrôle contre 40,7 % pour le traitement, soit **+11,1 pp** à p ≈ 1,7e-10 (χ²).

## Ce que j’ai compris

Quand le calcul vit dans la base, la définition d’une métrique cesse d’être la propriété d’un client : le tableau de bord, l’outil de BI et la requête ponctuelle lisent les mêmes vues, donc un désaccord entre eux signale un bug plutôt qu’un débat sur le rapport juste. La confiance dans le chiffre vient de ce qu’il ne peut pas être calculé autrement.

La seconde leçon porte sur l’isolation comme partie de l’analytique et non comme une couche posée dessus. Quand la règle d’accès aux lignes est fixée sur la table plutôt que dans le code du rapport, « la métrique d’une organisation » et « la métrique de tout le monde » sont la même requête dans un contexte différent — et une fuite de données devient une erreur de configuration visible immédiatement.

## Limites

Les événements de l’A/B sont amorcés : la valeur n’est pas la taille de l’effet mais le fait que l’expérience se calcule dans la base, isolée par locataire et reproductible par tout client. Il n’y a pas d’histoire produit derrière les chiffres — c’est une démonstration d’architecture, pas le résultat d’un lancement réel.

## Documentation

Version française courte : l’étude complète (mesures, code, limites) est dans la [version anglaise](https://nikitaboyarkin.github.io/en/projects/supabase/).

- [GitHub → supabase-product-analytics](https://github.com/NikitaBoyarkin/supabase-product-analytics)
