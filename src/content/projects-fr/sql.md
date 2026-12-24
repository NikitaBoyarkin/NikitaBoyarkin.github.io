---
title: Étude de cas d’analytique SQL
description: "26 cas SQL : 25 sur un jeu synthétique de ≈183 k événements et 1 sur données réelles UCI Online Retail II. Entonnoir, rétention, LTV, attribution, couche dbt sur DuckDB, rapport sur GitHub Pages."
star:
  situation: "Aucune donnée de production, et les exercices de manuel ne montrent pas la pensée système : 25 cas sur un jeu de données synthétique"
  task: "Construire des cas où chaque requête répond à une question produit et se reproduit en une seule commande"
  action: "Un fichier .sql autonome par cas, générateur de données sur DuckDB, couche dbt staging → marts, tests de régression, rapport publié sur Pages"
  result: "L’entonnoir perd 78 % à add-to-cart → checkout (54 % pour l’étape vue → panier) ; la rétention tombe d’environ 19,5 % (J1) à environ 4 % (J30) ; seuls 3,5 % reviennent ; sur données réelles, 72,4 % reviennent"
track: analytics
dataset: mixed
hero: images/sql.svg
ogImage: /images/og/sql.png
impact:
  - 25 cas SQL autonomes (entonnoir → RFM) et 1 cas sur données réelles
  - Couche de modèles dbt sur DuckDB (staging → marts, 18 tests dbt)
  - Tests de régression avec invariants déterministes par cas
  - Données synthétiques déterministes (graine 42 + graine additive 43) et UCI Online Retail II
  - Rapport interactif publié sur GitHub Pages
tools:
  - SQL
  - dbt
  - DuckDB
  - Python
  - pandas / NumPy
  - pytest
github: https://github.com/NikitaBoyarkin/sql-analytics-case-study
date: 2026-08-11
updated: 2026-11-04
demo: demos/sql/index.html
diagram: "diagrams/sql-analytics.html"
diagramLabel: "Schéma des couches de données"
faq:
  - question: "Sur quelles données tournent les cas ?"
    answer: "25 cas sur un jeu synthétique (environ 183 k événements, graine 42 plus une graine additive 43) et 1 cas sur données réelles, UCI Online Retail II."
  - question: "Où l’entonnoir perd-il le plus ?"
    answer: "À add-to-cart → checkout : 78 % d’abandon (54 % pour l’étape vue → panier)."
  - question: "À quoi ressemble la rétention ?"
    answer: "La rétention tombe d’environ 19,5 % à J1 à environ 4 % à J30 et seuls 3,5 % des acheteurs reviennent ; sur le jeu réel, 72,4 % reviennent."
  - question: "Qu’apporte la couche dbt ?"
    answer: "Une couche de modèles staging → marts sur DuckDB, 18 tests dbt et un test de régression à invariants déterministes par cas."
related:
  - /projects/airflow/
  - /projects/clickhouse/
  - /projects/delivery/
  - /projects/gmv-drop-rca/
  - /posts/sql-window-functions/
---

## Situation

Un format de test technique : prouver sa compétence SQL sur des tâches produit quand il n’y a pas de données de production et que les exercices de manuel ne démontrent pas la pensée système. 25 cas de bout en bout sur un jeu de données produit synthétique, **plus un cas sur données réelles** sur UCI Online Retail II.

Chaque cas est un fichier `.sql` autonome, avec la question et l’approche dans un commentaire d’en-tête. Aucun serveur, aucun identifiant — une seule commande construit les données et une base DuckDB. S’y ajoute une **couche dbt** (staging → marts, 18 tests) sur la même base.

## Tâche

Il fallait démontrer une pensée SQL de bout en bout sans données de production ; j’ai donc pris en charge les fichiers de cas autonomes, la construction des données et de la base en une commande, et la couche dbt qui les modélise.

## Actions

**Modèle de données** (synthétique, graine 42, déterministe) :

| Entité | Volume | Champs |
|---|---|---|
| **Utilisateurs** | 20 000 inscriptions (janv.–juin 2024) | `channel`, `country`, `device`, `ab_variant` |
| **Événements** | environ 183 k événements d’entonnoir | `app_open → view_item → add_to_cart → checkout → purchase`, environ 80 k sessions |
| **Commandes** | 928 achats | montant, catégorie de produit |
| **Abonnements** | 268 conversions | formules mensuelle et annuelle |
| **Résiliations** (graine 43) | 98 | `subscription_cancellations` |
| **Remboursements** (graine 43) | 53 | `refunds` |
| **Online Retail II** (réel) | 1 067 371 lignes | jeu UCI 502, CC BY 4.0 — cas 26 |

