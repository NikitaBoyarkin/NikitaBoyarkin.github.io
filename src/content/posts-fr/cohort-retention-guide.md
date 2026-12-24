---
title: "Analyse de rétention par cohortes"
date: 2025-04-10
updated: 2026-08-25
category: guide
image: /images/og/cohort-retention-guide.png
tags:
  - retention
  - cohort-analysis
  - python
  - pandas
  - doka
excerpt: "Matrice de rétention par cohortes dans Pandas : pourquoi l'agrégat ment, comment construire un tableau triangulaire, quelles sont ses limites et ce qu'il dit réellement du produit. Avec un cas réel issu de volta-banking."
related:
  - /projects/cohort/
  - /posts/rfm-segmentation-practical/
  - /posts/bayesian-ab-testing/
  - /posts/telegram-reporting-bot/
keywords:
  - analyse de rétention par cohortes Python
  - matrice de rétention par cohortes pandas
  - rétention des utilisateurs par cohortes
draft: false
---

## Version courte

L'analyse par cohortes regroupe les utilisateurs selon leur moment de départ et suit la part qui revient à chaque période suivante. Elle répond à la question « le produit retient-il ses utilisateurs dans le temps ? » — mais plus honnêtement qu'un seul chiffre de rétention.

Une cohorte est un groupe de personnes dont la première action a eu lieu dans une même période (généralement un mois). La matrice de rétention : lignes = cohortes, colonnes = mois depuis le départ, cellule = part des utilisateurs revenus. On obtient un tableau triangulaire : les cohortes récentes n'ont rempli que les premières colonnes.

## Exemple

Construction de la matrice dans Pandas. En entrée, une table d'événements `events` avec `user_id` et `event_date` :

```python
import pandas as pd
import numpy as np

df = pd.read_csv(
  'events.csv', parse_dates=['event_date']
)

# Mois de la première action = cohorte
cohort = (
  df.groupby('user_id')['event_date'].min()
  .reset_index()
  .rename(columns={'event_date': 'cohort_month'})
)
cohort['cohort_month'] = (
  cohort['cohort_month'].dt.to_period('M')
)

# On rejoint la cohorte aux événements
events = df.merge(cohort, on='user_id')
events['activity_month'] = (
  events['event_date'].dt.to_period('M')
)
# Numéro du mois depuis le début (period diff)
events['period'] = (
  events['activity_month'].astype('int64')
  - events['cohort_month'].astype('int64')
)

# Matrice : utilisateurs uniques par cohorte
counts = (
  events
  .groupby(['cohort_month', 'period'])
  ['user_id'].nunique()
  .reset_index()
)
size = cohort.groupby('cohort_month')['user_id'].nunique()
retention = counts.pivot(
  index='cohort_month',
  columns='period',
  values='user_id',
)
# Division par la taille de la cohorte → parts
retention = retention.divide(size, axis=0)
```

En sortie, `retention` est un DataFrame où `retention.loc['2025-01', 3]` est la part de la cohorte de janvier revenue après 3 mois.

<iframe src="/demos/cohort/index.html" title="Matrice triangulaire de rétention : cohortes en lignes, mois depuis le départ en colonnes, survolez une cellule" height="520" loading="lazy" style="width:100%;border:0;border-radius:10px"></iframe>

## Comment l'écrire

### Définir la cohorte

La cohorte est fixée par le point de première action. Ce qui compte comme « premier » dépend de la question :

- **Première visite** — pour un produit où l'activité = présence.
- **Premier achat** — pour la monétisation et le LTV.
- **Inscription** — pour les métriques d'onboarding.

La première visite est le choix le plus sûr par défaut : elle capte tous ceux qui sont entrés dans le produit. Le premier achat écarte ceux qui se sont inscrits sans acheter — c'est une autre histoire.

### La période

La période est le pas des colonnes. Le mois est la norme pour le B2C, la semaine pour les jeunes pousses à cycle rapide, le jour pour les jeux mobiles. On choisit la période de sorte qu'à l'intérieur, la plupart des utilisateurs effectuent au moins un retour.

### Le décalage de période

`period` est la différence entre le mois d'activité et le mois de la cohorte. `period = 0` est le mois du départ, `period = 1` le mois suivant. Ce n'est pas « le deuxième mois calendaire », mais « le mois N depuis le départ de la cohorte concernée ».

## Comment le comprendre

### Pourquoi la matrice est triangulaire

