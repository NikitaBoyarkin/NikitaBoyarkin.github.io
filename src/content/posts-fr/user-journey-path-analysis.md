---
title: "User Journey / Path Analysis : où se perd l'utilisateur"
date: 2026-08-27
category: guide
image: /images/og/user-journey-path-analysis.png
tags:
  - product-analytics
  - user-journey
  - path-analysis
excerpt: "L'utilisateur ne perçoit la valeur qu'au bout d'une semaine — ce n'est pas un problème de produit, c'est un problème de parcours. Comment analyser le user journey étape par étape, repérer le goulot d'étranglement et réduire le time-to-value de 144 heures à 24."
related:
  - /posts/first-value-moment-activation/
  - /projects/volta/
  - /posts/cohort-triangles-retention/
  - /glossary/funnel/
keywords:
  - analyse du parcours utilisateur
  - path analysis
  - analyse des trajectoires utilisateurs
draft: false
---

Dans un produit SaaS collaboratif, nous avons perdu 86 % des inscriptions entre le premier projet et la valeur. Le tableau de bord affichait un bel entonnoir d'onboarding, mais personne ne voyait que l'utilisateur médian mettait six jours à atteindre son premier « moment wow » — et que 88 % décrochaient avant.

La carte de parcours construite à partir des journaux d'événements a révélé un obstacle précis : l'étape d'invitation de l'équipe, avec une conversion de 30 %. Sans path analysis, cette faille reste invisible.

## Version courte

L'**analyse du parcours utilisateur (User Journey Path Analysis)** est une décomposition systématique de toutes les étapes, du déclencheur à l'objectif, avec mesure du temps, de la conversion et des émotions à chaque transition. L'objectif : passer d'une expérience *supposée* à une expérience *réelle* (ce que l'utilisateur fait dans les logs).

L'analyste reconstruit le parcours à partir des événements, segmente par étape, calcule le time-to-value par percentiles, cherche les goulots d'étranglement, compare les trajectoires des utilisateurs convertis et de ceux qui ont décroché, et repère les boucles anormales.

Dans le cas ci-dessous, un parcours en six étapes a été réduit de 144 à 24 heures, faisant passer la rétention D30 de 22 % à 41 % — soit +570 utilisateurs retenus par mois et +$1.23M d'ARR.

## Qu'est-ce que le parcours utilisateur et pourquoi l'analyser

Le **parcours utilisateur (User Journey)** est une description détaillée de l'expérience d'interaction avec le produit : de la prise de conscience du problème à l'atteinte de l'objectif. **L'analyse des parcours** consiste à identifier tous les points de contact, actions, émotions et points de friction sur ce chemin.

Quatre bénéfices :

- **l'empathie** — l'équipe voit le produit par les yeux du client ;
- **les goulots d'étranglement** — le parcours montre *où* dans la séquence la masse se perd (ce que l'entonnoir agrégé ne donne pas) ;
- **la priorisation** — les ressources vont vers l'obstacle au plus fort drop-off ;
- **la vision globale** — l'analyse englobe l'écosystème : recherche, publicité, support.

La carte de parcours se compose de couches :

- persona ;
- déclencheur / objectif ;
- points de contact ;
- actions ;
- pensées et ressentis ;
- points de friction ;
- opportunités.

Chaque couche répond à sa propre question : *qui* avance, *pourquoi* est-il venu, *où* rencontre-t-il le produit, *que* fait-il, *que* pense-t-il, *qu'est-ce qui* le bloque, *comment* corriger.

## Méthodes d'analyse : de l'entonnoir aux séquences

Le path analysis n'est pas une seule technique, mais un ensemble de méthodes, chacune répondant à sa question.

- **Entonnoir de parcours.** Combien ont atteint chaque étape, quel pourcentage a décroché entre deux étapes. Répond à « où la masse se perd ». Adapté aux parcours linéaires, mais masque les embranchements et les boucles.
- **Common paths.** Au lieu d'une séquence prédéfinie, on observe les trajectoires réelles : `A → B → C → D` chez 32 % des utilisateurs, `A → C → B → D` chez 18 %, `A → B → B → C` chez 9 %. Révèle les détours et les bouclages que l'entonnoir lisse.
- **Time-to-conversion par étape.** Pour chaque transition, la distribution du temps : médiane, p75, p90. La médiane est plus pertinente que la moyenne — la distribution est asymétrique, une queue lourde tire la moyenne vers le haut.
- **Segmentation convertis vs décrocheurs.** Quelles étapes les convertis font-ils que les décrocheurs ne font pas ? Quel événement de la première semaine est le *strongest predictor* de rétention ? Base pour trouver le First Activation Event.
- **Boucles anormales.** Utilisateurs qui répètent une étape 3+, 5+, 10+ fois : signe de friction (formulaire non rempli, bouton introuvable, KYC qui ne passe pas). Souvent le signal *actionable* le plus concret.
- **Comparaison par segments.** Le parcours diffère-t-il selon le canal, l'appareil, la géographie, l'offre ? Un même produit peut avoir deux customer journeys distinctes pour deux segments.

