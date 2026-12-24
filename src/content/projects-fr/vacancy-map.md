---
title: "vacancy-map — une carte du marché analytique en Russie"
description: "Un instantané hh.ru : 729 offres dans 81 villes, un salaire médian de 141 250 ₽ annoncé dans 26 % d’entre elles. Carte SVG sans tuiles, 1 635 pages, deux langues."
star:
  situation: "La question « combien gagne un analyste en Russie » reçoit soit une offre de son propre fil, soit une moyenne issue d’une enquête invérifiable"
  task: "Collecter tout le marché, le montrer en carte, et donner à chaque tranche sa propre adresse qui ouvre le même filtre"
  action: "Aspiration de la page de résultats hh.ru avec son JSON embarqué, une requête OR sur 40 formulations, une base Natural Earth projetée en Mercator, des couches d3 sans tuiles, un tableau de bord de marché, un graphe de liens, une compilation bilingue et 514 tests"
  result: "L’instantané du 2026-12-08 contient 729 offres dans 81 villes, un salaire est annoncé dans 190 d’entre elles, la médiane est de 141 250 ₽, et les 1 635 pages sont construites depuis un seul jeu de données"
track: product
dataset: real
hero: images/vacancy-map.svg
ogImage: /images/og/vacancy-map.png
demo: https://nikitaboyarkin.github.io/vacancy-map/
proof:
  - value: "729 vacancies"
    label: "l’instantané hh.ru du 2026-12-08 dans 81 villes, après le filtre sur le titre"
    kind: measured
  - value: "141,250 ₽"
    label: "salaire médian sur les 190 offres qui l’annoncent — 26 % du marché"
    kind: measured
  - value: "1,635 pages"
    label: "construites depuis un seul instantané : la carte, le tableau de bord, les rôles, villes, entreprises, le graphe et chaque offre"
    kind: derived
impact:
  - "Instantané du 2026-12-08 : 729 offres dans 81 villes ; un salaire est annoncé dans 190 (26 %), la médiane est de 141 250 ₽, le télétravail pèse 27 %, Moscou 67 %"
  - "Médianes par ville : Moscou 487 offres à 200 000 ₽ sur 68 salaires, Saint-Pétersbourg 70 à 158 200 ₽ sur 27, Iekaterinbourg 20 à 98 875 ₽ sur 13"
  - "Rôles : data 273 offres à une médiane de 161 600 ₽, produit 176 à 169 500 ₽, BI et web 171 à 130 000 ₽"
  - "L’expérience croît de façon monotone : sans expérience 64 975 ₽, 1 à 3 ans 135 000 ₽, 3 à 6 ans 162 101 ₽, plus de 6 ans 450 000 ₽"
  - "1 635 pages depuis un seul instantané en deux langues ; la tranche vit dans l’adresse, donc un lien porte le filtre, le regroupement et le tri"
  - "514 tests : 385 en TypeScript et 129 en Python, dont la parité du sitemap avec les chemins construits et l’accord du README avec stats.json"
tools:
  - Astro
  - TypeScript
  - d3
  - Bun
  - Python
  - PostHog
  - GitHub Actions
date: 2026-11-24
updated: 2026-12-10
github: https://github.com/NikitaBoyarkin/vacancy-map
bet: "Un marché ne se montre pas comme une moyenne : il vit dans la géographie et dans le fait qu’une minorité annonce un salaire, donc la carte, la part avec salaire et la médiane sur les salaires annoncés doivent se tenir côte à côte plutôt que séparément."
failureBar: "Une tranche n’est acceptée que si elle se reproduit depuis l’instantané : les statistiques du README sont contrôlées contre stats.json par test, le sitemap contre les chemins construits, et une offre clôturée n’apparaît jamais dans l’instantané courant."
retro: "La carte a payé : elle a montré que le marché est Moscou plus une ville et quatre centres régionaux, et que « le salaire moyen d’un analyste » sans la réserve des 26 % ne dit rien. Le plus coûteux n’a pas été la carte mais la collecte : huit requêtes au lieu d’une produisaient des ensembles différents dans les tranches et sur la carte."
related:
  - /projects/sql/
  - /projects/oss-catalog/
  - /projects/site/
  - /projects/tiny/
---

## Situation

La question « combien gagne un analyste produit en Russie » reçoit en général l’une de deux réponses : une offre de son propre fil, ou une moyenne tirée d’une enquête que l’on ne peut ni vérifier ni découper. La première est une anecdote sur un échantillon ; la seconde est un chiffre sans géographie, sans expérience et sans la part d’entreprises qui annoncent un salaire.

