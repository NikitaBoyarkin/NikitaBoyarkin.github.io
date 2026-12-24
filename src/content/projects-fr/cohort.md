---
title: Tableau de bord d’analyse par cohortes
description: "Python dans Tableau : 4 calculs de cohortes sur un serveur TabPy et 65 tests ; matrice de rétention triangulaire avec ARPU et LTV par cohorte, réserve sur l’âge d’observation et export CSV + Hyper."
star:
  situation: "Rétention et LTV par cohorte sur des données synthétiques : la rétention moyenne masque la dynamique propre à chaque cohorte"
  task: "Rendre la rétention et la LTV lisibles par cohorte d’acquisition plutôt que comme une moyenne unique"
  action: "Matrice de rétention, ARPU et LTV par cohorte, réserve sur l’âge d’observation, export Tableau (CSV + Hyper)"
  result: "Python dans Tableau : 4 calculs de cohortes sur un serveur TabPy et 65 tests ; la matrice de cohortes remplace la rétention moyenne et montre la vitesse de churn comme l’endroit où la monétisation décroche"
track: analytics
hero: images/cohort.svg
ogImage: /images/og/cohort.png
impact:
  - Matrice de rétention par cohorte avec décroissance triangulaire
  - ARPU / LTV par cohorte, avec la réserve d’âge d’observation
  - Export prêt pour Tableau (CSV + extrait .hyper)
  - "Couche TabPy : 4 calculs exécutés par un serveur Python sur localhost:9004, déployés par tabpy/deploy.py (6 points d’entrée) — Python tourne à l’intérieur de Tableau"
  - "65 tests : 26 tabpy + 16 real_data + 14 cohort_analysis + 9 tableau_export"
tools:
  - Python
  - pandas
  - matplotlib / seaborn
  - Jupyter Notebook
  - Tableau (Hyper API)
github: https://github.com/NikitaBoyarkin/tableau_cohort_analysis
date: 2026-07-12
updated: 2026-11-06
demo: demos/cohort/index.html
diagram: "diagrams/tableau-cohort-analysis.html"
diagramLabel: "Schéma de flux de données"
related:
  - /posts/cohort-retention-guide/
faq:
  - question: "Pourquoi la rétention moyenne ne suffit-elle pas ?"
    answer: "La rétention moyenne lisse la dynamique : les cohortes churnent à des vitesses différentes, et cet écart disparaît dans une courbe moyennée."
  - question: "Que montre la matrice de cohortes ?"
    answer: "Une décroissance triangulaire de la rétention par cohorte : la vitesse de churn est lue à l’âge de chaque cohorte, pas sur une courbe fusionnée."
  - question: "Pourquoi l’ARPU et la LTV demandent-ils une réserve sur l’âge d’observation ?"
    answer: "Les cohortes anciennes ont été observées plus longtemps, donc leur ARPU et leur LTV sont mécaniquement plus hauts ; sans cette réserve, la comparaison entre cohortes est biaisée."
  - question: "Comment le résultat arrive-t-il dans Tableau ?"
    answer: "Par un export CSV et un extrait .hyper ; le pipeline se reproduit à partir d’une graine fixée à 42."
---

## Situation

Analyse de la rétention et de la LTV par cohorte sur des données synthétiques : rétention des utilisateurs, courbes de churn et revenu par cohorte d’acquisition. La rétention moyenne masque la dynamique, et une LTV calculée sans tenir compte de l’âge de la cohorte induit en erreur — la matrice porte donc la réserve sur l’âge d’observation, et la métrique comparable est la LTV à horizon fixe (`ltv_at_k`).

L’objectif est de construire une matrice qui montre où la vitesse de churn est plus élevée et où la monétisation décroche plus vite que la rétention. Un pipeline Python (pandas + matplotlib/seaborn) et un export prêt pour Tableau ; les données sont synthétiques et déterministes (graine = 42), reproduites à partir du code.

## Tâche

Il fallait rendre la rétention et la valeur vie lisibles par cohorte d’acquisition plutôt que comme une moyenne unique ; j’ai donc pris en charge le pipeline qui transforme les données synthétiques en matrice de rétention et de revenu exploitable dans Tableau.

## Actions

**Modèle de données** — une ligne = « utilisateur × mois d’observation » :

| Champ | Type | Description |
|---|---|---|
| `user_id` | int | identifiant de l’utilisateur |
| `cohort_month` | date | mois d’arrivée (dérivé de `join_date`, pas un champ séparé) |
| `join_date` | date | date d’inscription (premier jour du mois) |
| `period` | int | mois depuis l’arrivée (0 = mois d’inscription) |
| `is_active` | int 0/1 | actif sur ce mois |
| `revenue` | int | revenu du mois (0 si inactif) |

