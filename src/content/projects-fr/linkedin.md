---
title: Analytique de contenu LinkedIn
description: "Analytique sur mes propres posts LinkedIn : un analyseur, quatre restitutions. Les formats sont comparés avec intervalles de confiance — et le bruit est nommé bruit, pas classement."
star:
  situation: "Un classement de formats dont l’intervalle de confiance couvre tout le terrain n’est pas une réponse : le présenter comme telle est pire que ne rien montrer"
  task: "Répondre non pas « combien d’impressions » mais « quel format écrire ensuite — et la différence est-elle seulement établie »"
  action: "Un cœur d’analyse unique du classeur, quatre restitutions (rapport Markdown, tableau de bord HTML, graphique SVG, note de coffre) et des intervalles bootstrap par post au lieu d’un classement ponctuel"
  result: "50 101 impressions, 9 440 personnes atteintes, 1,71 % de taux d’engagement du 12.10.2025 au 11.10.2026 ; trois comparaisons sur quatre tombent dans le bruit, et c’est consigné comme résultat"
track: analytics
hero: images/linkedin.svg
ogImage: /images/og/linkedin.png
impact:
  - "50 101 impressions, 9 440 membres atteints, 1,71 % de taux d’engagement sur la fenêtre 12.10.2025 — 11.10.2026"
  - "Swipe (22,9) et Interview prep (20,3) se situent au-dessus d’A/B & stats (12,9) : leurs intervalles ne se recouvrent pas"
  - "Original contre repost (p = 0,60) et rythme hebdomadaire (p = 0,060) : aucune différence établie — un résultat vide déclaré résultat"
  - "Un bug de jointure par date a fusionné deux posts le 13.09.2026 (48 appariés au lieu de 49) — le cœur est désormais unique et un test tient l’invariant"
  - "Un cœur, quatre restitutions : rapport Markdown, tableau de bord HTML, graphique SVG et note de coffre ne peuvent plus diverger sur les chiffres"
tools:
  - Python
  - openpyxl
  - uv
  - bootstrap
  - pytest
github: https://github.com/NikitaBoyarkin/linkedin-nikita-boyarkin
date: 2026-10-11
updated: 2026-11-06
private: true
bet: "Les formats peuvent être classés plutôt que décrits : si la différence est réelle, les intervalles par post la montreront."
failureBar: "Le critère a été fixé d’avance : des intervalles à 95 % qui se recouvrent signifient que la différence n’est pas établie, et cette coupure est rapportée comme bruit et non comme une place dans un classement."
retro: "Après l’analyse, un bug de fusion par date est apparu : deux posts du 2026-09-13 sont devenus un seul (48 appariés au lieu de 49) sans que rien ne passe au rouge. Le cœur d’analyse est désormais unique et un test tient l’invariant."
demo: demos/linkedin/index.html
diagram: "diagrams/linkedin-analytics.html"
diagramLabel: "Schéma de flux de données"
related:
  - /projects/posthog/
  - /projects/streamlit/
  - /glossary/bootstrap/
---

## Situation

Un classeur exporté à la main depuis LinkedIn est la seule source de vérité sur la performance de mes contenus. La question n’est pas « combien d’impressions » mais « quel format écrire ensuite — et la différence est-elle seulement établie ». Un classement dont l’intervalle de confiance couvre tout le terrain n’est pas une réponse : le présenter comme telle est pire que ne rien montrer.

## Tâche

Produire un rapport qui classe les formats seulement là où la différence est établie, et qui appelle le bruit du bruit — avec les mêmes chiffres dans toutes les sorties.

## Actions

Le même classeur était analysé deux fois, dans le coffre et dans le projet, et les analyseurs divergeaient : jointure par URL d’un côté, par date de l’autre. Le 13.09.2026 deux posts tombaient le même jour et la jointure les a fusionnés en silence — 48 posts appariés au lieu de 49, une part du top à 93,7 % au lieu de 97 %. Rien n’était passé au rouge. Le cœur est désormais unique (`linkedin_analytics_core`) et un test tient l’invariant : rapport Markdown, tableau de bord HTML, graphique SVG et note de coffre émettent les mêmes chiffres.

- **Rééchantillonner les posts, pas les impressions.** Les impressions sont déterministes une fois le post choisi ; seul le choix des posts varie.
- **Des intervalles, pas des points.** n est petit, donc un bootstrap percentile à 95 % sur les posts accompagne chaque série.
- **Des intervalles qui se recouvrent sont annoncés comme tels.** L’essentiel du classement des séries est dans le bruit, et le rapport doit le dire.
- **Un résultat vide est un résultat.** Original contre repost (p = 0,60) et rythme hebdomadaire (p = 0,060) ne sont pas cachés.
- **Une grandeur qui ne peut pas varier n’est pas une métrique.** La part du top a été retirée.

## Résultat

Fenêtre 12.10.2025 — 11.10.2026 : 50 101 impressions, 9 440 membres atteints, 859 engagements, 1,71 % de taux d’engagement, 2 175 nouveaux abonnés.

- **Séries.** Swipe 22,9 [18,8 ; 26,2] et Interview prep 20,3 [19,6 ; 21,4] ne recouvrent pas A/B & stats 12,9 [9,9 ; 16,3] : la différence est établie. Sofa analytics 16,6 [11,6 ; 23,6] les recouvre toutes : il n’y a rien à dire.
- **Original contre repost.** 16,9 contre 19,4, p = 0,60 — aucune différence établie.
- **Rythme hebdomadaire.** Lundi 23,1, dimanche 12,6, p = 0,060 — le seuil n’est pas franchi, cela reste une hypothèse.
- **Impressions contre abonnés.** r = 0,35, intervalle à 95 % [−0,15 ; 0,72] : l’intervalle contient zéro, les abonnés ne mesurent pas le succès d’un post.

## Limites

Les séries comptent 3 à 8 posts et les tranches hebdomadaires 6 à 9 : à ce n, un intervalle étroit signifie presque sûrement que des posts chanceux sont tombés dans l’échantillon, pas qu’un format est réellement meilleur. Le README omet volontairement la démographie de l’audience (entreprises, villes, fonctions), qui reste dans le rapport et le tableau de bord. Le nombre de désabonnements (environ 81) est déduit : le classeur ne porte aucun chiffre direct.

## Documentation

Version française courte : l’étude complète (mesures, code, limites) est dans la [version anglaise](https://nikitaboyarkin.github.io/en/projects/linkedin/).

- [GitHub → linkedin-nikita-boyarkin](https://github.com/NikitaBoyarkin/linkedin-nikita-boyarkin) — dépôt privé.
