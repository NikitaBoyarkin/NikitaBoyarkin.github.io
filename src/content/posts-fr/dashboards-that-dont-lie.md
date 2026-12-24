---
title: "Des tableaux de bord qui ne mentent pas : principes de visualisation produit"
date: 2026-08-22
updated: 2026-08-25
category: guide
image: /images/og/dashboards-that-dont-lie.png
tags:
  - python
excerpt: "Un tableau de bord ne ment pas volontairement — il omet : l'âge d'observation, le contexte, l'endroit exact où l'agrégat a été calculé. Cinq principes pour garder les tableaux de bord produit honnêtes."
related:
  - /projects/streamlit/
  - /projects/supabase/
  - /posts/cohort-triangles-retention/
  - /projects/sales-calls/
keywords:
  - principes des tableaux de bord
  - visualisation produit
  - le tableau de bord n'agrège pas
  - analytique honnête
  - tableau de bord Streamlit
draft: false
---

## Version courte

Un tableau de bord n'est pas une image, c'est une affirmation. « Rétention 45 % » sur un graphique paraît aussi net que « rétention 45 %, mais uniquement pour les cohortes de plus de 3 mois ». La visualisation doit porter ses réserves, et non les cacher.

Cinq principes qui gardent les tableaux de bord honnêtes :

- **Le tableau de bord déplace, il n'agrège pas.** Le calcul vit une seule fois dans le SQL/le pipeline ; le tableau de bord lit des métriques prêtes et les dispose sur les axes.
- **La légende est plus précise que le graphique.** Unité, fenêtre, âge d'observation, définition d'« actif » — tout cela dans le titre, pas dans un commentaire.
- **On compare ce qui est comparable.** Cohortes du même âge, périodes de même durée, segments au même dénominateur.
- **Le vide est une donnée.** Absence de données ≠ zéro. Cohortes non closes, événements manquants, N<30 : afficher explicitement.
- **Un panneau = une question.** Une ménagerie de 30 graphiques ne répond à aucune question.

## Exemple

Erreur : le tableau de bord recalcule la métrique à la volée à partir des événements bruts.

```python
# ❌ Le tableau de bord réagrège — chacun obtient sa propre réponse
df = read_all_events()
retention = df.groupby(["cohort", "age"]).agg(...)
```

Correct : le calcul dans le pipeline, le tableau de bord dispose le résultat.

```python
# ✅ Le pipeline a calculé une fois, le tableau de bord lit
retention = pd.read_parquet("metrics/retention.parquet")
st.line_chart(
    retention.pivot(index="cohort", columns="age", values="pct")
)
```

## Comment l'écrire

1. **La métrique dans le pipeline, la réserve dans la légende.** Titre du graphique : « Rétention M1–M12, cohortes par mois d'inscription, % ». Tout ce qui compte pour l'interprétation figure dans le titre.
2. **L'âge d'observation sur chaque graphique de cohortes.** Ne pas combler les cellules non closes avec des zéros ; indiquer « cohortes de moins de 6 mois non affichées » ou les laisser vides.
3. **Les définitions à côté de la métrique.** « Actif = ≥1 session », « revenu = net, après retours » — en première ligne de la description du panneau.
4. **Seuil de significativité.** Afficher les petits N en gris ou avec la mention « <30 — aucune conclusion ».
5. **Un panneau = une question.** Entonnoir d'onboarding, rétention par cohortes, MRR par formule : trois panneaux, trois questions.

## Comment le comprendre

### Pourquoi « le tableau de bord n'agrège pas » est un principe et non un détail d'architecture

Si deux tableaux de bord calculent la « rétention » à partir des mêmes événements avec des requêtes différentes, ils donneront des chiffres différents, et la guerre de « quel graphique est le bon » commence. Quand la métrique est calculée en un seul endroit (vue SQL, parquet, pipeline), les tableaux de bord ne diffèrent que par les axes, jamais par les valeurs. Un désaccord sur une métrique vient presque toujours d'un code d'agrégation différent, et non d'une vision différente.

### Le vide est une donnée

Une matrice de cohortes avec le coin bas à droite vide indique « ces cohortes sont encore trop jeunes » — c'est une information. Un tableau de bord qui transforme silencieusement le vide en zéro affirme un mensonge : « la rétention est tombée à zéro ». Idem pour les événements absents, les N<30 ou le tracking désactivé.

### La beauté ne remplace pas l'honnêteté

Les palettes en dégradé et les transitions animées ne rendent pas un chiffre juste. La première règle de la revue d'un tableau de bord n'est pas « c'est beau ? », mais « quelles données ne sont pas montrées, et pourquoi ».

## Astuces

- Étiqueter chaque axe et chaque unité — obligatoire : « nb », « % », « € », « mois depuis l'inscription ».
- Trier les segments par taille, pas par ordre alphabétique — l'œil repère l'essentiel plus vite.
- Test du « déplacement » : supprimez le tableau de bord — les chiffres du pipeline SQL doivent rester intacts.
- Pour les seuils (KPI), afficher à la fois la ligne cible et la plage de confiance.
- Contexte mobile : tableaux avec défilement, KPI clés en haut et non enfouis.

## En pratique

Dans le [Product Analytics Dashboard (Streamlit)](/projects/streamlit/), le tableau de bord lit des métriques précalculées sur un jeu de données SaaS synthétique (8 000 utilisateurs) : entonnoir AARRR, rétention par cohortes, MRR/ARPU/logo churn, segments. Le panneau « déplace » des agrégats déjà calculés au lieu de les recalculer à partir des événements bruts — une réponse unique, quel que soit celui qui ouvre le tableau de bord.

Dans le [Sales Calls Analytics Dashboard](/projects/sales-calls/), même schéma : entonnoir en 4 étapes avec analyse de la fuite par type, pertes de contacts pondérées, engagement par heure et par jour. Et dans [Supabase](/projects/supabase/) — un tableau de bord qui « reshapes, does not aggregate » au-dessus de RLS.

## Questions-réponses d'entretien

<details>
<summary>❓ Pourquoi un tableau de bord ne doit-il pas agréger les données lui-même ?</summary>

Parce que deux panneaux qui calculent la même métrique avec un code différent donneront des chiffres différents et déclencheront une querelle sur la « bonne » valeur. Quand la métrique est calculée une seule fois dans le pipeline SQL, les tableaux de bord ne diffèrent que par les axes et les filtres, jamais par les valeurs. Un désaccord sur une métrique signifie presque toujours « code d'agrégation différent », et non « vision différente ».

— Nikita Boyarkin
</details>

<details>
<summary>❓ Comment afficher les cohortes non closes et les petits échantillons ?</summary>

Cohortes non closes : un triangle vide dans la matrice, avec une mention explicite de l'âge d'observation, et non un zéro. Petits échantillons (N<30) : en gris, sans conclusion, avec un seuil de significativité. Règle : le vide est une donnée, et le tableau de bord doit le dire avec des mots au lieu de le convertir silencieusement en zéro.

— Nikita Boyarkin
</details>

## Liens

- [Product Analytics Dashboard (Streamlit)](/projects/streamlit/) — AARRR, cohortes, MRR sur un SaaS synthétique
- [Sales Calls Analytics Dashboard](/projects/sales-calls/) — entonnoir d'appels avec analyse des fuites
- [Pourquoi l'agrégat ment : les triangles de cohortes](/posts/cohort-triangles-retention/) — l'âge d'observation au niveau des données