`cohort_month` est dérivé de `join_date`, comme en production. Les cohortes récentes comptent moins de mois observés — la matrice de rétention est donc triangulaire.

**Méthodologie :**

- **La période 0 vaut 100 % de rétention** par définition (tous actifs le mois d’arrivée). La courbe décroît à partir de la période 1 : `retention(p) = 0.85 · 0.75^(p-1)`.
- **Revenu :** mois actif → `Poisson(λ=10)` ; inactif → 0.
- **Taille des cohortes** — nombre d’`user_id` uniques où `period == 0`.
- **ARPU** — revenu moyen par utilisateur de la cohorte ; **LTV** — ARPU cumulé sur les périodes.

**Fonctions :** `cohort_sizes()` (entrées mensuelles), `retention_matrix()` (matrice + courbes), `revenue_by_cohort()` (ARPU / LTV).

**Données réelles :** `real_data.py` accepte un CSV respectant le même contrat « utilisateur × mois » — validation fail-fast (colonnes requises, types, doublons, couverture de la période 0), avec suppression des données personnelles (courriel, téléphone, nom) par liste blanche.

**Export Tableau** (`tableau_export.py`) crée dans `tableau/` :
- `cohort_export.csv` — forme plate pour Tableau (ajoute `cohort_label` et `period_date`, le mois calendaire d’observation) ;
- `cohort_extract.hyper` — un extrait Tableau Hyper via l’API Hyper officielle.

**Carte de chaleur Tableau :** Colonnes = `period`, Lignes = `cohort_label`, Marques = Square, Couleur = AVG(`is_active`), Texte = `% of Total` par ligne.

## Résultat

La vue par cohorte compte plus que la rétention moyenne : elle expose la vitesse de churn et l’endroit où la monétisation s’en écarte. Les choix méthodologiques décisifs — `cohort_month` dérivé de `join_date` (et non un champ aléatoire séparé), période 0 à 100 % par convention, et valeurs manquantes masquées dans la carte de chaleur au lieu d’afficher `nan%`.

- **Python dans Tableau :** 4 calculs sont déployés sur un serveur TabPy (localhost:9004) par `tabpy/deploy.py` — 6 points d’entrée, avec du Python exécuté à l’intérieur de Tableau.
- **Tests :** 65 (26 tabpy + 16 real_data + 14 cohort_analysis + 9 tableau_export) tiennent le pipeline reproductible.

## Ce que j’ai compris

Une analyse de cohortes répond à une autre question que « quelle est la rétention du produit » : elle répond à « quelle cohorte se comporte moins bien, et à quel âge ». L’unité de décision change — une moyenne unique cède la place à la dimension d’âge, et « est-ce normal ? » devient « par rapport à qui ». Une courbe moyennée soude des cohortes d’âges différents en une seule ligne et cache exactement l’écart que l’analyse existe pour révéler.

La seconde leçon concerne les conditions de comparabilité inscrites dans la métrique. L’ARPU et la LTV croissent avec le temps d’observation : les cohortes récentes paraissent moins bonnes parce que leur historique est court, pas parce qu’elles se comportent moins bien. Une métrique qui encode l’ancienneté classe les cohortes selon la durée pendant laquelle on les a regardées ; pour mesurer le produit, il lui faut un horizon fixe.

## Points de discussion

- **Pourquoi une matrice et non une courbe de rétention unique.** Une courbe est une moyenne sur des cohortes d’âges différents ; la matrice conserve la dimension d’âge que la moyenne efface.
- **Pourquoi la période zéro est pleine par définition.** Tout le monde est actif le mois d’arrivée : elle ne porte donc aucune information sur le churn et ne peut pas servir à comparer les cohortes.
- **Pourquoi la LTV ne se compare qu’à horizon égal.** Sans âge d’observation égal, les cohortes sont classées par temps d’exposition, pas par comportement.
- **Ce que je ferais autrement.** Mettre la LTV à horizon fixe en tête et traiter la LTV cumulée comme un diagnostic, pas comme une base de classement.

## Limites

La LTV des cohortes récentes est sous-estimée du fait d’un historique court — la LTV ne se compare correctement qu’à « âge » de cohorte égal. Les données sont synthétiques : les chiffres illustrent la méthode, pas le comportement d’un produit réel.

## Documentation

- [GitHub → tableau_cohort_analysis](https://github.com/NikitaBoyarkin/tableau_cohort_analysis)
