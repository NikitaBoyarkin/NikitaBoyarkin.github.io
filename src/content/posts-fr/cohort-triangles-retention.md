---
title: "Pourquoi la moyenne ment : les triangles de cohortes en rétention"
date: 2026-08-10
updated: 2026-08-23
category: guide
image: /images/og/cohort-triangles-retention.png
tags:
  - retention
  - cohort-analysis
  - python
  - pandas
excerpt: "La rétention moyenne sur toutes les cohortes mélange des clients d'âges différents et ment vers le haut. Comment construire une matrice de cohortes triangulaire, lire l'âge d'observation et comparer les cohortes honnêtement."
related:
  - /projects/cohort/
  - /posts/cohort-retention-guide/
  - /posts/ab-calibration-simulation/
  - /projects/volta/
  - /posts/volta-neobank-case-study/
keywords:
  - matrice de rétention par cohortes
  - triangle de rétention pandas
  - âge d'observation cohortes
  - pourquoi la rétention moyenne ment
  - ltv cohortes rétention
draft: false
---

## Version courte

« Notre rétention est de 45 % » — c'est en général une moyenne sur toutes les cohortes. Et elle ment presque toujours vers le haut. Pourquoi : à la date d'arrêt, les cohortes jeunes ont peu d'« âge », et leurs valeurs précoces élevées (R1 d'une cohorte d'un mois ≈ 100 %) tirent la moyenne vers le haut. Les cohortes anciennes, celles qui ont réellement survécu jusqu'au mois 12, sont à peine représentées dans cette moyenne.

L'image honnête est une **matrice de cohortes triangulaire** : lignes = cohortes (mois d'acquisition), colonnes = âge (mois depuis le début), cellules = part de survivants. Le triangle en bas à droite est vide — ce n'est pas « pas de données », ce sont des cohortes qui n'ont pas encore atteint cet âge.

## Exemple

Construction de la matrice en pandas : pour chaque couple « cohorte × âge », on compte les utilisateurs uniques.

```python
import pandas as pd

# One row per user-month: user_id, cohort (signup month), age (month since signup), active (0/1)
# df = ...

retention = (
    df.groupby(["cohort", "age"])["user_id"]
    .nunique()
    .unstack("age")
)
```

Le nombre d'utilisateurs à `age = 0` est la taille de la cohorte. On divise chaque colonne par la taille de la cohorte pour obtenir la part de survivants.

```python
size = retention[0]
retention_pct = retention.div(size, axis=0)
```

## Comment l'écrire

1. Définir la cohorte — par un événement d'acquisition (inscription, premier achat), pas par le calendrier.
2. Définir l'âge — un nombre entier de périodes depuis la cohorte (jours, semaines, mois).
3. Définir « a survécu » — ce qui compte comme activité : n'importe quel événement, un événement payant, une session.
4. Passer en tableau croisé cohorte × âge, puis normaliser par la taille de la cohorte.
5. Laisser vides la diagonale et le triangle en bas à droite — c'est là que passe la coupe de l'`âge d'observation`.

## Comment le comprendre

### Pourquoi la moyenne sur toutes les cohortes ment

Prenez la coupe « maintenant ». Elle contient des cohortes âgées de 0 à 36 mois. Moyenner sur les lignes mélange « 1 mois après le lancement » (autour de 40–50 % de rétention) avec « 36 mois » (autour de 10–15 %). La moyenne atterrit vers 25 % et ne dit rien du produit ni d'aucune cohorte prise seule. La seule question honnête — « quelle part de la cohorte X a survécu jusqu'à l'âge Y » — c'est le triangle qui y répond.

### L'âge d'observation — le piège principal

Une cohorte de 12 mois n'a pas de données pour le mois 24 — et n'en aura jamais avant de l'avoir vécu. Si vous remplissez ces cellules de zéros et que vous moyennez, la rétention « baisse » simplement parce que la coupe est précoce. Le triangle vide n'est pas un défaut, c'est une propriété de la lecture : il montre littéralement que ces cohortes ne sont pas encore assez anciennes pour conclure.

### Comparer les cohortes au même âge uniquement

« La nouvelle cohorte est meilleure que l'ancienne » — seulement en comparant R1 à R1, R3 à R3. Comparer « moyenne des nouvelles » et « moyenne des anciennes » capte l'effet d'âge, pas la qualité. Les conclusions produit se construisent le long des horizontales et « à âge égal ».

### ARPU/LTV : le même piège

La LTV de cohorte est la somme du revenu sur les âges. Pour une cohorte jeune, seule la queue jusqu'à la coupe courante est disponible — la LTV est sous-estimée, et ce n'est pas une erreur, c'est une sous-observation. Les rapports doivent dire « LTV sur 6 mois observés », pas « LTV ».

## Astuces

- Fixez la taille de cohorte à `age = 0` et ne la changez plus jamais : le dénominateur doit être identique pour chaque colonne.
- Ne remplissez pas le triangle vide de zéros — vous obtiendrez une fausse « chute » due au déplacement de la coupe.
- Définissez « a survécu » par une seule règle pour toutes les cohortes, sinon la comparaison casse.
- Pour les produits hebdomadaires ou mensuels, choisissez l'âge qui épouse le cycle : un abonnement survit 12 mois, le commerce de détail — une saison.
- Veillez à ce que les nouvelles cohortes ne « monopolisent » pas la première ligne de la matrice du fait de leur faible âge.

## En pratique

Dans le [tableau de bord d'analyse de cohortes](/projects/cohort/), la matrice triangulaire et sa décroissance triangulaire sont construites sur des données synthétiques : cohortes par mois d'inscription, âges en mois, rétention et ARPU/LTV avec la réserve explicite sur l'âge d'observation.

Le dossier d'analyse est assemblé en un pipeline pandas + matplotlib/seaborn, et la sortie s'exporte en CSV ainsi qu'en extrait `.hyper` pour Tableau. La même matrice alimente la note [Volta](/projects/volta/) : la rétention y est lue le long des diagonales du triangle, pas depuis la « moyenne ».

## Questions-réponses d'entretien

<details>
<summary>Pourquoi la rétention ne peut-elle pas se calculer comme une moyenne sur toutes les cohortes ?</summary>

Parce qu'à la date d'arrêt les cohortes ont des âges différents, et que moyenner mélange des cohortes « jeunes » (premier mois, valeurs hautes) avec des cohortes « anciennes » (survivantes au mois 12, valeurs basses). La moyenne est gonflée et ne répond à aucune question pratique. La bonne question — « quelle part de la cohorte X a survécu jusqu'à l'âge Y » — trouve sa réponse dans la matrice triangulaire, où chaque cellule est une cohorte à son propre âge.

— Nikita Boyarkin
</details>

<details>
<summary>Que faire du coin vide en bas à droite de la matrice ?</summary>

Rien — le laisser vide et l'étiqueter comme âge d'observation. Ces cohortes n'ont pas encore traversé l'âge correspondant. Remplir de zéros puis moyenner produit une fausse « chute » de rétention sans rapport avec le produit. Si une moyenne par colonne est nécessaire, calculez-la uniquement sur les cohortes qui ont déjà atteint cet âge, et dites-le explicitement.

— Nikita Boyarkin
</details>

## Liens

- [Tableau de bord d'analyse de cohortes](/projects/cohort/) — matrice triangulaire + ARPU/LTV avec la réserve sur l'âge d'observation
- [Guide de la rétention par cohortes](/posts/cohort-retention-guide/) — les bases de la matrice et ses limites
- [Étude de cas Volta](/posts/volta-neobank-case-study/) — la rétention lue sur les diagonales du triangle
