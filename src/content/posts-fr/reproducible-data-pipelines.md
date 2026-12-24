---
title: "Pipelines de données reproductibles : de la graine à la CI"
date: 2026-08-18
updated: 2026-08-25
category: guide
image: /images/og/reproducible-data-pipelines.png
tags:
  - python
  - sql
excerpt: "L'analytique ne commence pas par un graphique, mais par un pipeline qu'on peut relancer. Catalogue typé d'événements, générateurs avec graine, tests de régression en CI — comment organiser les données pour que les conclusions soient reproductibles."
related:
  - /projects/posthog/
  - /projects/supabase/
  - /projects/sql/
  - /projects/airflow/
keywords:
  - pipeline de données reproductible
  - catalogue typé d'événements
  - générateur de données avec graine
  - tests de régression sur les données
  - CI pour l'analytique
draft: false
---

## Version courte

Une conclusion d'analyste ne vaut que ce que vaut sa revérification. Si un chiffre ne peut pas être obtenu à nouveau — en relançant un seul script avec la même entrée — ce n'est pas un chiffre, c'est une impression. Le premier livrable de l'analyste n'est donc pas un graphique, mais un pipeline relançable.

Trois piliers de la reproductibilité :

- **Générateur avec graine** — les données synthétiques sont déterministes (graine fixe) et donnent le même résultat d'un passage à l'autre.
- **Catalogue typé d'événements** — une source de vérité unique sur les événements qui existent dans le produit et sur leurs propriétés.
- **Tests de régression en CI** — le code et les données ne peuvent pas « pourrir » en silence : une modification du générateur qui casse une métrique bloque la build.

## Exemple

Un catalogue typé d'événements — un schéma qui décrit l'événement, ses propriétés et ses champs obligatoires :

```python
# event_catalog.py — source de vérité sur l'événement
class Event(TypedDict):
    name: str
    user_id: str
    ts: int  # unix ms
    properties: dict

EVENTS = {
    "app_open": {"required": ["user_id"]},
    "signup": {"required": ["user_id", "channel"]},
    "trial_start": {"required": ["user_id", "plan"]},
    "subscribe": {"required": ["user_id", "plan", "amount_usd"]},
}
```

Un générateur avec graine — les mêmes données à chaque lancement :

```python
import numpy as np
import pandas as pd

rng = np.random.default_rng(42)  # déterminisme
n = 10_000
df = pd.DataFrame({
    "user_id": np.arange(n),
    "signup_month": rng.integers(0, 18, n),
    "sessions_per_week": rng.poisson(3, n),
})
```

## Comment l'écrire

1. **Le catalogue d'événements en premier.** Sans schéma, le générateur multiplie les improvisations. Décrivez les événements et les propriétés obligatoires — le générateur, le code d'import et les tests lisent une seule et même vérité.
2. **La graine, et rien d'autre.** Aucune exécution « aléatoire » : `np.random.default_rng(seed)` et des paramètres fixes. Changer la graine est une modification délibérée des données, pas du bruit.
3. **Séparer génération et calcul.** Le générateur écrit le jeu brut, le pipeline analytique le lit. Un générateur → plusieurs rapports avec des entrées identiques.
4. **Tests de régression sur les métriques.** Pour chaque calcul, un invariant : « somme des segments = total », « nombre d'utilisateurs uniques ≥ 0 », « l'entonnoir n'est pas croissant ». Le test échoue : une modification des données ou du code a cassé quelque chose.
5. **La CI comme gardien.** `pytest` + linter à chaque push. Le pipeline ne peut pas « se détériorer doucement ».

## Comment le comprendre

### Pourquoi le synthétique est légitime

Les données pédagogiques et de portfolio sont presque toujours synthétiques — et c'est acceptable si tout est honnêtement signalé. Le synthétique ne remplace pas les données réelles, mais il éprouve parfaitement la méthodologie : vérité-terrain connue, bruit contrôlé, expériences reproductibles. « La synthétique met la méthodologie à l'épreuve du réel » : la simulation ne rend pas une méthode correcte, elle rend sa vérification possible.

### Catalogue d'événements = contrat entre équipes

Quand un champ apparaît dans un événement sans figurer au catalogue, c'est soit une nouvelle propriété (on met le catalogue à jour), soit un bug d'import (on le attrape par un test). Le catalogue n'est pas une documentation « pour plus tard », c'est le type sur lequel on écrit le code.

### Tester les données ≠ tester le code

Le code peut être syntaxiquement valide et produire de mauvaises métriques. Les tests vérifient donc non pas les fonctions, mais les invariants des données : unicité des clés, plages de valeurs, cohérence des agrégats. C'est une protection contre les régressions que le compilateur ne voit pas.

## Astuces

- Une seule graine pour tout le jeu de données, pas une par ligne — sinon les corrélations entre tables se défont.
- Ne modifiez pas les propriétés d'événements en silence : rompre le catalogue = nouvelle version mineure.
- Scrubbez les champs PII dès la génération, et non dans le rapport — moins de risque de fuite.
- Calculez les métriques une seule fois dans le SQL/le pipeline ; le tableau de bord doit « déplacer », non réagréger.
- Un test de régression pour chaque métrique montrée à l'extérieur : si elle n'est pas testée, elle peut casser en silence.

## En pratique

Dans le projet [TaskFlow — PostHog Product Analytics Pipeline](/projects/posthog/), le catalogue d'événements est la source de vérité : un dictionnaire typé d'événements que lisent le générateur de trafic, capture/identify/group avec scrubbing PII, et l'analyse. CI (`pytest` + `ruff`) + Docker + `render.yaml` pour le déploiement. L'analytique lit les mêmes événements que ceux envoyés par le simulateur — aucun écart entre « données » et « rapport ».

Dans [Product Analytics + A/B on Supabase](/projects/supabase/), le principe est mené jusqu'au bout : les vues SQL calculent l'entonnoir, les cohortes, le MRR, le DAU — le tableau de bord Streamlit « déplace » ce qui est déjà calculé au lieu d'agréger à la volée. Row Level Security isole les données par organisation au niveau de la base.

## Questions-réponses d'entretien

<details>
<summary>❓ Comment assurez-vous la reproductibilité des calculs analytiques ?</summary>

Par trois choses : un générateur avec graine qui produit les mêmes données à chaque exécution ; un catalogue typé d'événements comme source de vérité unique ; des tests de régression sur les invariants des métriques, exécutés en CI. Si une métrique ne peut pas être recalculée en relançant un script avec la même entrée, ce n'est pas une métrique, c'est une impression.

— Nikita Boyarkin
</details>

<details>
<summary>❓ Pourquoi tester les données et pas seulement le code ?</summary>

Le code peut être syntaxiquement correct et produire de mauvaises métriques : le générateur a changé, un champ est devenu nullable, l'entonnoir n'est plus monotone. Les tests sur les invariants des données — unicité des clés, plages de valeurs, cohérence des agrégats — attrapent des régressions que le compilateur ne voit pas.

— Nikita Boyarkin
</details>

## Liens

- [TaskFlow — PostHog Product Analytics Pipeline](/projects/posthog/) — catalogue d'événements + simulateur + CI
- [Product Analytics + A/B on Supabase](/projects/supabase/) — « le tableau de bord déplace, n'agrège pas » + RLS
- [SQL Analytics Case Study](/projects/sql/) — tests de régression sur les invariants SQL