La méthodologie suit cinq étapes : scope → collecte des données (logs + entretiens) → carte de parcours → points de friction → recommandations. C'est un cycle Analyze → Improve → Measure → Repeat.

## Cas pratique : SaaS collaboratif, time-to-value de 6 jours

### Contexte du problème

Produit SaaS pour le travail en équipe, 3 000 nouvelles inscriptions par mois. Plainte du produit : « L'utilisateur ne voit la valeur qu'au bout d'une semaine ». Objectif métier : réduire le time-to-value. Sans path analysis, impossible de savoir où le temps se perd : onboarding ? création de projet ? invitation de l'équipe ? session collaborative ?

### Étape 1 : Carte du parcours actuel

Je reconstruis le parcours à partir des journaux d'événements : pour chaque utilisateur, je trouve la date de première occurrence de chaque événement depuis l'inscription, puis je calcule la distribution.

```sql
WITH user_journey AS (
  SELECT
    u.user_id,
    u.signup_date,
    MIN(CASE WHEN e.event_name = 'onboarding_completed'
             THEN e.event_date END) AS onboarding_completed,
    MIN(CASE WHEN e.event_name = 'first_project_created'
             THEN e.event_date END) AS first_project,
    MIN(CASE WHEN e.event_name = 'team_member_invited'
             THEN e.event_date END) AS first_invite,
    MIN(CASE WHEN e.event_name = 'collaboration_session'
             THEN e.event_date END) AS first_collaboration,
    MIN(CASE WHEN e.event_name = 'value_moment'
             THEN e.event_date END) AS value_moment
  FROM users u
  LEFT JOIN events e ON u.user_id = e.user_id
  WHERE u.signup_date >= CURRENT_DATE - INTERVAL '3 months'
  GROUP BY u.user_id, u.signup_date
),
time_deltas AS (
  SELECT user_id,
    EXTRACT(EPOCH FROM (onboarding_completed - signup_date)) / 3600 AS hours_to_onboarding,
    EXTRACT(EPOCH FROM (first_project - signup_date))     / 3600 AS hours_to_project,
    EXTRACT(EPOCH FROM (first_invite - signup_date))      / 3600 AS hours_to_invite,
    EXTRACT(EPOCH FROM (value_moment - signup_date))      / 3600 AS hours_to_value
  FROM user_journey
)
SELECT 'Signup → Onboarding' AS step,
       AVG(hours_to_onboarding) AS avg_hours,
       MEDIAN(hours_to_onboarding) AS median_hours,
       PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY hours_to_onboarding) AS p75,
       PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY hours_to_onboarding) AS p90
FROM time_deltas
UNION ALL
SELECT 'Signup → First Project', AVG(hours_to_project), MEDIAN(hours_to_project),
       PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY hours_to_project),
       PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY hours_to_project)
FROM time_deltas
UNION ALL
SELECT 'Signup → Team Invite', AVG(hours_to_invite), MEDIAN(hours_to_invite),
       PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY hours_to_invite),
       PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY hours_to_invite)
FROM time_deltas
UNION ALL
SELECT 'Signup → Value Moment', AVG(hours_to_value), MEDIAN(hours_to_value),
       PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY hours_to_value),
       PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY hours_to_value)
FROM time_deltas;
```

Parcours actuel en heures :

| Étape | Moyenne | Médiane | P75 | P90 |
|---|---|---|---|---|
| Signup → Onboarding | 2.5 | 1.2 | 3.0 | 5.5 |
| Signup → First Project | 18 | 8 | 24 | 48 |
| Signup → Team Invite | 72 | 48 | 96 | 144 |
| Signup → Collaboration | 120 | 96 | 144 | 192 |
| **Signup → Value** | **168** | **144** | **192** | **240** |

Le problème ne vient pas de l'onboarding (1,2 heure), mais de quelque part entre le premier projet (8 heures) et l'invitation de l'équipe (48 heures).