Schéma : `data/schema.sql`. Générateur : `data/generate_data.py`. L’engagement décroît géométriquement depuis l’inscription ; la rétention est pondérée par le canal d’acquisition. Les tables additives (cas 21 à 25) sont générées sur un flux aléatoire séparé (graine 43), si bien que les chiffres de la graine 42 dans les cas 1 à 20 ne bougent jamais. La table de données réelles (cas 26) est chargée depuis un parquet versionné (`data/realdata/`) dans la même base.

**25 cas :**

| # | Cas | Technique |
|---|---|---|
| 01 | Conversion de l’entonnoir | comptages cumulés, `LAG` / `FIRST_VALUE` |
| 02 | Rétention à N jours par cohorte | `DATE_TRUNC('month', signup_date)` |
| 03 | Rétention glissante sur 30 jours | sous-requêtes `EXISTS` par fenêtre |
| 04 | DAU / MAU / stickiness | jointure par plage sur 28 jours glissants |
| 05 | LTV par cohorte | jointure gauche + `COALESCE` pour le revenu nul |
| 06 | Top-N des catégories par pays | `ROW_NUMBER() OVER (PARTITION BY ...)` |
| 07 | Revenu cumulé | `SUM() ... UNBOUNDED PRECEDING` |
| 08 | Plus longue série de jours actifs | gaps-and-islands (`row_number` → clé d’îlot) |
| 09 | Conversion A/B par variante | z-test et valeur p en SQL (Abramowitz–Stegun) |
| 10 | Attribution du revenu | premier contact contre parcours complet, sous-requête corrélée |
| 11 | Moyenne mobile du DAU sur 7 jours | `AVG() OVER (... ROWS BETWEEN 6 PRECEDING ...)` |
| 12 | Deux meilleurs clients par pays | `QUALIFY` |
| 13 | Revenu mensuel par catégorie | `PIVOT` du format long vers le format large |
| 14 | MRR des abonnements | CTE récursive (une ligne de facturation par abonnement) |
| 15 | Distribution des montants de commande | `MEDIAN`, `QUANTILE_CONT` (p90/p99) |
| 16 | Sessionisation et profondeur de session | gaps-and-islands sur horodatages, validation contre la vérité terrain |
| 17 | Cycle de vie hebdomadaire (nouveaux / revenants / ressuscités / dormants) | transitions d’état, `LAG`/`LEAD` |
| 18 | Rétention du revenu par cohorte (triangle) | mois depuis l’inscription, % de la période 0 |
| 19 | Achat répété et délai entre commandes | `LAG` à l’intérieur d’un utilisateur |
| 20 | Segmentation RFM | quintiles `NTILE`, règles de score par segment |
| 21 | Churn des abonnements (logo et MRR) | churn mensuel, agrégats `FILTER` |
| 22 | Remboursements et revenu net | jointure gauche, brut contre net |
| 23 | Pareto et concentration du revenu | `NTILE(10)`, courbe de part cumulée |
| 24 | Détection d’anomalies de revenu quotidien | z-score robuste sur MAD, référence glissante |
| 25 | Conversion achat → abonnement | jointure aux abonnements, délai de conversion |
| 26 | **Données réelles** — achat répété et concentration | agrégation facture → client, tranches de nombre de commandes, parts de revenu |

### Démarrage rapide

```bash
uv run python data/generate_data.py   # data/analytics.duckdb (incl. real-data table)
uv run python run.py            # list cases
uv run python run.py 1          # run case 1
uv run python run.py 26         # real-data case
uv run --extra dev pytest -q    # 43 regression tests
uv run python scripts/report.py # reports/index.html
cd dbt && uv run dbt build --profiles-dir .   # dbt: models + 18 tests
```

Le lanceur affiche la question du cas, exécute le SQL sur `data/analytics.duckdb` et rend le résultat en tableau. Le rapport graphique est publié automatiquement sur GitHub Pages à chaque push.

## Résultat

