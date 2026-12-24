---
title: Plateforme de DAG sur Airflow
description: "Une plateforme de rapports sur Airflow 3 : le DAG complet tourne en 440 s dont 413 pour la seule tâche de prévision, chaque rapport étant un DAG versionné avec contrôle qualité."
star:
  situation: "Un rapport de ventes lancé à la main depuis Postgres vers Google Sheets produisait des retards, des erreurs de copie et aucune reproductibilité"
  task: "Remplacer l’export manuel par un pipeline reproductible et idempotent, avec validation de la qualité, alertes d’échec et métriques d’exécution"
  action: "Une plateforme sur Airflow 3 : le gabarit de DAG fetch → validate → write → record_metrics et les modules partagés config, dq, alerts, metrics, output, windows"
  result: "Trois DAG sur un gabarit commun et 72 tests sans services Airflow ni base de données ; le DAG complet tourne en 440 s, dont 413 s dans la tâche de prévision"
track: engineering
hero: images/airflow.svg
ogImage: /images/og/airflow.png
impact:
  - "Chaque rapport est un DAG versionné sur un gabarit fetch → validate → write → record_metrics construit avec les décorateurs @task du SDK Airflow 3"
  - "La fenêtre est l’intervalle semi-ouvert [logical_date − N, logical_date) ; catchup=False, les manques sont rattrapés par un backfill explicite"
  - "Validation de la qualité avant écriture : en-têtes, chiffre d’affaires et commandes non négatifs, résultat vide traité comme un NoDataError distinct"
  - "Observabilité : chaque exécution réussie écrit une ligne dans dag_metrics, un échec passe par on_failure_callback (alerte + métrique d’échec)"
  - "La configuration vient entièrement des Variables Airflow sous le préfixe AIRFLOW_CFG_ — rien en dur, et un mode dev écrit des CSV au lieu de Sheets"
  - "Exécution mesurée : le DAG complet prend 440 s, la tâche de prévision seule 413 s"
tools:
  - Python
  - Apache Airflow 3
  - PostgreSQL
  - Docker Compose
  - Google Sheets API
  - pytest
  - uv
github: https://github.com/NikitaBoyarkin/airflow
date: 2026-09-27
updated: 2026-11-06
demo: demos/airflow/index.html
diagram: "diagrams/airflow.html"
diagramLabel: "Schéma de flux de données"
related:
  - /projects/volta/
  - /projects/sql/
  - /posts/reproducible-data-pipelines/
  - /posts/github-actions-automation/
faq:
  - question: "Pourquoi un rapport est-il un DAG et pas un script ?"
    answer: "Un DAG apporte le versionnement, la planification, les relances et les métriques d’exécution sans rien coder ; un client SQL puis un copier-coller vers Sheets ne laisse aucune de ces traces."
  - question: "Que vérifie la validation de la qualité ?"
    answer: "L’en-tête du résultat, un chiffre d’affaires et des commandes non négatifs, et un résultat vide traité comme un NoDataError distinct — tout cela avant que la donnée n’atteigne la cible."
  - question: "Comment l’observabilité est-elle câblée ?"
    answer: "Chaque exécution réussie écrit une ligne dans dag_metrics (statut, duration_s, rows_written, logical_date) ; les échecs passent par on_failure_callback. scripts/metrics_report.py agrège le taux de succès et le p95."
  - question: "Est-ce que ça tourne sans API externes ?"
    answer: "Oui : en mode dev, AIRFLOW_CFG_sales_report_output=file écrit des CSV dans data/out/, et Google Sheets exige un vrai compte de service."
  - question: "Comment ajoute-t-on un nouveau rapport ?"
    answer: "Sur le gabarit de réutilisation : un nouveau DAG est assemblé à partir des mêmes config, dq, alerts, metrics et windows, sans logique recopiée."
---

## Situation

Un rapport de ventes lancé à la main — client SQL, puis copie de l’agrégat dans Google Sheets — produisait des retards, des erreurs de copie et aucune reproductibilité. Une exécution manquée passait inaperçue et chaque nouveau rapport repartait de zéro.

## Tâche

Remplacer l’export manuel par un pipeline reproductible et idempotent : la donnée atteint la cible à l’heure sans intervention, un échec se voit immédiatement, un nouveau rapport s’ajoute depuis un gabarit partagé.

## Actions

| DAG | Planification | Ce qu’il fait |
|-----|---------------|---------------|
| `daily_sales_report` | quotidienne | Agrégat de ventes du jour vers Sheets ou CSV |
| `weekly_sales_summary` | hebdomadaire | Résumé par catégorie vers CSV |
| `delivery_control_tower` | manuelle | 8 tâches : CSV → staging → porte qualité → marts DuckDB → 5 analyses |

Chaque DAG suit le gabarit `fetch → validate → write → record_metrics` avec les décorateurs `@task` du SDK Airflow 3. La fenêtre est l’intervalle semi-ouvert `[logical_date − N, logical_date)`, `catchup=False`, le rattrapage passant par un backfill explicite.

- **Modules partagés** : `config` (Variables Airflow, préfixe `AIRFLOW_CFG_`), `dq`, `alerts`, `metrics`, `output` (CSV idempotent pour le mode dev), `windows`.
- **Porte qualité** avant la cible : en-têtes, chiffre d’affaires et commandes non négatifs, résultat vide traité comme un `NoDataError` distinct.
- **Observabilité** : une ligne dans `dag_metrics` par exécution réussie, `on_failure_callback` pour les échecs.

## Résultat

La plateforme pousse trois rapports vers leur cible à l’heure, chacun étant un DAG versionné. La configuration est entièrement externalisée, le mode dev écrit des CSV sans aucune API externe, et 72 tests passent sans services Airflow ni base vivante, les hooks étant simulés.

- **Exécution mesurée :** le DAG complet prend 440 s, dont 413 s pour la seule tâche `forecast`.

## Ce que j’ai compris

La valeur n’est pas Airflow mais le contrat d’exécution : une fenêtre liée à `logical_date`, une porte qualité avant la cible, une ligne de métriques après chaque exécution. Ce squelette se transpose à n’importe quel ordonnanceur — on change de moteur et le rapport reste reproductible, parce que la reproductibilité est définie par la fenêtre, pas par le moteur. Les tests tournent sans services Airflow parce qu’un portfolio n’a pas d’ordonnanceur vivant en CI ; le repli CSV existe faute de compte de service.

## Limites

La source est synthétique (`scripts/generate_sales_data.py`) : la plateforme est vérifiée sur données de démonstration, pas sur un flux de production. Google Sheets comme cible exige un vrai compte de service ; sans lui il ne reste que le repli CSV. Le comportement d’Airflow sous forte charge et à gros volumes n’a pas été mesuré.

## Documentation

Version française courte : l’étude complète (mesures, code, limites) est dans la [version anglaise](https://nikitaboyarkin.github.io/en/projects/airflow/).

- [GitHub → airflow](https://github.com/NikitaBoyarkin/airflow)