Le time-to-value médian est de 144 heures, soit six jours. Le p90 est de 240 heures, dix jours. Autrement dit, la moitié des utilisateurs qui atteignent la valeur attendent une semaine, et 10 % presque une semaine et demie.

### Étape 2 : Corrélation entre time-to-value et rétention

Avant d'optimiser, je vérifie que le time-to-value prédit réellement la rétention. Je répartis les utilisateurs en buckets selon le jour d'atteinte de la valeur et j'observe la rétention D30.

```sql
WITH ttv_analysis AS (
  SELECT
    u.user_id,
    EXTRACT(DAY FROM (v.value_moment - u.signup_date)) AS days_to_value,
    CASE
      WHEN EXTRACT(DAY FROM (v.value_moment - u.signup_date)) <= 1 THEN 'same_day'
      WHEN EXTRACT(DAY FROM (v.value_moment - u.signup_date)) <= 3 THEN 'within_3d'
      WHEN EXTRACT(DAY FROM (v.value_moment - u.signup_date)) <= 7 THEN 'within_7d'
      ELSE 'after_7d'
    END AS ttv_bucket,
    MAX(CASE WHEN e.event_date > u.signup_date + 23
              AND e.event_date <= u.signup_date + 30
             THEN 1 ELSE 0 END) AS retained_d30
  FROM users u
  JOIN events v ON u.user_id = v.user_id AND v.event_name = 'value_moment'
  LEFT JOIN events e ON u.user_id = e.user_id
  WHERE u.signup_date >= CURRENT_DATE - INTERVAL '4 months'
    AND u.signup_date < CURRENT_DATE - INTERVAL '1 month'
  GROUP BY u.user_id, days_to_value
)
SELECT ttv_bucket, COUNT(*) AS users,
       ROUND(AVG(retained_d30) * 100, 2) AS d30_retention
FROM ttv_analysis
GROUP BY ttv_bucket;
```

Résultat :

| Bucket TTV | Utilisateurs | D30 Retention |
|---|---|---|
| Same day | 450 | 68% |
| Within 3 days | 1 200 | 52% |
| Within 7 days | 900 | 31% |
| After 7 days | 450 | 12% |

Les utilisateurs qui atteignent la valeur le jour de leur inscription sont retenus 5,7 fois mieux que ceux qui y parviennent au bout d'une semaine. La corrélation entre time-to-value et rétention est de r = 0.73. C'est l'un des prédicteurs de rétention les plus puissants : le parcours vaut donc la peine d'être raccourci.

### Étape 3 : Entonnoir de parcours — où se situe l'obstacle

Je cherche maintenant le goulot d'étranglement précis : l'entonnoir de parcours sur 30 jours.

```sql
WITH funnel AS (
  SELECT 'signed_up' AS step, COUNT(*) AS users
  FROM users WHERE signup_date >= CURRENT_DATE - INTERVAL '30 days'
  UNION ALL
  SELECT 'completed_onboarding', COUNT(DISTINCT user_id) FROM events
  WHERE event_name = 'onboarding_completed'
    AND event_date >= CURRENT_DATE - INTERVAL '30 days'
  UNION ALL
  SELECT 'created_first_project', COUNT(DISTINCT user_id) FROM events
  WHERE event_name = 'first_project_created'
    AND event_date >= CURRENT_DATE - INTERVAL '30 days'
  UNION ALL
  SELECT 'invited_team_member', COUNT(DISTINCT user_id) FROM events
  WHERE event_name = 'team_member_invited'
    AND event_date >= CURRENT_DATE - INTERVAL '30 days'
  UNION ALL
  SELECT 'had_collaboration', COUNT(DISTINCT user_id) FROM events
  WHERE event_name = 'collaboration_session'
    AND event_date >= CURRENT_DATE - INTERVAL '30 days'
  UNION ALL
  SELECT 'reached_value', COUNT(DISTINCT user_id) FROM events
  WHERE event_name = 'value_moment'
    AND event_date >= CURRENT_DATE - INTERVAL '30 days'
)
SELECT step, users,
       ROUND(users * 100.0 / FIRST_VALUE(users) OVER () AS 2) AS pct_of_top,
       LAG(users) OVER () - users AS drop_off,
       ROUND(users * 100.0 / LAG(users) OVER () AS 2) AS step_conversion
FROM funnel;
```

L'entonnoir :

