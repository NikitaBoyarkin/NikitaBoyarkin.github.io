---
title: "Fonctions de fenêtre : gaps-and-islands, top-N, range-join pour la stickiness"
date: 2026-08-15
updated: 2026-08-23
category: guide
image: /images/og/sql-window-functions.png
tags:
  - sql
  - duckdb
excerpt: "Trois motifs de fonctions de fenêtre qui distinguent l'analyste produit : gaps-and-islands pour les séries continues, Top-N par partition et range-join pour la stickiness DAU/MAU. Sur DuckDB, sans serveur."
related:
  - /projects/sql/
  - /posts/cohort-triangles-retention/
  - /projects/delivery/
keywords:
  - gaps and islands SQL
  - fonctions de fenêtre DuckDB
  - série de rétention SQL
  - top N par partition SQL
  - stickiness DAU MAU SQL
draft: false
---

## Version courte

Les fonctions de fenêtre agrègent sans écraser les lignes : `ROW_NUMBER()`, `LAG()`, `SUM() OVER (...)` conservent le niveau de détail initial et ajoutent à chaque ligne une valeur issue de la fenêtre. Trois motifs couvrent l'essentiel des vraies tâches produit :

- **Gaps-and-islands** — trouver les séries continues (streaks, « jours consécutifs », périodes d'activité).
- **Partitioned Top-N** — le top de chaque groupe (« les 3 meilleurs produits par catégorie en revenu »).
- **Range-join** — rassembler l'activité sur un intervalle (DAU/MAU, « combien de jours actifs dans le mois »).

Les exemples ci-dessous tournent sur DuckDB, qui sait soustraire un entier d'une date et fonctionne à partir d'un seul fichier, sans serveur.

## Exemple

Streaks : découper l'activité d'un utilisateur en îlots (jours consécutifs) et calculer la longueur de chacun.

```sql
WITH flagged AS (
  SELECT
    user_id,
    activity_date,
    activity_date - ROW_NUMBER() OVER (
      PARTITION BY user_id ORDER BY activity_date
    ) AS grp
  FROM activity
)
SELECT
  user_id,
  COUNT(*)         AS streak_len,
  MIN(activity_date) AS started,
  MAX(activity_date) AS ended
FROM flagged
GROUP BY user_id, grp
HAVING COUNT(*) >= 5
ORDER BY streak_len DESC;
```

L'idée : dans une série continue, `activity_date - row_number` est une constante. Un jour manquant décale `grp` — on obtient des îlots distincts. Le regroupement par `user_id, grp` ramène chaque îlot à une seule ligne.

## Comment l'écrire

### Gaps-and-islands : l'étiquette de l'îlot

L'astuce clé consiste à soustraire `ROW_NUMBER()` de la date. Tant que les jours se suivent, la différence reste constante ; à la première lacune, elle change. Le flux de dates se découpe ainsi en groupes-îlots, ensuite réduits par `GROUP BY`.

### Partitioned Top-N : rang à l'intérieur du groupe

```sql
SELECT * FROM (
  SELECT
    product_id,
    revenue,
    ROW_NUMBER() OVER (
      PARTITION BY product_id ORDER BY revenue DESC
    ) AS rn
  FROM sales
) ranked
WHERE rn <= 3;
```

`ROW_NUMBER()` numérote les lignes à l'intérieur de chaque `product_id` par ordre décroissant de revenu. La requête externe retient `rn <= 3`. Pour un « top-3 par catégorie », il suffit de remplacer `PARTITION BY` par la catégorie.

### Range-join : DAU/MAU et stickiness

Stickiness = DAU / MAU — la part des utilisateurs actifs du mois en moyenne par jour. Pour savoir « combien de jours dans le mois chaque utilisateur a été actif », on peut range-join les jours d'activité sur le mois :

```sql
SELECT
  u.user_id,
  COUNT(DISTINCT a.day) AS active_days,
  COUNT(DISTINCT d.day) AS days_in_month
FROM users u
JOIN activity a  ON a.user_id = u.user_id
JOIN (SELECT generate_series(
        DATE '2026-01-01',
        DATE '2026-01-31',
        INTERVAL 1 DAY
      ) AS day) d
  ON a.day BETWEEN d.day AND d.day
GROUP BY u.user_id;
```

La moyenne du DAU/MAU sur les mois donne la stickiness. Pour les produits « solides », elle se situe entre 0,2 et 0,3 ; pour les outils devenus une habitude, elle est plus élevée.

## Comment le comprendre

### Pourquoi grouper des lignes et non des valeurs

La différence essentielle entre fonctions de fenêtre et agrégats : elles ne perdent aucune ligne. `GROUP BY` réduit des centaines de lignes à une seule et fait définitivement disparaître le contexte des lignes voisines. Une fonction de fenêtre lit la fenêtre autour de la ligne courante et renvoie une valeur attachée à cette ligne — ce qui permet de construire des sommes glissantes, des rangs et des écarts avec `LAG`.

### Piège des islands : fenêtres vides

S'il y a une lacune dans l'activité d'un utilisateur, les îlots ne se « recollent » qu'au moment de soustraire `ROW_NUMBER()`. Il est essentiel de d'abord sélectionner les dates uniques (`SELECT DISTINCT user_id, activity_date`), sinon les doublons de dates décalent la numérotation et découpent de faux îlots.

### Stickiness ≠ qualité du produit

DAU/MAU mesure une fréquence de visite, pas de la valeur. Un calculateur à forte stickiness mais sans revenu n'est pas une victoire. Lire la stickiness en couple avec le triangle de rétention et la monétisation, jamais isolément.

## Astuces

- Avant islands, toujours appliquer `DISTINCT` sur (utilisateur, date).
- `ROW_NUMBER()` vs `RANK()` : si « valeurs égales = même place » est requis, prendre `RANK`/`DENSE_RANK`.
- Les clauses `PARTITION BY` suivent le sens du groupe : utilisateur, produit, région. Un trop grand nombre de groupes ralentit la requête — vérifiez le plan d'exécution.
- `generate_series` est le moyen le plus simple de construire un calendrier dans DuckDB ; l'utiliser pour le range-join plutôt qu'une table de calendrier sur disque.
- Sortir chaque motif dans un CTE au nom explicite (`flagged`, `ranked`, `active_days`) — la requête se lit de haut en bas comme une histoire.

## En pratique

Le projet [SQL Analytics Case Study](/projects/sql/) rassemble 26 cas autonomes sur DuckDB — de l'entonnoir à l'attribution de revenu.

Chaque cas est un fichier `.sql` avec la question et l'approche dans le commentaire d'en-tête : gaps-and-islands pour les streaks, partitioned Top-N pour les meilleurs produits, range-join pour la stickiness, accroissements `LAG`, DAU/MAU. Les données sont synthétiques (seed = 42, ~183k événements) et déterministes, et des tests de régression y sont associés : pytest vérifie que le SQL continue de produire les métriques attendues après toute modification du générateur.

## Questions-réponses d'entretien

<details>
<summary>❓ Qu'est-ce que gaps-and-islands et comment le résout-on en SQL ?</summary>

Gaps-and-islands consiste à trouver des séries continues dans un flux d'événements : streaks, périodes d'activité, « jours qui se suivent ». La solution classique est de soustraire de la date `ROW_NUMBER()`, calculé dans une fenêtre ordonnée par date.

À l'intérieur d'une série continue, la différence est constante ; à une lacune, elle change — le flux se découpe alors en îlots, qui sont ensuite réduits par `GROUP BY user_id, grp`. Un `DISTINCT` sur (utilisateur, date) est obligatoire avant cela.

— Nikita Boyarkin
</details>

<details>
<summary>❓ Comment calculer le top-N à l'intérieur d'un groupe ?</summary>

Avec une sous-requête `ROW_NUMBER() OVER (PARTITION BY groupe ORDER BY métrique DESC)`, puis un `WHERE rn <= N` dans la requête externe. Le classement est indépendant dans chaque groupe, et l'ordre de la métrique définit le « top ». Pour des valeurs égales devant occuper la même place, utiliser `RANK()` ou `DENSE_RANK()`.

— Nikita Boyarkin
</details>

## Liens

- [SQL Analytics Case Study](/projects/sql/) — 26 cas sur DuckDB avec tests de régression
- [Pourquoi l'agrégat ment : les triangles de cohortes](/posts/cohort-triangles-retention/) — la stickiness se lit en couple avec la retention
