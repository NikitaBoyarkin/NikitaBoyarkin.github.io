---
title: ClickHouse — dix cas SQL sur 50 M de lignes
description: "Neuf cas SQL sur 50 millions d’événements plus une optimisation qui laisse la requête intacte : une projection lit une plage de clés, et sept jumeaux DuckDB recoupent les cas."
star:
  situation: "Les cas ClickHouse étaient vérifiés à l’œil : l’instantané de résultat n’était lié à aucun fichier SQL, et le gain d’optimisation mélangeait requête réécrite et changement de schéma"
  task: "Construire un laboratoire où chaque cas est noté contre un instantané et un moteur indépendant, et où le gain d’optimisation se mesure à texte de requête constant"
  action: "50 M d’événements synthétiques en MergeTree, dix cas de windowFunnel au RFM, sept jumeaux DuckDB, une projection sur product_id, et un test qui exige que le SQL lent et le SQL rapide soient identiques octet pour octet"
  result: "L’instantané et les sept jumeaux DuckDB concordent, le SQL lent et le SQL rapide sont épinglés comme identiques par un test, et la projection franchit le seuil de ≥10× que la suite exige sur un balayage complet"
track: engineering
dataset: synthetic
hero: images/clickhouse.svg
ogImage: /images/og/clickhouse.png
impact:
  - "50 000 000 d’événements en MergeTree, partitionnés par mois et ordonnés par date et utilisateur"
  - "10 cas SQL : entonnoir, rétention, sessions, gaps-and-islands, LIMIT BY, LTV, attribution argMin/argMax, RFM, uniq et optimisation"
  - "7 jumeaux DuckDB vérifient les résultats contre un moteur indépendant ; une divergence signale une sémantique de dialecte, pas un moteur fautif"
  - "56 tests statiques sans Docker et 3 tests d’intégration contre un serveur vivant ; la CI vérifie que l’instantané reste dans le dépôt"
  - "La projection sur product_id franchit le seuil de ≥10× ; PREWHERE et bloom_filter sont documentés comme leviers vides, avec la raison"
tools:
  - ClickHouse
  - DuckDB
  - SQL
  - Python
  - Docker Compose
  - pytest
  - uv + ruff
date: 2026-11-01
updated: 2026-11-06
github: https://github.com/NikitaBoyarkin/clickhouse-analytics
bet: "Le goulot n’est pas la syntaxe : la même requête sur une projection lit une plage de clés au lieu d’un balayage complet, donc le gain s’attribue au schéma et non à une requête réécrite."
failureBar: "Un cas n’est accepté que si l’instantané, le fichier SQL et un jumeau DuckDB indépendant concordent, et si le SQL lent et le SQL rapide sont identiques octet pour octet — sinon on mesure une réécriture, pas le schéma."
retro: "Deux des trois leviers de manuel se sont révélés vides : PREWHERE est appliqué automatiquement, et bloom_filter ne sert à rien quand l’ordre d’insertion est aléatoire face à product_id. Le résultat négatif est resté dans le cas au lieu d’être supprimé."
related:
  - /projects/sql/
  - /projects/airflow/
---

## Situation

ClickHouse affiche un joli plan de requête et trompe tout aussi facilement : le dialecte diffère du SQL habituel, `uniq` renvoie une estimation, et `avg(amount)` sur une table d’événements n’est pas un panier moyen. Des cas assemblés à l’œil paraissent convaincants et contredisent les données au premier recomptage.

L’optimisation a un problème distinct : réécrire la requête et ajouter une projection en même temps, et le gain ne s’attribue à aucun des deux changements.

## Tâche

Construire un laboratoire où chaque cas est noté contre un instantané et un moteur indépendant, et où le gain d’optimisation se mesure à texte de requête constant.

## Actions

- **Données.** 50 000 000 d’événements (utilisateurs, produits, canaux, montants), table `MergeTree` partitionnée par mois et ordonnée par `(event_date, user_id)`, graine fixe, parquet d’environ 600 Mo.
- **Dix cas.** Entonnoir `windowFunnel`, rétention par cohorte, sessions de 30 minutes, gaps-and-islands, `LIMIT BY`, LTV par cohorte, attribution `argMin/argMax`, RFM, `uniq` approximatif, et le dixième : l’optimisation.
- **Recoupement.** Un jumeau DuckDB pour sept cas : même question, autre moteur. Les tolérances sont explicites — 0,01 en absolu, 1e-9 en relatif.
- **Optimisation sans réécriture.** `slow.sql` et `fast.sql` restent identiques octet pour octet, ce qu’un test vérifie, pas un commentaire. Seul ajout : `ADD PROJECTION ... ORDER BY product_id`, après quoi la même requête lit une plage de clés.
- **Résultats négatifs.** `PREWHERE` est appliqué automatiquement ; `bloom_filter` est inutile car l’ordre d’insertion est aléatoire face à `product_id` et l’index touche presque chaque granule. Les deux constats restent dans le cas.
- **Contrôles.** 56 tests statiques sans Docker (clés d’instantané, fichiers SQL, résolution par `run.py`, interdiction de `skipif` au niveau module, identité du SQL lent et rapide) et 3 tests d’intégration qui s’ignorent sans serveur.

## Résultat

- **Volume :** 50 000 000 d’événements, part d’achats 0,1800 (9 001 288 événements de type 4), paiement moyen 252,54.
- **LTV par cohorte :** la plus grosse cohorte compte 810 757 utilisateurs, 81,3 % de payants, une LTV-30 de 418,81 par utilisateur et un panier moyen de 515,17 parmi les payants.
- **`uniq` approximatif :** 1 001 936 contre 1 000 000 exact, soit 0,1936 % d’erreur.
- **Sessions :** 49 711 224 sous la règle des 30 minutes.
- **Recoupement :** l’instantané et les sept jumeaux DuckDB concordent dans les tolérances annoncées.
- **Optimisation :** SQL lent et rapide identiques, et la projection franchit le seuil de **≥10×** sur un balayage complet.
- **Tests :** 56 statiques sans serveur et 3 d’intégration ; la CI vérifie séparément que `expected.json` n’a pas quitté le dépôt.

## Limites

Le jeu est une fixture de banc d’essai, pas de la donnée métier : canaux et produits ne portent aucun signal et les corrélations avec le montant sont proches de zéro. `amount` est structurellement gonflé de zéros (82,0 %), donc `avg(amount)` n’est pas un panier moyen — le README le dit.

`data/seed.parquet` n’est pas versionné, pèse environ 600 Mo et se reconstruit localement ; `expected.json` précède le générateur actuel, donc les chiffres peuvent bouger après suppression du parquet. Les tests d’intégration s’ignorent sans Docker : la CI ne vérifie ni les instantanés ni le gain de vitesse, et `EXPLAIN` avant/après n’est pas joint.

## Documentation

Version française courte : l’étude complète (mesures, code, limites) est dans la [version anglaise](https://nikitaboyarkin.github.io/en/projects/clickhouse/).

- [GitHub → clickhouse-analytics](https://github.com/NikitaBoyarkin/clickhouse-analytics)
- `cases.md` — chaque cas : question, requête, résultat, ce qu’il prouve.