La cohorte « janvier 2025 » a, en mars, `period` 0, 1, 2. La cohorte « mars 2025 » n'a, au même moment, que `period` 0. Le coin supérieur droit est donc vide — les périodes futures ne sont pas encore arrivées. Ce ne sont pas des données manquantes, c'est la structure même du tableau.

### Le bord droit n'est pas fiable

Les colonnes tardives contiennent moins de cohortes, donc la moyenne par colonne saute. Si `period = 6` ne contient qu'une seule cohorte, ses 35 % ne sont pas « la rétention au sixième mois », mais « la rétention d'une seule cohorte ». Ne tirez pas de conclusions sur la rétention à long terme depuis le bord droit tant que 5–10 cohortes ne se sont pas accumulées.

### La colonne 0 = 100 % par définition

Au mois zéro, le client est toujours présent — il vient de démarrer. Donc `period = 0` vaut toujours 100 % (ou s'en approche). Cette colonne ne porte aucun signal sur la rétention, elle sert de base. On la garde pour l'auto-vérification : si `period = 0` n'est pas 100 %, il y a une erreur dans le code.

### Diagonales et saisonnalité

Si toutes les cohortes chutent à `period = 3`, c'est un cycle du produit. Si la chute touche toutes les cohortes simultanément dans un mois calendaire précis, c'est de la saisonnalité ou un problème commun (incident, livraison). La diagonale « par mois calendaire » détecte la saisonnalité ; « par période » détecte le cycle produit.

### La rétention agrégée ment

Un unique « 30 % de rétention mensuelle » peut signifier :

- Toutes les cohortes retiennent 30 %.
- Les nouvelles retiennent 50 %, les anciennes sont tombées à 10 %.

Le second cas est un problème produit, mais l'agrégat le masque. La matrice par cohortes sépare ces scénarios : on voit sur les lignes qui tient et qui chute.

## Limites

La matrice par cohortes est un outil puissant, mais non exclusif. Voici ce qu'elle ne montre pas :

### Cohorte classique ≠ rolling retention

La matrice de cohortes classique calcule la rétention comme « l'utilisateur a été actif au moins une fois dans la période N ». La rolling retention (ou rétention de retour) raisonne autrement : l'utilisateur est retenu s'il est revenu dans la période N **ou plus tard**. La rolling retention est toujours supérieure ou égale à la classique et reflète mieux la fidélité à long terme, mais elle ne voit pas les « trous » d'activité.

### Aucune pondération par l'activité

La matrice ne distingue pas l'utilisateur qui se connecte une fois par mois de celui qui se connecte chaque jour. Pour les métriques d'« engagement » (utilisateurs actifs quotidiens, durée de session), il faut des outils distincts — au-dessus du découpage par cohortes.

### Comparer des cohortes n'est pas un test A/B

L'écart de rétention entre les cohortes « janvier » et « février » peut venir de la saisonnalité, d'un changement de canaux d'acquisition ou de la composition de l'audience — pas seulement d'une évolution du produit. Pour des conclusions causales, il faut un test A/B à l'intérieur d'une même cohorte.

### Les petites cohortes sont bruitées

Si une cohorte compte moins d'environ 100 utilisateurs, les parts de rétention sautent de 0 % à 100 % d'une période à l'autre. Pour le B2B ou les produits de niche à faible nombre de clients, mieux vaut faire l'analyse par cohortes hebdomadaires ou quotidiennes plutôt que mensuelles.

### Biais de survie dans les colonnes à long terme

Le bord droit de la matrice se compose des cohortes qui ont « survécu » jusqu'à cette période. Si le produit a changé — et il change — les anciennes cohortes ont connu une autre version du produit. Leur rétention ne prédit pas le comportement des nouvelles cohortes aux mêmes échéances.

## Astuces

- Définissez la cohorte selon la question : visite / achat / inscription.
- `period = 0` vaut toujours 100 % — sinon, cherchez un bug dans le code.
- Le bord droit de la matrice n'est pas lisible quand le nombre de cohortes est faible — n'en tirez pas de conclusions.
- Découpez par canal, plateforme, offre : les cohortes issues de la publicité payante se comportent autrement que le trafic organique.
- La rétention sans objectif n'est qu'un nombre. Comparez-la au benchmark du produit ou aux cohortes passées.
- Mettez la matrice à jour chaque mois ; changer le pas recalcule toutes les cohortes.
- Ne confondez pas retention et churn : retention = part des utilisateurs revenus, churn = part de ceux qui sont partis.

## En pratique

Dans le projet [volta-banking](https://github.com/NikitaBoyarkin) — analytique d'une néobanque — la matrice par cohortes a révélé un step-change que l'agrégat masquait. En septembre 2024, la barre de progression du parcours KYC a été modifiée (projet 2 : le test A/B a donné +4,82 points de pourcentage, p<0,0001). Les cohortes d'avant et d'après la correction divergent :

- Les cohortes post-correction (sept.–déc. 2024) affichent une rétention M1 supérieure de +10–12 points de pourcentage aux cohortes pré-correction.
- Toutes les cohortes atteignent un plateau à M5–M6 — segment naturel des utilisateurs fidèles.
- Le plateau post-correction se stabilise plus haut (~25–28 %) — la correction a relevé à la fois l'activation et la rétention à long terme.

Ce que la matrice a apporté, que l'agrégat n'aurait pas apporté :

- On voit précisément où l'amélioration a eu lieu (M1, pas M0) — la correction a donc agi sur le retour, pas sur le démarrage.
- On voit le plateau — donc après M5, travailler la rétention coûte plus cher que travailler l'activation.
- Les découpages par canal et par offre ont révélé un écart de LTV de 3× entre Premium et Free — une hypothèse distincte pour la monétisation.

Recette de démarrage :

1. Prenez les événements bruts, définissez la cohorte par la première visite.
2. Calculez `period` par la différence `astype('int64')` des périodes (plus rapide et plus propre que `apply`).
3. Pivotez en matrice, divisez par la taille de la cohorte.
4. Lisez d'abord la colonne M1 — c'est la plus sensible à la qualité de l'onboarding.
5. Ajoutez des découpages : canal, offre, plateforme. Un découpage = une hypothèse.
6. Comparez les cohortes avant/après changement produit — le step-change se lit sur les lignes.

## Questions-réponses d'entretien

<details>
<summary>Quelle est la différence entre retention et churn ?</summary>

Retention — part des utilisateurs revenus dans la période N. Churn — part de ceux qui sont partis. Dans le cas simple, `retention + churn = 1`, mais les définitions divergent : la retention se calcule depuis la cohorte initiale, tandis que le churn se calcule souvent depuis la base active au début de la période. « 30 % de retention » et « 70 % de churn » peuvent donc décrire des réalités différentes. Précisez la définition sur place.

— Nikita Boyarkin
</details>

<details>
<summary>Faut-il définir la cohorte par la première visite ou par le premier achat ?</summary>

Cela dépend de la question. Le premier achat pour la monétisation, le LTV, le RFM. La première visite pour la rétention en tant que présence, l'onboarding, l'activation. Une erreur fréquente consiste à calculer la rétention sur les achats dans un produit freemium où 80 % des utilisateurs ne paient jamais : la matrice affichera « tout le monde décroche », alors que les utilisateurs reviennent simplement sans acheter. Adaptez la définition à la métrique de la question.

— Nikita Boyarkin
</details>

<details>
<summary>Pourquoi le bord droit d'une matrice de cohortes n'est-il pas fiable, et comment vivre avec ?</summary>

Les colonnes tardives comptent moins de cohortes — en mars, la cohorte « janvier » atteint M2, tandis que « mars » n'en est qu'à M0. Une moyenne sur M6 avec une seule cohorte ne représente pas « la rétention au sixième mois », mais la rétention d'une seule cohorte.

Pour y remédier : ne tirez pas de conclusions sur la rétention à long terme tant qu'une colonne ne rassemble pas 5–10 cohortes ; pour prévoir le LTV, utilisez uniquement les colonnes complètes et un modèle de décroissance, et non la moyenne du bord droit.

— Nikita Boyarkin
</details>

## Liens

- **[Cohort Analysis with Python](https://github.com/NikitaBoyarkin/volta-banking)** — code complet de la matrice par cohortes + visualisation dans le projet volta-banking.
- **[Cohort Analysis — Wikipedia](https://en.wikipedia.org/wiki/Cohort_analysis)** — terminologie de base et histoire de la méthode.
- **[Retention Cohorts — Amplitude](https://amplitude.com/blog/cohort-retention-analysis)** — regard produit sur les cohortes : quel type de rétention choisir et quand.
- **[How to Lie with Retention](https://andrewchen.com/how-to-lie-with-retention-curves/)** — Andrew Chen sur les manipulations des courbes de rétention (et comment ne pas s'y laisser prendre).
- **[Volta Dashboard](https://github.com/NikitaBoyarkin/volta-banking)** — tableau de bord interactif avec matrice par cohortes, découpages et modèle LTV.
