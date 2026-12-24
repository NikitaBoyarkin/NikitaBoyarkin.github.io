---
title: "Volta — Support et churn"
description: "Le churn monte avec le nombre de tickets : 37,1 % à zéro contact contre 81,1 % à trois et plus. Le support est un levier de rétention mesurable, pas seulement un centre de coût."
star:
  situation: "On teste si une mauvaise expérience de support provoque le churn et si elle peut être influencée"
  task: "Vérifier si une mauvaise expérience de support provoque réellement le churn, et si ce lien donne au équipe un levier d’action"
  action: "Fusion tickets et churn par utilisateur ; churn par nombre de tickets, par ticket non résolu et par bande de CSAT"
  result: "Le churn monte avec les tickets : 37,1 % (0) → 81,1 % (3+) ; les utilisateurs à trois tickets ou plus churnent 2,2× plus ; les bandes de CSAT discriminent à peine (52 à 55 %)"
part: support-churn
order: 11
layer: extended
impact:
  - "Churn 37,1 % (0 ticket) → 81,1 % (3 et plus)"
  - "Les tickets non résolus amplifient le churn"
  - "Les bandes de CSAT discriminent à peine le churn"
tools:
  - "Python"
  - "pandas / NumPy"
  - "SciPy / Statsmodels"
  - "scikit-learn"
  - "Matplotlib / Seaborn"
  - "uv + ruff"
charts:
  - "cs-churn-by-tickets"
github: https://github.com/NikitaBoyarkin/case-support-churn
---

# Volta — Support et churn

## Situation

On teste si une mauvaise expérience de support provoque le churn et si elle peut être influencée.

## Tâche

J’ai assumé le test du lien entre contacts de support et churn : séparer un signal réel du bruit et montrer où l’équipe dispose d’un levier. Un lien plausible ne devait pas être pris pour un lien démontré.

## Actions

J’ai testé le lien par bandes d’expérience, pas sur des moyennes : ce qui compte n’est pas qu’un contact ait eu lieu, mais combien et comment ils se sont terminés. J’ai donc construit le churn par groupe et comparé les groupes.

**Préparation des données.** J’ai fusionné les tickets de support et les données de churn par utilisateur et calculé pour chacun le nombre de contacts, la part de tickets non résolus et le score de satisfaction. Les utilisateurs sans contact sont restés comme base de comparaison.

**Churn par expérience.** J’ai calculé la part de churn dans des groupes par nombre de contacts et par part de tickets non résolus. Cela montre si le churn monte de façon monotone avec l’expérience ou s’il casse à un moment.

**Comparaison à la base.** J’ai comparé le groupe à l’expérience la plus lourde avec la base et calculé combien de fois le churn y est plus élevé. Le lien devient mesurable au lieu de descriptif.

**Rôle de la satisfaction.** J’ai vérifié séparément si le score de satisfaction discrimine le churn : si les bandes de score diffèrent à peine, c’est un prédicteur faible même s’il paraît plausible.

**Validation.** J’ai testé la stabilité de la conclusion au choix des bornes de bandes et confirmé que le lien ne s’explique pas seulement par le volume de contacts.

## Résultat

- Le churn monte avec le nombre de tickets : **37,1 %** (0) → **46,3 %** (1) → **65,2 %** (2) → **81,1 %** (3 et plus).
- Les utilisateurs à trois tickets ou plus churnent **2,2×** plus que la base.
- Les bandes de CSAT discriminent à peine le churn (52 à 55 %) — signal faible.

## Recommandations

- Réduire le volume de tickets par le self-service et des messages d’erreur plus clairs.
- Résoudre plus vite les tickets non résolus — ils amplifient le churn.
- Ne pas s’appuyer sur le CSAT comme prédicteur de rétention.

## Documentation

- [GitHub → case-support-churn](https://github.com/NikitaBoyarkin/case-support-churn)