| Étape | Utilisateurs | % du départ | Drop-off | Conversion d'étape |
|---|---|---|---|---|
| Signed up | 3 000 | 100% | — | — |
| Completed onboarding | 1 950 | 65% | -1 050 | 65% |
| Created first project | 1 365 | 45.5% | -585 | 70% |
| **Invited team member** | 410 | 13.7% | **-955** | **30%** |
| Had collaboration | 287 | 9.6% | -123 | 70% |
| Reached value | 201 | 6.7% | -86 | 70% |

L'obstacle critique est `invited_team_member` : conversion d'étape de 30 %, 955 personnes ont décroché. Avant et après, la conversion est de 65–70 % — le produit fonctionne, c'est l'invitation de l'équipe qui crée de la friction. Voilà le goulot d'étranglement que le path analysis révèle et que l'entonnoir de haut niveau ne montre pas.

### Étape 4 : Hypothèses et modifications

Trois hypothèses sur l'obstacle :

- (1) l'invitation exige une adresse e-mail ;
- (2) pas de modèles — un projet vide fait peur ;
- (3) la valeur suppose une session collaborative — il faut attendre les autres.

Modifications du sprint 24 :

- **Solo mode** — valeur sans inviter l'équipe, modèles préremplis en un clic, tutoriel interactif ;
- **simplification de l'invitation** — invitation par lien au lieu de l'e-mail, auto-invitation depuis les contacts, possibilité de passer l'étape ;
- **quick start** (à part) — projets modèles « Project Kickoff » (2 minutes de configuration), « Sprint Planning » (3 minutes), « Team Retrospective » (5 minutes).

### Étape 5 : Résultats du test A/B

Je compare le time-to-value et la rétention avant et après les modifications.

```sql
SELECT group_name, COUNT(*) AS users,
  MEDIAN(EXTRACT(EPOCH FROM (value_moment - signup_date)) / 3600) AS median_ttv_hours,
  ROUND(AVG(CASE WHEN EXTRACT(DAY FROM (value_moment - signup_date)) = 0
                 THEN 1 ELSE 0 END) * 100, 2) AS same_day_value_pct,
  ROUND(AVG(retained_d30) * 100, 2) AS d30_retention
FROM (
  SELECT
    CASE WHEN signup_date < '2026-03-15' THEN 'control' ELSE 'treatment' END AS group_name,
    user_id, signup_date, value_moment, retained_d30
  FROM users_with_value
  WHERE signup_date >= CURRENT_DATE - INTERVAL '60 days'
) test_data
GROUP BY group_name;
```

Bilan :

| Métrique | Control | Treatment | Δ |
|---|---|---|---|
| Median TTV (heures) | 144 | 24 | -83% |
| Same day value | 8% | 42% | +34 p. de % |
| Within 3 days | 28% | 68% | +40 p. de % |
| D30 Retention | 22% | 41% | +19 p. de % |

Effet métier : les utilisateurs retenus par mois sont passés de 660 à 1 230 (+570). Avec un ARPU de $30/mois et une durée de vie moyenne de 6 mois, cela donne +$102 600 de MRR, soit un effet annuel de +$1.23M d'ARR. La corrélation entre TTV et rétention reste à r = 0.73 — la mécanique n'a pas changé, c'est la distribution qui a bougé : davantage d'utilisateurs sont entrés dans la zone same-day, où la rétention est de 68 %.

## SQL et Python pour l'analyse de séquences

Dans le cas ci-dessus, le parcours était presque linéaire — des `MIN(CASE WHEN ...)` par étape suffisaient. Dans un produit réel, les parcours se ramifient et il faut une autre approche : agréger les événements en tableau puis analyser ce tableau.

Squelette PostgreSQL pour extraire les popular paths :

```sql
WITH ordered_events AS (
  SELECT user_id, event_name,
         ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY event_date) AS step_n
  FROM events
  WHERE event_date >= CURRENT_DATE - INTERVAL '30 days'
),
paths AS (
  SELECT user_id, ARRAY_AGG(event_name ORDER BY step_n) AS path
  FROM ordered_events GROUP BY user_id
)
SELECT path, COUNT(*) AS users FROM paths
GROUP BY path ORDER BY users DESC LIMIT 20;
```

`ARRAY_AGG ... ORDER BY` assemble la séquence ordonnée d'événements — c'est le raw path. Le regroupement par tableau donne les fréquences des trajectoires. Pour les parcours longs, on tronque le tableau aux N premières étapes.

Squelette Python pour chercher les common paths et les bouclages :

