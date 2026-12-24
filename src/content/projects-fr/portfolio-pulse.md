---
title: "portfolio-pulse — une pile de données à coût nul sur mes propres dépôts"
description: "dlt → DuckDB → dbt → GitHub Actions → Streamlit : 55 dépôts publics, 54 actifs sur un push de moins de 90 jours, cinq modèles de marts, et un pipeline qui se rafraîchit chaque jour sans compte payant."
star:
  situation: "Savoir si un projet est encore vivant se répond de mémoire : la date du dernier commit, le nombre d’étoiles et l’activité de la semaine vivent à trois endroits et vieillissent à des vitesses différentes"
  task: "Disposer d’une pile de données qui mesure la santé de mon propre portfolio de dépôts et se rafraîchit sans serveur, sans compte payant et sans secret dans le tableau de bord"
  action: "Ingestion par dlt et GraphQL GitHub, stockage dans un seul fichier DuckDB, staging et marts dbt, orchestration GitHub Actions avec exécution quotidienne, tableau de bord Streamlit et parquet comme couche publiée"
  result: "L’instantané du 2026-11-18 contient 55 dépôts publics dont 54 actifs sur un push de moins de 90 jours ; cinq modèles de marts et 11 contrôles se construisent en une commande, et la donnée se rafraîchit seule une fois par jour"
track: engineering
dataset: real
hero: images/portfolio-pulse.svg
ogImage: /images/og/portfolio-pulse.png
proof:
  - value: "55 repositories"
    label: "dans l’instantané du 2026-11-18 : dim_repos et fct_portfolio_health sur les dépôts publics du compte"
    kind: measured
  - value: "54 of 55 active"
    label: "un push dans les 90 derniers jours — le statut se calcule dans dbt, pas dans un script"
    kind: measured
  - value: "0 ₽"
    label: "le coût de la pile : dlt, DuckDB, dbt Core, GitHub Actions et Streamlit sans compte payant"
    kind: derived
impact:
  - "55 dépôts publics dans l’instantané du 2026-11-18 ; 54 actifs (un push de moins de 90 jours), un passé en calme"
  - "Couches : data 42 dépôts, web 7, learning 6 — « où passe le temps » se répond depuis une table de référence, pas d’une intuition"
  - "Cinq modèles de marts : dim_repos, fct_portfolio_health, fct_repo_snapshots, fct_activity_weekly, fct_layer_activity"
  - "53 semaines de contributions dans une fenêtre glissante de 365 jours ; les étoiles sont écrites en instantané, donc l’historique commence à la première exécution"
  - "11 contrôles : neuf tests dbt sur les modèles et deux pytest sur la table qui affecte les dépôts aux couches"
  - "Une exécution quotidienne à 03:00 UTC commite environ 100 Ko de parquet sur main : un commit par jour est le prix de l’absence de base"
tools:
  - Python
  - dlt
  - DuckDB
  - dbt Core
  - GitHub Actions
  - Streamlit
  - Parquet
date: 2026-11-18
updated: 2026-12-10
github: https://github.com/NikitaBoyarkin/portfolio-pulse
bet: "Une pile de données n’a besoin ni de serveur ni de facture : quand la source est une API et le volume de quelques dizaines de milliers de lignes, un fichier DuckDB et dbt produisent la même couche de marts qu’un entrepôt cloud pour 0 ₽ et sans secret dans un tableau de bord public."
failureBar: "La pile n’est acceptée que si une commande reproduit l’exécution, si les tests dbt passent sur des données fraîches, et si le tableau de bord public ne contient aucun dépôt privé."
retro: "L’hypothèse a tenu : une exécution quotidienne, cinq modèles de marts et du parquet dans git fonctionnent sans serveur. Le plus coûteux n’a pas été la construction mais l’honnêteté du périmètre — les dépôts privés n’atteignent jamais la couche publique, et cette limite est consignée au lieu d’être masquée."
related:
  - /projects/oss-catalog/
  - /projects/airflow/
  - /projects/site/
---

## Situation