Le marché est public : hh.ru sert ses pages de résultats, et dans le HTML de chaque page se trouve déjà une charge JSON complète — ville avec coordonnées, entreprise, format de travail, fourchette de salaire. Ce qui manquait n’était pas la donnée mais une façon de la montrer pour que « où et combien » se lise d’un écran et se vérifie par un lien.

## Tâche

Collecter le marché analytique russe de bout en bout, le montrer en carte avec la densité de la demande et l’argent, et donner à chaque tranche une adresse qui ouvre exactement le même filtre.

## Actions

- **Collecte.** La page de résultats est aspirée plutôt que l’API : le JSON est dans le HTML, donc ni OAuth ni clé. Les requêtes passent par `search_field=name`, sinon hh cherche dans la description et les résultats se remplissent de bruit. La collecte a d’abord été huit requêtes jointes par `id`, et la carte contredisait les tranches ; c’est désormais une requête avec un `OR` sur 40 formulations, hh dédoublonnant lui-même le résultat. Les rôles de direction sont récupérés séparément, hh tronquant un `OR` complexe vers 730 lignes. Le second filtre est le titre : seules les offres dont le titre répondent entrent dans l’instantané ; les systèmes et analystes métier sont exclus volontairement, ils forment deux tiers des offres contenant « analyste ».
- **La carte.** La base est un script séparé : les frontières régionales sont reprojetées en Mercator, simplifiées et cuites dans un seul SVG. L’exécution ne dessine jamais la géographie — elle déplace la couche finie par transformation CSS et laisse le navigateur rastériser le vecteur au zoom courant, donc aucune flou. Pas de Leaflet, pas de Mapbox, pas de tuiles. Les coordonnées viennent de l’adresse, et si l’adresse est à plus de 1,5° du centre-ville, la table de référence l’emporte — ce qui a retiré un point à Los Angeles d’une offre « moscovite ». La bascule change plus que la couleur : « densité » répond *où l’on recrute* (grille hexagonale, anneaux et étiquettes), « salaire » répond *où l’on paie* (cercles de taille égale colorés par la médiane, un cercle creux signalant moins de trois salaires annoncés, donc pas de médiane).

## Résultat

**Instantané du 2026-12-08 :** 729 offres dans 81 villes ; un salaire est annoncé dans 190 d’entre elles, soit 26 % du marché ; médiane 141 250 ₽ ; télétravail 27 %, Moscou 67 %.

**Géographie :** Moscou 487 offres à 200 000 ₽ sur 68 salaires, Saint-Pétersbourg 70 à 158 200 ₽ sur 27, Iekaterinbourg 20 à 98 875 ₽ sur 13. **Rôles :** data 273 offres à 161 600 ₽, produit 176 à 169 500 ₽, BI et web 171 à 130 000 ₽. **Expérience :** la médiane monte de 64 975 ₽ sans expérience à 135 000 ₽ de 1 à 3 ans, 162 101 ₽ de 3 à 6 ans et 450 000 ₽ au-delà.

**Compilation :** 1 635 pages depuis un seul instantané en deux langues — carte, tableau de bord, index et pages pour cinq rôles, 81 villes, une planche d’employeurs, un graphe, une planche d’offres et une page par offre. **Tests :** 514, dont la parité du sitemap avec les chemins construits et l’accord du README avec `stats.json`.

## Limites

Moscou domine avec 67 % des offres : propriété du marché, mais la carte ressemble à un gros point. Un salaire n’est annoncé que dans 26 % des offres, donc les médianes portent sur cet échantillon biaisé. Un seul instantané : les offres vivent des semaines et une nouvelle collecte montre autre chose, la date étant inscrite dans `stats.json`. Le grade déduit du titre n’est pas exposé comme filtre, « senior » n’apparaissant que dans certains titres, d’où l’usage du champ d’expérience de hh. L’ancienneté se calcule sur les compteurs de hh et non sur nos lignes. La seconde source, le site carrière d’Avito, ne publie pas de fourchettes : ses lignes n’entrent ni dans les médianes ni dans les bandes d’argent.

## Documentation

Version française courte : l’étude complète (mesures, code, limites) est dans la [version anglaise](https://nikitaboyarkin.github.io/en/projects/vacancy-map/).

- [GitHub → vacancy-map](https://github.com/NikitaBoyarkin/vacancy-map)
- `data/collect.py` — collecte hh.ru et rôles de direction ; `data/build_web.py` — construction du modèle du site.
- [Site en ligne](https://nikitaboyarkin.github.io/vacancy-map/)
