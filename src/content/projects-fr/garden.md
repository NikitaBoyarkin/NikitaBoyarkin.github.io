---
title: Jardin numérique — intelligence émotionnelle en IT
description: "Des notes reliées en réseau, pas un fil : un jardin numérique sur l’intelligence émotionnelle en IT sous Quartz v4 — rétroliens et graphe rendent les notes navigables."
star:
  situation: "Les billets chronologiques vieillissent et perdent leurs liens ; un jardin numérique relie les notes par wikilinks"
  task: "Publier un Zettelkasten personnel en site statique où les liens entre notes sont visibles pour le lecteur"
  action: "Notes atomiques en Markdown façon Obsidian ; Quartz : greffons TypeScript, rétroliens, vue en graphe, sortie statique"
  result: "Les liens plutôt que la chronologie : les rétroliens font de chaque note un nœud, et le graphe transforme l’accumulation de notes en structure navigable"
track: engineering
hero: images/garden.svg
ogImage: /images/og/garden.png
impact:
  - "Sujet : l’intelligence émotionnelle en IT — conscience de soi, régulation, empathie, compétences sociales"
  - Zettelkasten relié, avec rétroliens et vue en graphe
  - Notes atomiques toujours vertes plutôt que billets chronologiques
  - Quartz v4 — extensible en TypeScript, sortie statique
  - Markdown façon Obsidian → site public
tools:
  - TypeScript
  - Quartz v4
  - Markdown
  - Obsidian
github: https://github.com/NikitaBoyarkin/digital_garden
date: 2026-08-11
updated: 2026-08-12
demo: demos/garden/index.html
related:
  - /projects/site/
  - /projects/scrolly/
---

## Situation

Le savoir organisé en billets chronologiques vieillit vite et perd ses connexions. Un jardin numérique est l’inverse d’un blog : les notes ne sont pas ordonnées par date mais reliées par `[[wikilinks]]`, elles ont des stades de maturité (germe → toujours verte) et évoluent dans le temps.

## Tâche

Faire en sorte que mes notes restent connectées au lieu de glisser le long d’une chronologie, dans un site statique où les idées remontent par les wikilinks et les stades de maturité plutôt que par la date de publication.

## Actions

**Modèle de contenu :** notes atomiques en Markdown façon Obsidian. Chaque note porte une idée, avec frontmatter YAML, étiquettes et `[[wikilinks]]` vers les concepts voisins.

**Quartz v4 :**

- Greffons TypeScript pour le rendu, donc extensibilité immédiate.
- Rétroliens : chaque note affiche tout ce qui la cite.
- Vue en graphe : nœuds pour les notes, arêtes pour les liens.
- Recherche plein texte et aperçu contextuel au survol d’un `[[wikilink]]`.
- Sortie statique : hébergement sur GitHub Pages, sans serveur.

## Résultat

La force d’un jardin numérique tient aux liens, pas aux notes prises une à une. Les rétroliens font d’une note un nœud et montrent dans quels contextes elle apparaît. Le graphe transforme l’accumulation en structure navigable : les grappes thématiques et les îlots isolés deviennent visibles. Un blog chronologique répond « quand » ; un jardin répond « comment est-ce relié ».

## Ce que j’ai compris

La valeur d’un jardin vient du modèle de contenu, pas de l’outil de publication : une note, une idée, des liens écrits explicitement, une maturité visible par le lecteur. Quartz ne fait que rendre ce modèle — si les notes étaient restées longues et fourre-tout, ni les rétroliens ni le graphe n’auraient montré autre chose que le désordre. Ce qui se transfère, c’est la discipline de l’atomicité, pas le choix du générateur.

La frontière, elle, découle d’une décision de publier une archive personnelle vivante sans travail éditorial, pas d’un choix produit : des notes encore germes et des liens qui suivent la pensée de l’auteur sont la conséquence directe d’une archive qui grandit, pas un défaut d’implémentation. Un blog chronologique gagne là où un lecteur extérieur a besoin de prévisibilité plutôt que d’une carte de la pensée.

## Limites

Le jardin est un outil personnel, pas un produit : les notes sont immatures par définition, certaines restent des germes, et les liens reflètent la pensée de l’auteur plutôt qu’un système achevé. Le site y gagne en honnêteté ce qu’il perd en prévisibilité pour un lecteur extérieur.

## Documentation

Version française courte : l’étude complète (mesures, code, limites) est dans la [version anglaise](https://nikitaboyarkin.github.io/en/projects/garden/).

- [GitHub → digital_garden](https://github.com/NikitaBoyarkin/digital_garden)
