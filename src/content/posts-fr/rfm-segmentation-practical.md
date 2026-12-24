---
title: "Segmentation RFM des clients"
date: 2025-04-24
updated: 2026-08-25
category: framework
image: /images/og/rfm-segmentation-practical.png
tags:
  - rfm
  - segmentation
  - customer-analytics
  - sql
  - doka
excerpt: "Le RFM répartit les clients selon trois axes — récence, fréquence, montant — et transforme le scoring en actions. Un cadre pratique avec SQL, analyse des pièges et étude de cas."
related:
  - /projects/rfm/
  - /posts/cohort-retention-guide/
  - /posts/bayesian-ab-testing/
  - /posts/telegram-reporting-bot/
  - https://github.com/NikitaBoyarkin/volta-banking
keywords:
  - segmentation RFM SQL
  - scoring RFM quantiles
  - segmentation clients par récence et fréquence
draft: false
---

## Version courte

La segmentation RFM répartit chaque client selon trois axes :

- **Recency** (récence) — nombre de jours écoulés depuis le dernier achat.
- **Frequency** (fréquence) — nombre d'achats sur la période.
- **Monetary** (montant) — combien d'argent le client a rapporté.

Chaque axe reçoit un score de 1 à 5 selon les quantiles.

Les trois scores forment ensemble une cellule comme `R5-F4-M3` — c'est « un client fidèle avec une Recency élevée, mais un montant moyen ».

La cellule est ensuite regroupée en segment :

- « champions »,
- « en zone de risque »,
- « perdus »

> et chaque segment reçoit son action propre.

La méthode est populaire parce qu'elle fonctionne sur presque toutes les données transactionnelles et ne requiert aucun apprentissage automatique.

Elle est interprétable : le service marketing comprend « champions » sans traduction.

## Exemple

SQL de base pour calculer les trois métriques pour chaque client sur les 12 derniers mois :

```sql
SELECT
  customer_id,
  -- Récence : jours depuis le dernier achat
  DATEDIFF(
    CURRENT_DATE,
    MAX(order_date)
  ) AS recency,
  -- Fréquence : nombre de commandes uniques
  COUNT(DISTINCT order_id) AS frequency,
  -- Montant : revenu sur la période
  SUM(amount) AS monetary
FROM orders
WHERE order_date >= DATE_SUB(
  CURRENT_DATE,
  INTERVAL 12 MONTH
)
GROUP BY customer_id;
```

On obtient une table avec un client par ligne et trois nombres.

Ces nombres sont ensuite convertis en scores de 1 à 5 puis regroupés en segments.

<iframe src="/demos/rfm/index.html" title="Carte interactive des segments RFM : grille 5×5 par récence et fréquence, survolez une cellule" height="540" loading="lazy" style="width:100%;border:0;border-radius:10px"></iframe>

## Comment l'écrire

Le score de chaque axe est le numéro du quantile dans lequel tombe le client.

Cinq quantiles = cinq scores.

En SQL, il est pratique de passer par `NTILE(5)` :

```sql
WITH metrics AS (
  -- Requête de la section « Exemple »
  SELECT customer_id,
         recency,
         frequency,
         monetary
  FROM rfm_raw
),
scored AS (
  SELECT
    customer_id,
    -- Recency inversé : moins de jours = mieux
    6 - NTILE(5) OVER (ORDER BY recency) AS r,
    NTILE(5) OVER (ORDER BY frequency) AS f,
    NTILE(5) OVER (ORDER BY monetary) AS m
  FROM metrics
)
SELECT *,
  CONCAT('R', r, '-F', f, '-M', m) AS rfm_cell
FROM scored;
```

`NTILE(5)` divise les lignes en cinq groupes de taille égale et renvoie le numéro du groupe.

Pour Frequency et Monetary, « plus = mieux », donc le tri se fait par ordre croissant.

