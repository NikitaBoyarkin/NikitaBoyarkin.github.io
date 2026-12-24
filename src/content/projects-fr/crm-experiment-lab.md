---
title: CRM Experiment Lab — randomisation au segment, GCG et effet net
description: "Expérience CRM : la randomisation au segment tient le SRM à p = 0,266, l’uplift du GCG atteint +0,9968 achat par utilisateur, l’effet net +50,5 pour 1 000 envois."
star:
  situation: "Les habitudes d’A/B produit transposées au CRM cassent la randomisation : les utilisateurs sont répartis à la première exposition au lieu du moment où le segment de campagne est construit"
  task: "Construire un laboratoire où chaque étape d’une expérience CRM se vérifie contre des données à réponse connue et peut être amenée à échouer visiblement"
  action: "Simulateur sur 20 000 utilisateurs et 12 campagnes : randomisation au segment, groupe de contrôle global, répartiteur d’envois et effet net des désabonnements"
  result: "La randomisation au segment tient le SRM à p = 0,266, l’uplift du GCG vaut +0,9968 [0,9433 ; 1,0502] et l’effet net +50,5 pour 1 000 traités — positif, mais le garde-fou des désabonnements est franchi"
track: experiments
hero: images/crm-experiment-lab.svg
ogImage: /images/og/crm-experiment-lab.png
bet: "Le pari : randomiser là où le segment est construit, pas là où l’utilisateur voit un envoi pour la première fois."
impact:
  - "Part de test au stade du segment 0,4958 à p = 0,266 pour le SRM ; la répartition à la première exposition donne 0,5629 et p = 0"
  - "Uplift du GCG +0,9968 achat par utilisateur au jour 27 [+0,9433 ; 1,0502]"
  - "Effet net +50,5 pour 1 000 traités : +212,8 d’uplift contre −162,3 de désabonnements"
  - "Rotation partielle du contrôle : coefficient de variation 0,0090 contre 0,3280 sous un remaniement complet"
tools:
  - Python
  - pandas / NumPy
  - SciPy
  - statsmodels
  - matplotlib
  - pytest
  - uv
github: https://github.com/NikitaBoyarkin/crm-experiment-lab
demo: https://github.com/NikitaBoyarkin/crm-experiment-lab/blob/main/reports/readout/crm-experiment-lab-readout.html
date: 2026-10-12
updated: 2026-11-06
related:
  - /projects/causal/
  - /projects/ab/
---

## Situation

Une équipe CRM transpose les habitudes d’A/B produit dans ses campagnes et casse à la randomisation : les utilisateurs sont répartis le jour du lancement, quand ils « se présentent », et non au moment où le segment est construit. Une partie des arrivées tardives n’atteint jamais le bras de contrôle, les parts de bras divergent, et le contrôle d’écart de ratio se déclenche sur une affectation propre. Les mêmes erreurs se répètent plus loin : le groupe de contrôle global est rafraîchi par un remaniement complet et la base de comparaison saute, et l’effet est lu sans le prix des désabonnements.

## Tâche

Disposer d’un terrain où les étapes d’une expérience CRM se vérifient contre des données dont la vraie réponse est connue d’avance, et où transposer la logique produit donne un résultat visiblement faux plutôt qu’un nombre différent.

## Actions

Un tirage = 20 000 utilisateurs, 28 jours, 12 campagnes, graine 42. Cinq tables (`users`, `campaigns`, `assignments`, `exposures`, `outcomes`) sont figées par contrat avant l’implémentation, pour que les modules ne dérivent pas en silence sur le schéma : `assignments` porte `group` et `stage`, ce qui rend le stade de randomisation visible dans la donnée, et `campaigns` porte `true_lift_pp` et `true_unsub_pp`.

| Stade | Part de test | p-value SRM |
|---|---|---|
| segment (correct CRM) | 0,4958 | 0,266 |
| première exposition (style produit) | 0,5629 | 0 |

- **Contrôle global.** L’uplift se lit « marketing moins contrôle global », donc la stabilité du contrôle fait partie de l’estimation : un remaniement complet porte le coefficient de variation de la tendance à 0,3280, une rotation partielle le garde à 0,0090.
- **Répartiteur d’envois.** Plafond de trois envois par utilisateur et par jour, 12 campagnes réparties sur les utilisateurs et les jours ; sans lui, la fréquence croît avec le nombre de campagnes et les désabonnements cessent d’être un coût maîtrisable.
- **Effet net.** Les deux côtés sont normalisés pour 1 000 traités : +212,8 achats contre −162,3 désabonnements, soit +50,5 à un ratio de 1,311.
- **Fenêtre d’exposition et garde-fous.** `Is Exposed = True` ancre les deux bras au premier jour d’exposition : sur un effet persistant c’est un ancrage d’horizon, pas une réduction d’erreur-type ; sur un effet transitoire le rapport effet/erreur passe de 7,62 à 12,42.
- **Contrôles.** Neuf modules pytest calibrent les statistiques, le répartiteur, le GCG, la fenêtre d’exposition et la positivité.

## Résultat

La lecture pratique n’est pas « la campagne marche » mais « elle marche sous un budget de churn explicite ». Le garde-fou strict — aucun désabonnement en plus — est hors d’atteinte à tout volume, car le bras traité reçoit des envois et le contrôle non. Sous un budget de 12 %, l’envoi part au plafond 2 et le maximum net tombe aussi au plafond 2 (+56,8 pour 1 000) : moins d’envois, moins de désabonnements, et l’uplift perdu pèse moins que le churn évité. Le verdict de la lecture est Investigate, pas Ship : la métrique principale gagne et le garde-fou échoue.

## Limites

`data/experiment_sample.csv` est un exemple de 300 lignes au schéma des résultats, sans colonne `group` : les chiffres d’affiche ne sont pas reproductibles depuis ce fichier, ils viennent du simulateur (`scripts/run_full_pipeline.py`). Les données sont synthétiques et issues d’un générateur connu : aucune interférence entre utilisateurs, aucun bot, aucune conversion retardée, et l’uplift planté est constant dans le temps. Les comparaisons GCG et fenêtre d’exposition sont des estimateurs exercés sur une graine, pas une étude de puissance. Il n’y a ni service d’affectation, ni magasin de métriques, ni supervision : un terrain d’une expérience, pas une plateforme.

## Documentation

Version française courte : l’étude complète (mesures, code, limites) est dans la [version anglaise](https://nikitaboyarkin.github.io/en/projects/crm-experiment-lab/).

- [GitHub → crm-experiment-lab](https://github.com/NikitaBoyarkin/crm-experiment-lab)
- [Rapport complet du pipeline](https://github.com/NikitaBoyarkin/crm-experiment-lab/blob/main/outputs/report.md)
- [Contrat du modèle de données](https://github.com/NikitaBoyarkin/crm-experiment-lab/blob/main/CONTRACT.md)