« Ce projet est-il encore vivant ? » se demande pour n’importe quel dépôt, et se répond de mémoire : la date du dernier commit, le nombre d’étoiles, ce qui s’est passé cette semaine. Trois faits vivent à trois endroits, vieillissent à des vitesses différentes, et un mois plus tard aucun ne suffit à décider.

Compter à la main est inutile : les métriques sont triviales une par une et ne s’assemblent jamais sans une couche qui appelle l’API, stocke la donnée, calcule les marts et se rafraîchit. Tout l’intérêt est de construire cette couche sans serveur et sans facture — sinon le coût de la question dépasse la valeur de la réponse.

## Tâche

Disposer d’une pile de données qui mesure la santé de mon portfolio de dépôts et se rafraîchit sans serveur, sans compte payant et sans secret dans le tableau de bord.

## Actions

- **Ingestion.** `dlt` tire de GraphQL GitHub vers un seul fichier DuckDB. GraphQL est choisi parce que deux choses nécessaires n’existent pas en REST : les contributions par dépôt via `commitContributionsByRepository` et le calendrier de contributions. Deux fenêtres sont interrogées, 90 jours et un an. Le jeton doit être un jeton utilisateur et non le `GITHUB_TOKEN` d’Actions, qui ne voit qu’un dépôt et ne lit pas le calendrier.
- **Stockage et transformation.** `data/github.duckdb`, un fichier. La transformation passe par dbt et `dbt-duckdb` : le staging normalise les réponses d’API, les marts calculent les tables publiées — `dim_repos`, `fct_portfolio_health`, `fct_repo_snapshots`, `fct_activity_weekly`, `fct_layer_activity`. Le statut est calculé dans le modèle, pas dans un script : `active` un push de moins de 90 jours, `quiet` de moins d’un an, `dormant` au-delà, `archived` à part — parce que la même question se pose dans le tableau de bord, dans le parquet et dans un test.
- **Couches.** La répartition (« où passe le temps ») vient d’une table de référence `repo_layers` et non des noms : un nom de dépôt ne dit pas s’il contient des données ou un site.
- **Orchestration.** GitHub Actions exécute le pipeline chaque jour à 03:00 UTC : ingestion, `dbt seed`, `dbt build`, tests, puis commit de `data/marts/*.parquet` sur `main`. Un commit par jour est le prix de l’absence de base : la couche publiée vit dans git, son historique est celui de git.

## Résultat

**L’instantané du 2026-11-18 :** 55 dépôts publics, dont 54 actifs sur un push de moins de 90 jours, un passé en `quiet`. **Couches :** data 42 dépôts, web 7, learning 6 — la réponse à « où passe le temps » vient de la table de référence.

**Marts :** cinq modèles, dont `fct_activity_weekly` avec 53 semaines de contributions dans une fenêtre de 365 jours. **Contrôles :** 11 au total ; `make transform` construit la référence, les modèles et les tests en une commande. **Coût :** 0 ₽ — dlt, DuckDB, dbt Core, GitHub Actions et Streamlit, sans compte payant, sans serveur et sans base dédiée ; la couche publiée pèse environ 100 Ko de parquet par jour. **Reproductibilité :** `uv sync`, puis `make ingest`, `make transform`, `make serve` ; tout tourne en local sauf l’API GitHub.

## Limites

Seuls les dépôts publics sont ingérés, puisque le tableau de bord est public. La fenêtre est de 365 jours : contributions et historique des tickets et pull requests s’arrêtent à un an. Les étoiles sont des instantanés plutôt qu’un historique reconstruit, et il n’y a pas de rétro-remplissage : `fct_activity_weekly` commence à la première exécution. Les tickets et pull requests restent des tables brutes sans modèles de staging, quasi vides sur ce périmètre. Enfin la donnée vit dans git : un commit quotidien de parquet est du bruit dans l’historique du dépôt, accepté délibérément.

## Documentation

Version française courte : l’étude complète (mesures, code, limites) est dans la [version anglaise](https://nikitaboyarkin.github.io/en/projects/portfolio-pulse/).

- [GitHub → portfolio-pulse](https://github.com/NikitaBoyarkin/portfolio-pulse)
- `ingest/github_pipeline.py` — le pipeline dlt et les requêtes GraphQL.
- `transform/models/marts/marts.yml` — les tests des modèles.
