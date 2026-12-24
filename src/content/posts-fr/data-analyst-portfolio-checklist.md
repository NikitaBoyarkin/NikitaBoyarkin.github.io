---
title: "Check-list du portfolio d'analyste de données"
date: 2025-05-22
updated: 2026-08-11
category: note
image: /images/og/data-analyst-portfolio-checklist.png
tags:
  - portfolio
  - career
  - data-analyst
  - article
excerpt: "Ce que je vérifie avant d'envoyer mon portfolio à un hiring manager — d'après la revue du mien et de ceux d'autres. Sept points en trois groupes."
related:
  - /posts/rfm-segmentation-practical/
  - /posts/cohort-retention-guide/
  - /posts/bayesian-ab-testing/
keywords:
  - check-list portfolio analyste
  - portfolio data analyst
  - comment présenter un portfolio d'analyste
draft: false
---

Un bon portfolio, ce n'est pas une dizaine de projets, mais quelques histoires claires qui montrent comment vous pensez avec les données.

Ci-dessous : ce que je vérifie avant de l'envoyer à un hiring manager.

Sept points, regroupés en trois parties.

## Version courte

Un portfolio d'analyste gagne par la clarté des récits sur la manière dont l'analyste pense les données, non par le nombre de projets.

Ce post rassemble une check-list de sept points en trois groupes :

- force du contenu,
- honnêteté et qualité,
- présentation et maintenance.

Le lecteur obtient des critères concrets pour vérifier son portfolio avant de l'envoyer à un hiring manager.

## Partie 1. Force du contenu

### Un seul projet solide vaut mieux que cinq faibles

Choisissez 2 à 4 projets pour lesquels vous pouvez expliquer :

- Quelle question ils répondaient.
- Quelles données vous avez utilisées.
- Quelle méthode vous avez choisie, et pourquoi.
- Quelle recommandation a suivi de l'analyse.

### Des métriques concrètes

> Évitez les formules du type « nous avons amélioré la rétention ».

Utilisez des chiffres : « nous avons trouvé un écart de 14 pp de rétention à la deuxième semaine entre la cohorte payante et la cohorte organique ».

Un chiffre précis est vérifiable et mémorisable.

### Du contexte, pas seulement la conclusion

Pour chaque projet, cinq points :

- Contexte métier.
- Hypothèse.
- Méthode.
- Insight.
- Impact ou recommandation.

Sans contexte, un beau graphique n'est qu'une image.

Avec du contexte, c'est un argument.

## Partie 2. Honnêteté et qualité

### Montrez le désordre, pas seulement le résultat

Une vraie analyse comporte des valeurs manquantes, des distributions étranges et des impasses.

Mentionnez-les brièvement.

Le hiring manager veut voir du jugement, non un graphique final poli.

Parler honnêtement des impasses signale plus de maturité qu'un succès.

### Le code doit être lisible

Même si le projet est surtout en SQL ou en Python, ajoutez un README et des noms de variables clairs.

Personne n'attend du niveau production, mais un notebook illisible choque.

> Bonus : un paragraphe « comment lancer » — et le relecteur ne fermera pas l'onglet.

## Partie 3. Présentation et maintenance

### Gardez le site rapide

Le site du portfolio doit se charger rapidement.

- Images lourdes,
- tableaux de bord lents,
- liens cassés : tout cela donne une mauvaise première impression avant même que quiconque ait lu le projet.

À vérifier : LCP < 2,5 s, images ≤ 200 Ko, aucune mise en page qui s'allonge verticalement.

### Mettez à jour régulièrement

Un portfolio qui paraît abandonné signale que vous ne travaillez pas vos compétences.

Ajoutez une page « Now » ou un blog — ils montrent le travail en cours.

La date de dernière mise à jour en pied de page lève la question « est-ce encore actif ? ».

## En pratique

J'ai appliqué cette check-list à mon propre portfolio — ce site.

Ce que j'ai trouvé :

- **Force du contenu** :

> quatre projets (funnel, A/B, retention, segmentation) — chacun avec contexte, méthode, insight. Correspond au point 1.

- **Métriques concrètes** :

> dans le test A/B figurent +4,82 pp, p < 0,0001, MDE +5 pp.

Pas « c'est devenu meilleur ».

- **Honnêteté** :

> dans les notes de projet, je précise où les données sont synthétiques (fit-trek) et où elles sont réelles (volta-banking).

Sans cela, le relecteur ne distingue pas une simulation d'un travail sur un véritable DWH.

- **Code** :

> README pour chaque projet, environnement `uv` documenté.

Mais certains notebooks restent illisibles — en cours.

- **Site** :

> Astro statique, chargement rapide.
> Aucun lien cassé — `make check` les détecte.

- **Mise à jour** :

> le blog « Writing » avec ses dates montre que le site est vivant.

La check-list n'est pas un veto, mais un miroir.

Passez-y votre portfolio avant de l'envoyer : ce qui relève de « en cours » va au backlog, non en justification.

## Check-list rapide

| #   | Point                       | Critère                                                        |
| --- | --------------------------- | -------------------------------------------------------------- |
| 1   | **Un projet solide**        | 2 à 4 projets avec contexte, méthode, insight, recommandation  |
| 2   | **Des métriques concrètes** | Chiffres, pp, p-value, MDE — non « c'est devenu meilleur »     |
| 3   | **Du contexte**             | Contexte métier → Hypothèse → Méthode → Insight → Impact       |
| 4   | **Honnêteté**               | Valeurs manquantes, impasses, données synthétiques mentionnées |
| 5   | **Code lisible**            | README, noms clairs, « comment lancer »                        |
| 6   | **Site rapide**             | LCP < 2,5 s, images ≤ 200 Ko, aucun lien cassé                 |
| 7   | **Mise à jour régulière**   | Date en pied de page, blog ou page « Now »                     |

> Mot de la fin : le portfolio est un argument montrant que vous serez utile à l'équipe.

Chaque projet doit répondre à la question implicite : « que fera cette personne pour nous ? »

## Articles associés

- [Segmentation RFM en pratique](/posts/rfm-segmentation-practical/)
- [Analyse de cohorte de la rétention](/posts/cohort-retention-guide/)
- [Test A/B bayésien](/posts/bayesian-ab-testing/)