Pour Recency, « moins de jours = mieux », donc on inverse le score via `6 - NTILE(...)`.

Les valeurs possibles du score sont les entiers de 1 à 5 pour chaque axe. La cellule finale est une chaîne du type `R4-F3-M5`.

Au total, 5 × 5 × 5 = 125 cellules.

En pratique, autant de segments ne sont pas nécessaires : on regroupe les cellules en 5 à 10 segments métier selon des règles.

## Comment le comprendre

### Pourquoi Recency est inversée

Recency est le seul axe où « moins » signifie « mieux ».

Un client qui a acheté hier est plus précieux que celui qui a acheté il y a six mois.

Si l'on n'en tient pas compte et que l'on attribue le score par ordre croissant, les champions reçoivent `R1` et les clients perdus `R5`, et toute la logique des segments s'inverse.

L'inversion via `6 - NTILE(5)` place les clients anciens en `R1` et les récents en `R5`.

### La fenêtre d'observation modifie le segment

La période sur laquelle les métriques sont calculées détermine le résultat.

Sur 30 jours, une fréquence de 2 correspond à un client actif.

Sur 365 jours, une fréquence de 2 correspond à un acheteur occasionnel.

La fenêtre se choisit selon le cycle du produit :

- pour les abonnements — 1 à 3 mois,
- pour le retail — 6 à 12 mois,
- pour l'immobilier — plusieurs années.

### `NTILE` se brise sur les ex æquo

`NTILE(5)` divise en groupes de taille égale selon les lignes, et non selon les valeurs.

Si de nombreux clients ont la même fréquence (par exemple 1 achat), les frontières des quantiles passent à l'intérieur d'un groupe de valeurs identiques — deux clients avec une fréquence de 1 reçoivent des scores différents.

C'est du bruit.

Solutions :

- Utiliser des rangs (`RANK`/`DENSE_RANK`) et diviser manuellement selon des seuils.
- Fixer les seuils à l'avance : « Recency ≤ 30 jours = 5 points ».
- Pour Frequency, traiter « aucun achat » comme un segment nul distinct.

### Quantiles vs moyenne

Parfois, le score est calculé par rapport à la moyenne : « au-dessus de la moyenne = 5 ».

Cela casse la segmentation lorsque la distribution est asymétrique — en e-commerce, 80 % des clients ont 1 achat, et « au-dessus de la moyenne » ne retient presque personne.

Les quantiles sont plus stables : chaque score regroupe ~20 % de la base, et les segments sont comparables en taille.

## Astuces