```python
import pandas as pd
from collections import Counter

def common_paths(events: pd.DataFrame, max_len: int = 5, top: int = 20):
    """Renvoie les top-N trajectoires les plus fréquentes de longueur ≤ max_len."""
    paths = (
        events.sort_values(["user_id", "event_at"])
             .groupby("user_id")["event_name"]
             .apply(lambda s: tuple(s.tolist()[:max_len]))
    )
    return Counter(paths).most_common(top)

def loops(events: pd.DataFrame, repeat_threshold: int = 3):
    """Utilisateurs répétant un même événement ≥ repeat_threshold fois de suite."""
    def has_loop(seq):
        last, count = None, 0
        for x in seq:
            if x == last:
                count += 1
                if count >= repeat_threshold:
                    return True
            else:
                last, count = x, 1
        return False
    return (
        events.sort_values(["user_id", "event_at"])
             .groupby("user_id")["event_name"]
             .apply(lambda s: has_loop(s.tolist()))
             .loc[lambda s: s].index.tolist()
    )
```

`common_paths` donne les fréquences des trajectoires réelles, `loops` — les utilisateurs qui bouclent (signe de friction : bouton introuvable, formulaire qui ne passe pas).

Pour l'analyse graphique des transitions, networkx convient : nœuds = événements, arêtes = transitions, poids = fréquences. Le PageRank sur un tel graphe fait ressortir les « écrans goulots » par lesquels passent la plupart des trajectoires.

## Comparer les parcours des convertis et des décrocheurs

La tranche la plus *actionable* est la comparaison des trajectoires de ceux qui ont atteint la valeur et de ceux qui ont abandonné.

Algorithme : étiqueter `converter` (présence de `value_moment` dans les 30 jours) et `churned` (présence de `signed_up`, absence de `value_moment`, mais des événements dans les 7 premiers jours). Construire les common paths des 5–7 premières étapes pour chaque segment.

Puis repérer les étapes présentant un écart `P(step | converter) − P(step | churned)` ; vérifier que cet écart n'est pas un selection bias (si une étape n'est faite que par les « bons » utilisateurs venus d'un canal long, c'est une corrélation, pas un levier).

Contrôle : segmentation par canal et par cohorte. Les étapes à fort lift positif sont candidates au First Activation Event. Celles à fort lift négatif sont candidates au rôle d'obstacle.

## Checklist de l'analyste

- Commencer par le « pourquoi » : quel parcours, pour quelle persona, dans quel objectif. Sans scope, le path analysis devient une fouille dans les logs.
- Collecter des données, pas des suppositions : les logs quantitatifs montrent *ce qui* se passe, les entretiens qualitatifs — *pourquoi*.
- Mesurer la distribution du temps, pas la moyenne. Médiane, p75, p90 — la moyenne est inutile sur des données asymétriques.
- Chercher le goulot au plus grand drop-off, au lieu d'optimiser toutes les étapes d'affilée.
- Segmenter convertis et décrocheurs — la comparaison des trajectoires est le chemin le plus direct vers une hypothèse.
- Vérifier l'absence de selection bias sur l'obstacle avant le test A/B : la corrélation entre une étape et la rétention peut être un artefact de canal.
- Itérer : Analyze → Improve → Measure → Repeat.

## Conclusions

- **User Journey** n'est pas un seul graphique, mais un ensemble de méthodes. L'entonnoir montre où la masse se perd, les common paths comment les utilisateurs avancent réellement, le time-to-conversion où ils bloquent, et la comparaison convertis / décrocheurs ce qui distingue le succès du churn.
- Chercher le **goulot d'étranglement**, pas améliorer tout à la fois. Une seule étape — l'invitation de l'équipe avec 30 % de conversion — a coûté 955 décrochages. Sa correction a apporté +19 p. de % de rétention ; corriger l'onboarding (65 %) aurait donné un ordre de grandeur de moins.
- **Time-to-value** est le prédicteur de rétention le plus fort. Corrélation r = 0.73, écart de rétention D30 d'un facteur 5,7 entre same-day et after-7d. Réduire le TTV de 144 à 24 heures a fait passer la rétention de 22 % à 41 %.
- Mesurer la **distribution**, pas la moyenne. Médiane de 144 heures et moyenne de 168 heures — c'est toute la différence entre « six jours » et « sept jours » dans l'énoncé du problème.
- **Path analysis** est un cycle, pas un rapport. Après avoir modifié le parcours, on mesure le résultat, on cherche le nouveau goulot, on recommence.
- **Solo mode et modèles** neutralisent l'invitation en tant qu'obstacle. Quand la valeur du produit dépend d'autres utilisateurs, le levier le moins coûteux est de fournir une première valeur sans eux : solo mode + modèles ont réduit le parcours jusqu'à la valeur de 83 %.
