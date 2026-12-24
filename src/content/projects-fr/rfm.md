---
title: Analyse RFM des clients d’une banque
description: "Segmentation des clients d’une banque en 6 segments RFM : le top 20 % concentre 38,2 % du revenu (Gini 0,324). Jeu de données synthétique — 1 983 clients, 9 492 transactions."
star:
  situation: "La banque accumule les transactions de ses clients, mais le marketing envoie la même offre à tout le monde"
  task: "Remplacer l’offre unique par des segments ciblés, chacun avec sa propre stratégie de rétention"
  action: "Nettoyage des transactions, scoring Récence, Fréquence et Montant, segmentation des clients, visualisation de la distribution dans Tableau"
  result: "Six segments nommés ; le top 20 % des clients concentre 38,2 % du revenu (Gini 0,324), et les Champions — 6,4 % de la base — portent 12,1 % du revenu"
track: analytics
hero: images/rfm.svg
ogImage: /images/og/rfm.png
impact:
  - Segments RFM à forte valeur identifiés sur l’ensemble de la base clients
  - "Concentration du revenu mesurée, pas affirmée : le top 20 % des clients détient 38,2 % du revenu (Gini 0,324)"
  - At Risk + Hibernating ≈ 50 % de la base — le principal vivier de réactivation
  - Le marketing dispose de personas clairs pour le ciblage
proof:
  - value: "38.2%"
    label: du revenu détenu par le top 20 %
    kind: measured
  - value: "0.324"
    label: Gini de la concentration du revenu
    kind: measured
  - value: "6"
    label: segments RFM
    kind: derived
tools:
  - Python
  - SQL
  - Tableau
github: https://github.com/NikitaBoyarkin/rfm-analysis-of-bank-clients
date: 2025-12-06
updated: 2026-11-21
demo: demos/rfm/index.html
diagram: "diagrams/rfm-analysis.html"
diagramLabel: "Schéma de flux de données"
related:
  - /posts/rfm-segmentation-practical/
---

## Situation

La banque accumule les données de transaction de ses clients, mais les campagnes marketing tournaient « à plat » : la même offre pour tous. La tâche consiste à découper la base clients en segments homogènes selon trois dimensions — la **Récence** (date du dernier achat), la **Fréquence** (nombre d’opérations) et le **Montant** (revenu total) — puis à construire une stratégie de rétention et de croissance distincte pour chaque groupe.

## Tâche

Il fallait que les campagnes cessent d’adresser la même offre à chaque client ; j’ai donc pris en charge la segmentation de la base selon la récence, la fréquence et le montant, ainsi que la stratégie de rétention propre à chaque groupe qui en découle.

## Actions

**Données :** historique de transactions synthétique (graine = 42) : 10 000 transactions → 9 492 après retrait des anomalies, **1 983 clients actifs**, période 2023-01-01 → 2024-03-30.

**Étapes de l’analyse :**

1. **Nettoyage et préparation** — doublons supprimés, lignes marquées `is_anomaly` écartées.
2. **Calcul des métriques RFM** par client :
   - Récence : jours depuis la dernière transaction
   - Fréquence : nombre d’opérations sur la période
   - Montant : revenu total apporté par le client
3. **Scoring RFM** — chaque dimension est notée en quartiles 1..4 ; les segments se construisent sur des combinaisons de notes, pas sur une somme (ainsi `444` et `233` ne partagent plus le même panier).
4. **Contrôle de sens métier** — courbe de Lorenz et coefficient de Gini, plus un `concentration_ratio` par segment.
5. **Visualisation de la distribution des segments** dans Tableau, avec filtres sur le temps et le produit.

**Outils :** Python (Pandas, Scikit-learn), SQL, Tableau.

## Résultat

**Six segments nommés** sont apparus (combinaisons de notes en quartiles) :

- **Champions** (R≥4, F≥4, M≥4) — 126 clients, 6,4 % de la base, portant **12,1 % du revenu** (ratio de concentration 1,91).
- **Loyal** — clients fidèles, juste sous les Champions sur les trois axes.
- **Potential Loyalists** — récents et de fréquence modérée : potentiel d’upsell.
- **At Risk** — auparavant actifs mais inactifs depuis longtemps : à réactiver.
- **Hibernating** — 643 clients, 32 % de la base, sous-indexés sur le revenu (ratio 0,61).
- **Need Attention** — les combinaisons restantes.

La concentration du revenu est mesurée, pas affirmée : **Gini = 0,324**, et le top 20 % des clients détient **38,2 %** du revenu. At Risk + Hibernating ≈ **50 %** de la base — le principal vivier de réactivation, décrit sous forme de personas concrets pour le ciblage.

## Ce que j’ai compris

Une segmentation n’est utile que si elle survit à un contrôle montrant que les segments veulent dire quelque chose. Mesurer la concentration — la part de revenu que le premier groupe détient réellement — transforme une liste de personas en affirmation défendable ; sans cette mesure, les segments restent des étiquettes sans preuve derrière elles.

La seconde leçon est que le RFM est une règle, pas un modèle. Les bornes sont fixées par l’analyste et bougeront sur un autre jeu de données ; c’est acceptable tant que la règle est déclarée comme convention et que le sens métier est vérifié séparément au lieu d’être déduit des étiquettes.

## Points de discussion

- **Pourquoi des segments construits sur des combinaisons de notes, pas sur des sommes.** Sommer écrase des profils distincts dans un même panier et efface la distinction que la segmentation existe pour produire.
- **Pourquoi la concentration se mesure avec une courbe et un coefficient.** Cela transforme « ces clients comptent » d’une assertion en un nombre avec une forme.
- **Pourquoi le RFM ici plutôt qu’un modèle de clustering.** Les axes sont interprétables pour le marketing, et l’objectif était une règle actionnable par l’équipe, pas un espace latent.
- **Ce que je ferais autrement.** Vérifier la stabilité des bornes sur une autre période avant de livrer les personas.

## Limites

La segmentation tourne sur un extrait synthétique et reproductible (graine = 42) : la taille d’effet n’est pas le sujet ici, la valeur tient à la méthodologie de scoring et au contrôle de concentration. Le RFM est une règle, pas un modèle : les seuils de score sont fixés par l’analyste et demanderaient une révision sur un autre jeu de données.

## Documentation

- [GitHub → rfm-analysis-of-bank-clients](https://github.com/NikitaBoyarkin/rfm-analysis-of-bank-clients)
