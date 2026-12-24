---
title: Scrolly — anglais oral professionnel
description: "Un guide en scrollytelling de l’anglais oral au travail (A2–B1) : une narration MDX avec visualisations D3, contenu et visuels découplés. Construit sur Astro 6."
star:
  situation: "L’anglais professionnel (A2–B1) bloque beaucoup de spécialistes russophones : la grammaire est là, la parole cohérente non"
  task: "Combler l’écart entre grammaire et parole vive : donner des situations où les formules s’emploient, au lieu d’être reconnues"
  action: "Un seul ScrollyLayout, des sections narratives en MDX, un module de données typé pour les propriétés des visuels, IntersectionObserver avec imports paresseux"
  result: "Narration et visualisation synchronisées : le graphique change quand le lecteur atteint le paragraphe ; une nouvelle scène n’est qu’un fichier de données plus du MDX"
track: engineering
hero: images/scrolly.svg
ogImage: /images/og/scrolly.png
impact:
  - Narration en scrollytelling sur Astro 6 et MDX, visualisations D3 (flux de travail, barres, calendrier, liste de contrôle)
  - Contenu et visuels découplés — module de données de confiance, frontmatter fusionné par-dessus en sécurité
  - Panneaux de visualisation interactifs via IntersectionObserver, thème sombre et clair, respect de reduced-motion
  - Déploiement sur un sous-chemin GitHub Pages, Node 22, `astro check` en CI
tools:
  - Astro
  - TypeScript
  - MDX
  - D3
  - Tailwind v4
github: https://github.com/NikitaBoyarkin/scrolly-english-speaking
date: 2026-08-19
updated: 2026-11-06
demo: demos/scrolly/index.html
diagram: "diagrams/scrolly-english-speaking.html"
diagramLabel: "Schéma d’architecture"
related:
  - /projects/site/
  - /projects/garden/
  - /projects/games/
---

## Situation

Les conversations professionnelles en anglais — points d’équipe, synchronisations, entretiens — sont un point faible pour beaucoup de spécialistes russophones au niveau A2–B1 : la grammaire est là, mais la parole cohérente et les réactions en temps réel coincent. Un manuel n’aide guère : pas de contexte, pas de visuels, pas de lien entre la formule et la situation.

## Tâche

Construire non pas un article mais un guide interactif, où une narration conduit le lecteur à travers des scènes de conversation au travail et où les visualisations montrent comment se structurent le flux de travail, les outils et les indicateurs de progression.

## Actions

**Pile :** Astro 6 (`output: static`), MDX, Tailwind v4 via `@tailwindcss/vite`, D3 v7 pour les visuels, Shiki (thème `nord`) pour le code, `@astrojs/sitemap` ; déploiement sur un sous-chemin GitHub Pages, Node 22.

**Architecture :**

- `src/layouts/ScrollyLayout.astro` — gabarit unique : bandeau, scrolly sur deux colonnes, panneaux de visualisation, métadonnées.
- `src/posts/scrolly/*.mdx` — la narration, section par section, avec des blocs `<ScrollySection>`.
- `src/scrolly/data/*.ts` — `configId`, sections, propriétés des visuels, thème. HTML de confiance : bandeau et pied de page viennent toujours du module de données, jamais du frontmatter — garde contre l’injection.
- `src/scrolly/scrolly-runtime.ts` — IntersectionObserver, `switchViz`, bascule de thème, moteurs de rendu chargés en import paresseux.

**Modèle de contenu :** le frontmatter MDX (`configId`, `metadata`, `theme`) est fusionné par-dessus le module de données de confiance ; le HTML du bandeau et du pied de page vient toujours de `data/*.ts`.

## Résultat

Synchroniser narration et visualisation retient mieux l’attention qu’un article statique avec images : le lecteur atteint un paragraphe et, à ce moment, le graphique de droite change.

Séparer MDX et modules de données résout la douleur principale des sites statiques — mélanger texte et logique : la narration reste éditable en Markdown, les visualisations restent typées en TypeScript. Une nouvelle scène, c’est un fichier de données et du MDX, sans toucher au rendu.

## Ce que j’ai compris

Le résultat principal n’est pas l’effet de scrollytelling mais la frontière entre narration et données. Tant que le texte reste en MDX et que la visualisation vit dans un module typé, une scène s’ajoute comme un fichier, sans modification du rendu. La synchronisation paragraphe-graphique découle de cette frontière, et non l’inverse : séparation d’abord, effet ensuite.

La seconde couche est la confiance dans la source. Bandeau et pied de page viennent toujours du module de données, jamais du frontmatter — un garde contre l’injection choisi délibérément. Mais la frontière est honnête : le découpage protège le canal, pas le contenu, et un module typé ne garantit pas que les chiffres qu’il porte soient justes.

## Limites

Le guide vise A2–B1 et couvre des scènes de travail, pas l’anglais général ; le matériel est celui de l’auteur et n’a pas été relu par un méthodologue. Découpler le contenu des modules de données protège contre l’injection par frontmatter, pas contre le contenu lui-même.

## Documentation

Version française courte : l’étude complète (mesures, code, limites) est dans la [version anglaise](https://nikitaboyarkin.github.io/en/projects/scrolly/).

- [Page en ligne](https://nikitaboyarkin.github.io/scrolly-english-speaking/english-speaking)
- [GitHub → scrolly-english-speaking](https://github.com/NikitaBoyarkin/scrolly-english-speaking)