- Choisissez la fenêtre d'observation selon le cycle du produit, et non par défaut 12 mois.
- Inversez obligatoirement Recency — c'est l'erreur la plus fréquente.
- Fréquence = 0 (le client n'a rien acheté dans la fenêtre) — un segment distinct « dormants », à ne pas mélanger avec une fréquence de 1.
- Faites 5 à 10 segments, pas 125. Le métier ne peut pas gérer un plus grand nombre d'actions.
- Vérifiez la taille des segments : les « champions » doivent représenter 5 à 20 %, pas 80 %.
- Un même client peut changer de segment d'une fenêtre à l'autre — c'est normal, pas un bug.
- Monetary sans Frequency est peu significatif : un gros ticket unique ≠ fidélité.

## En pratique

Dans le projet [volta-banking](https://github.com/NikitaBoyarkin/volta-banking) — analytique d'une néobanque — je n'ai pas utilisé le RFM classique avec scores quantiliques de 1 à 5.

J'ai plutôt appliqué K-Means sur un ensemble de caractéristiques comportementales :

- nombre de transactions par mois,
- panier moyen,
- solde d'épargne,
- connexions par semaine,
- virements P2P,
- revenu mensuel.

C'est une approche de style RFM : la même idée « récence + activité + argent », mais en multidimensionnel.

Pourquoi pas le RFM classique :

- Dans une néobanque, « activité » ne se résume pas aux achats.
  > Connexions, P2P et épargne portent un signal de fidélité qui ne rentre pas dans R/F/M.
- K-Means sur des caractéristiques standardisées trouve des groupes naturels, au lieu d'imposer des frontières par quantiles.
- Les segments se sont révélés plus riches de sens :
  - « Power Users »,
  - « Growth Users »,
  - « Casual Users »,
  - « Dormant Users »

  > avec un lien vers le revenu et une stratégie de monétisation pour chaque cluster.

Le RFM classique avec quantiles convient lorsque les données sont peu nombreuses, qu'il n'y a que trois caractéristiques et qu'une segmentation rapide et interprétable sans ML est nécessaire.

Lorsqu'il y a plus de trois caractéristiques et qu'elles sont hétérogènes, la classification par clusters est plus honnête.

Dans les deux cas, le résultat essentiel n'est pas les scores, mais l'action associée au segment :

- « Dormant Users → réactivation par push avec cashback »,
- « Growth Users → upsel vers Premium ».

Recette pour démarrer avec le RFM classique :

1. Calculez R/F/M sur une fenêtre adaptée au cycle du produit.
2. Attribuez les scores via `NTILE(5)`, en inversant Recency.
3. Regroupez les 125 cellules en 6 à 8 segments à l'aide de règles `CASE WHEN`.
4. Associez à chaque segment une action et une métrique de succès.
5. Revérifiez après 2 à 4 semaines : les segments se déplacent, les actions s'affinent.

## Questions-réponses d'entretien

<details>
<summary>❓ Combien de segments faut-il obtenir après un RFM ?</summary>

5 à 10. Moins de cinq — c'est trop grossier, les différences entre groupes se perdent.

Plus de dix — le service marketing ne peut pas mener une action distincte pour chacun, et la segmentation devient un exercice académique.

Les 125 cellules R×F×M sont ramenées à 6 à 8 segments métier par des règles `CASE WHEN`.

> Règle : un segment = une action = une métrique de succès.

— Nikita Boyarkin
</details>

<details>
<summary>❓ Quand choisir le RFM classique, et quand opter pour un clustering K-Means ?</summary>

Le RFM classique — lorsqu'il y a exactement trois caractéristiques (récence, fréquence, montant), que les données sont peu nombreuses et que l'interprétabilité sans ML est requise : les segments se lisent par le métier sans traduction.

K-Means — lorsqu'il y a plus de trois caractéristiques et qu'elles sont hétérogènes (connexions, P2P, solde, canal), et que les frontières des quantiles imposent des seuils artificiels.

K-Means trouve des groupes naturels, mais exige une standardisation des caractéristiques et une vérification de la stabilité (relances avec des seeds différents).

— Nikita Boyarkin
</details>

<details>
<summary>❓ Que faire des clients dont Monetary = 0 ?</summary>

Ce sont des clients avec des achats à montant nul — retours, essais gratuits, erreurs de comptabilisation.

Ne les mélangez pas avec les clients payants dans le scoring commun.

Options :

- un segment distinct « montant nul »,
- un filtre avant le scoring,
- ou le remplacement de Monetary par « panier moyen » / « marge ».

L'essentiel — ne pas leur attribuer un score M5 par quantile s'il y a beaucoup de zéros : ils fausseraient la distribution et repousseraient les vrais gros clients en M4.

— Nikita Boyarkin
</details>

## Liens

- [volta-banking — clustering RFM d'une néobanque](https://github.com/NikitaBoyarkin/volta-banking) — code complet de l'analyse avec K-Means, profils de segments et stratégies de monétisation
- [Cohort Retention Guide](/posts/cohort-retention-guide/) — l'analyse de cohortes comme complément au RFM
- [Bayesian A/B Testing](/posts/bayesian-ab-testing/) — validation d'hypothèses sur les segments
- [Tableau de bord RFM](/projects/rfm/) — carte interactive des segments