Chaque cas couvre un motif de fonction de fenêtre précis, et les conclusions sont honnêtes plutôt que fabriquées. Trois signaux en avant-goût (chiffres ancrés dans `cases.md`) :

- l’entonnoir perd **78 %** à add-to-cart → checkout (54 % pour l’étape vue → panier) ;
- la rétention tombe de **environ 19,5 %** (J1) à **environ 4 %** (J30) — la fuite est dans la fenêtre d’onboarding ;
- seuls **3,5 %** des acheteurs reviennent (896 acheteurs, 31 réachats) — un moteur d’achat unique.

Également :

- le RFM dégénère en une histoire de récence ; le décile supérieur ne délivre que 22 % du revenu (pas de « baleines ») ;
- le churn de clients grimpe à environ 15 % par mois alors même que le MRR compose ;
- la sessionisation reproduit les 80 k sessions pré-affectées à **99,6 %** de fidélité ;
- **les données réelles inversent la conclusion** : sur UCI Online Retail II, 72,4 % des clients reviennent et les clients à 11 commandes ou plus (14,9 % de la base) portent 65 % du revenu — même SQL, réponse métier opposée.

Séparer la question et le SQL dans un même fichier, plus des invariants de régression, rend les cas auto-vérifiants : 43 tests pytest et 18 tests dbt gardent `cases.md` et le code synchronisés, et `dbt build` est vert en CI.

### Tableau de bord interactif

La même couche SQL à une autre échelle : un coordinateur Trino local tient l’`analytics.duckdb` de ce projet et le `promo.db` de [Promo Margin Lab](../promo/) comme deux catalogues séparés, et planifie une requête sur les deux.

Le tableau du bord est une seule instruction `UNION ALL` sur deux catalogues, pas deux résultats recousus dans le code — rien n’a été exporté, Trino ouvre les deux fichiers en lecture seule sur place. Les catalogues sont déclarés en `.properties` statiques : ajouter une source, c’est un fichier et un redémarrage du coordinateur, pas une modification de pipeline.

<iframe src="/demos/trino-federation/index.html" title="Fédération Trino — un seul point d’entrée SQL sur deux marts DuckDB : volumes par catalogue, mix d’événements et marge promo par catégorie" height="720" loading="lazy" data-demo-fit style="width:100%;border:0;border-radius:10px"></iframe>

[Ouvrir le bord en plein écran →](/demos/trino-federation/index.html)

## Ce que j’ai compris

La même requête soutient des conclusions métier opposées selon les données : un cas n’est honnête que s’il montre les deux. Le cas sur données réelles qui renverse le cas synthétique est la partie la plus utile : il sépare les techniques SQL qui se transfèrent des propriétés des données générées qui, elles, ne se transfèrent pas.

La seconde leçon est qu’une bibliothèque de cas devient fiable quand elle se vérifie elle-même. Les invariants de régression et une couche dbt transforment « la requête semble juste » en « la requête renvoie toujours la réponse ancrée », et c’est ce qui permet à la collection de grandir sans dériver.

## Points de discussion

- **Pourquoi un cas par fichier plutôt qu’un long script.** Un cas autonome peut être lu, exécuté et vérifié isolément.
- **Pourquoi inclure un cas sur données réelles.** Il marque la frontière où les motifs synthétiques cessent de prédire le comportement réel.
- **Pourquoi chaque cas porte un invariant.** Un résultat déterministe ancré rend visible, au lieu de silencieuse, toute modification des données ou du SQL.
- **Ce que je ferais autrement.** Ajouter le cas sur données réelles plus tôt, parce qu’il recadre la lecture de chaque conclusion synthétique.

## Limites

25 cas sur 26 sont synthétiques : leurs chiffres décrivent la forme de données générées, pas le comportement d’un produit réel. Le cas 26 sur UCI Online Retail II montre jusqu’où la conclusion peut basculer sur des données réelles (72,4 % de réachat contre 3,5 %) — c’est la frontière honnête d’applicabilité : les motifs SQL se transfèrent, les métriques précises non.

## Documentation

- [Rapport interactif → nikitaboyarkin.github.io/sql-analytics-case-study](https://nikitaboyarkin.github.io/sql-analytics-case-study/)
- [GitHub → sql-analytics-case-study](https://github.com/NikitaBoyarkin/sql-analytics-case-study)
