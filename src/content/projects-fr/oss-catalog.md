---
title: Catalogue open source — 47 projets depuis une source
description: "Un catalogue statique de 47 dépôts : les métadonnées GitHub sont synchronisées dans le frontmatter et la compilation ne lit que cela — 15 champs, 26 tests."
star:
  situation: "Le catalogue de projets était tenu à la main : les fiches s’écartaient de GitHub, et métadonnées et liens devaient être mis à jour à deux endroits"
  task: "Obtenir un catalogue où la donnée vient d’une source unique gérée par machine, les pages en sont construites, et une synchronisation répétée n’écrase pas les textes écrits à la main"
  action: "Astro 7 avec collections de contenu, synchronisation Python depuis l’API GitHub vers du TOML, générateur de frontmatter avec marqueur de propriété, validateur de notes et 26 tests, CI ordonnée du contrôle bon marché à la compilation"
  result: "47 pages de projet et 15 champs de métadonnées sont construits depuis un seul fichier TOML ; un rendu répété est idempotent et 26 tests couvrent les trois branches d’appariement des enregistrements"
track: engineering
dataset: real
hero: images/oss-catalog.svg
ogImage: /images/og/oss-catalog.png
impact:
  - "47 pages de projet et 47 enregistrements de dépôt sont construits depuis un seul `data/github-repos.toml`"
  - "15 champs de métadonnées par dépôt : étoiles, forks, versions, licence, langage, contributeurs, dernière mise à jour"
  - "26 tests, dont l’idempotence au niveau de l’octet d’un rendu répété et les trois branches d’appariement"
  - "La CI va du contrôle bon marché au plus coûteux : validateur et tests avant les dépendances Astro, puis vérification de types, compilation et Pagefind"
  - "Données machine et données éditoriales sont séparées : `exclude:` retire les champs bruyants et les langages explicites survivent à une resynchronisation"
tools:
  - Astro
  - TypeScript
  - Bun
  - Python
  - GitHub API
  - Pagefind
  - uv
date: 2026-11-01
updated: 2026-11-06
github: https://github.com/NikitaBoyarkin/oss-catalog
bet: "Le catalogue doit être une projection de données machine plutôt qu’un tableau tenu à la main : sinon les fiches et GitHub divergent sans que personne ne le remarque."
failureBar: "La compilation n’est acceptée que si le validateur passe sur chaque page, qu’un rendu répété laisse le fichier inchangé, et qu’un champ absent de la source n’atteint jamais le frontmatter."
retro: "La séparation des données machine et éditoriales a tenu : `exclude:` et les langages explicites survivent à une resynchronisation. `website` et `readme_image` sont restés inutilisés — récupérés mais jamais rendus ; c’est consigné comme dette, pas comme fonctionnalité."
related:
  - /projects/site/
  - /projects/garden/
  - /projects/portfolio-pulse/
---

## Situation

Un catalogue de projets open source assemblé à la main vieillit plus vite qu’il ne se met à jour : les étoiles, les versions et les langages changent sur GitHub alors que le site garde les chiffres du mois dernier. Pire, la même fiche existe à deux endroits — un tableau de données et le balisage — et se contredit.

## Tâche

Obtenir un catalogue où la donnée vient d’une source unique gérée par machine, où les pages en sont construites, et où une synchronisation répétée n’écrase pas les textes écrits à la main.

## Actions

- **Source.** Un script Python appelle l’API GitHub et écrit un fichier TOML : 47 enregistrements de 15 champs — nom, description, étoiles, forks, versions, licence, langage, contributeurs, dernière mise à jour. Le cache des réponses vit hors du dépôt.
- **Propriété partagée.** Le générateur ne réécrit que le bloc de frontmatter sous un marqueur « mis à jour automatiquement » ; le reste de la page reste écrit à la main. Un champ `exclude:` retire les valeurs machine bruyantes, et les langages fixés explicitement survivent à une resynchronisation.
- **Compilation.** Astro 7 avec collections de contenu : un chargeur `glob` lit les pages de projet et de note, un schéma Zod contrôle les types, et la page de projet rend métadonnées et liens. Le site est statique, sans framework client.
- **Validation.** Un validateur distinct contrôle notes et pages de projet : champs requis, parité de clés avec la source, absence de blocs vides ; en mode strict, un avertissement sur un enregistrement sans métadonnées devient une erreur.
- **Tests.** 26 tests couvrent les trois branches d’appariement — propriétaire/nom, nom court, nom de répertoire —, l’idempotence du rendu, la préservation des champs éditoriaux et l’arbre réel des pages.
- **CI.** Les étapes sont ordonnées par coût : validateur et tests Python avant l’installation des dépendances Astro, puis `astro check`, compilation, Pagefind et déploiement.

## Résultat

- **47** pages de projet et **47** enregistrements de dépôt depuis un seul fichier TOML, **15** champs par enregistrement.
- **26** tests, dont l’idempotence au niveau de l’octet d’un rendu répété.
- **8** pages de thème, **76** pages d’étiquette et **5** pages de langage générées depuis la même source.
- La compilation ne va jamais sur le réseau : le site ne lit que le frontmatter versionné, donc le déploiement est reproductible, et le validateur passe sur chaque page.

## Limites

La validation est mécanique : dérive de description, textes provisoires et textes alternatifs restent une passe humaine. Le test de nombre de pages assure un plancher, pas le nombre exact, donc une dérive loin de 47 reste verte. `website`, `readme_image`, `latest_release` et `first_commit` sont récupérés ou déclarés mais jamais rendus : le champ existe, le consommateur non. Pagefind est installé et tourne à la compilation, sans interface de recherche. Enfin le catalogue est une vitrine de pipeline d’ingénierie, pas un produit avec métriques : ni analytique utilisateur, ni test A/B.

## Documentation

Version française courte : l’étude complète (mesures, code, limites) est dans la [version anglaise](https://nikitaboyarkin.github.io/en/projects/oss-catalog/).

- [GitHub → oss-catalog](https://github.com/NikitaBoyarkin/oss-catalog)
- `scripts/update-github-repos.py` — la synchronisation de l’API GitHub vers le TOML.
