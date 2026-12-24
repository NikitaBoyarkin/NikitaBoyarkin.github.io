---
title: Ce site de portfolio
description: "Le site que vous lisez : Astro 7, TypeScript et collections de contenu Markdown, sortie statique, thème sombre et clair, RSS, sitemap, JSON-LD et déploiement GitHub Pages."
star:
  situation: "Un portfolio statique sur GitHub Pages : projets et billets s’éditent en Markdown, pas dans le balisage des composants"
  task: "Faire de la publication d’un projet un changement de contenu et non de code : un nouveau fichier Markdown, puis un push"
  action: "Collections de contenu avec schémas Zod, withBase() pour le chemin de base, script de thème en ligne sans clignotement, jeu SEO complet, déploiement par push"
  result: "Un frontmatter invalide casse la compilation, pas le déploiement ; aucun lien ne code en dur le chemin de base ; ajouter un projet ne demande aucune modification de code"
track: engineering
hero: images/site.svg
ogImage: /images/og/site.png
impact:
  - Astro 7, TypeScript et collections de contenu Markdown
  - Thème sombre et clair avec script en ligne sans clignotement
  - RSS, sitemap, robots, JSON-LD, métadonnées OG et Twitter
  - URL conscientes du chemin de base pour l’hébergement GitHub Pages
tools:
  - Astro
  - TypeScript
  - Markdown
  - CSS custom properties
github: https://github.com/NikitaBoyarkin/NikitaBoyarkin.github.io
date: 2026-08-11
updated: 2026-12-10
demo: demos/site/index.html
diagram: "diagrams/portfolio-site.html"
diagramLabel: "Schéma d’architecture"
related:
  - /projects/garden/
  - /projects/scrolly/
  - /posts/data-analyst-portfolio-checklist/
  - /projects/games/
  - /projects/mm-program-page/
  - /projects/oss-catalog/
  - /projects/vacancy-map/
---

## Situation

Un portfolio statique où le contenu — projets, billets — s’édite en Markdown plutôt que dans le balisage des composants. L’hébergement est GitHub Pages en site utilisateur, servi depuis la racine du domaine, et le déploiement se déclenche au push, sans compilation manuelle. Contenu et présentation doivent se séparer : un nouveau projet est un nouveau fichier `.md`, sans retouche de composant.

## Tâche

Faire de la publication d’un projet un changement de contenu et non de code : un nouveau fichier Markdown suffit, et le déploiement suit le push.

## Actions

**Pile :** Astro 7, TypeScript, collections de contenu Markdown (`src/content/{projects,posts}/`), schémas Zod dans `src/content.config.ts`.

- **Collections de contenu** — chaque projet ou billet est un Markdown avec frontmatter ; Zod valide les champs à la compilation.
- **Chemin de base** — `withBase()` de `src/lib/path.ts` applique `base` à tous les liens et images internes (le site sert désormais depuis la racine, `base: '/'`).
- **Thème** — un script en ligne dans le `<head>` lit `localStorage` et `prefers-color-scheme` et pose `data-theme` avant le premier rendu, sans clignotement ; les propriétés CSS personnalisées sont réactives.
- **SEO** — `sitemap.xml`, `robots.txt`, `rss.xml`, JSON-LD, métadonnées OG et Twitter, URL canonique.
- **Déploiement** — GitHub Actions construit `dist/` et publie sur Pages au push sur `master`.
- **Validation** — `scripts/check_site.py` contrôle les pages requises, les liens internes, l’image de profil et les ressources de `index.html`.

## Résultat

Les collections de contenu avec Zod forment un contrat entre contenu et présentation : un frontmatter invalide casse la compilation, pas le déploiement. `withBase()` encapsule le chemin de base de GitHub Pages — aucun lien ne le code en dur. Le partage « contenu = `.md`, présentation = `.astro` » fait qu’ajouter un projet ne demande aucune modification de code.

## Ce que j’ai compris

Publier par changement de contenu plutôt que par changement de code est une propriété du contrat, pas une commodité : un schéma Zod rend le frontmatter vérifiable à la compilation, `withBase()` tient le chemin de base hors de chaque lien, et ensemble ils réduisent un nouveau projet à un fichier ajouté. Les erreurs remontent à la compilation, avant le déploiement plutôt qu’après.

La frontière : tout cela est ajusté à un seul mode d’hébergement — un site utilisateur GitHub Pages servi depuis la racine. Passer à une page de projet demanderait de modifier `withBase()` et le workflow de déploiement, donc une part du dessin est une conséquence de la plateforme, pas un choix d’architecture. La validation est finie elle aussi : elle couvre la structure et les liens, pas la qualité de la prose ni la justesse des données des cas.

## Limites

Le site est bâti pour un seul hébergement : GitHub Pages en site utilisateur avec `base: '/'`. Passer à une page de projet ou à un autre hébergeur demanderait de modifier `withBase()` et le workflow de déploiement. La validation couvre la structure et les liens, pas le contenu.

## Documentation

Version française courte : l’étude complète (mesures, code, limites) est dans la [version anglaise](https://nikitaboyarkin.github.io/en/projects/site/).

- [GitHub → NikitaBoyarkin.github.io](https://github.com/NikitaBoyarkin/NikitaBoyarkin.github.io)
