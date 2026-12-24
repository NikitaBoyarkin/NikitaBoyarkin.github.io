---
title: "tiny-projects — une question, une réponse honnête"
description: "Des réponses courtes sur l’argent : l’écart de 450 000 ₽ lié à Python tient à une seule entreprise, le rouble a bien perdu 37,9 %, et les prix russes ont monté de 98,5 % en dix ans."
star:
  situation: "Le portfolio a de gros cas, mais une réponse courte sur l’argent — combien, pourquoi, qui croire — vivait dans des conversations au lieu d’un chiffre vérifiable"
  task: "Disposer d’une couche de réponses courtes à des questions d’argent concrètes — un chiffre, une source et une porte reproductible chacune — sans diluer les cas phares"
  action: "Un dépôt : un dossier par question, answer.py écrit answer.json, l’instantané et SOURCE.md à côté, une porte hors ligne contrôle README, answer.json et manifeste, et le hub du site est généré depuis le manifeste"
  result: "Trois réponses d’argent : l’écart Python vaut 450 000 ₽ contre 139 838 ₽ sans lui, le taux réel du rouble a perdu 37,9 %, et les prix ont monté de 98,5 % en Russie contre 32,5 % aux États-Unis"
track: analytics
dataset: real
hero: images/tiny.svg
ogImage: /images/og/tiny.png
proof:
  - value: "450 000 ₽"
    label: "fourchette médiane de salaire analyste avec Python contre 139 838 ₽ sans lui — l’effet vient d’une seule entreprise"
    kind: measured
  - value: "37.9%"
    label: "affaiblissement réel du rouble face au dollar sur 2014–2024, taux de change et indice des prix de la Banque mondiale"
    kind: measured
  - value: "98.5%"
    label: "hausse des prix en Russie sur 2014–2024 contre 32,5 % aux États-Unis"
    kind: measured
tools:
  - Python
  - hh.ru
  - World Bank API
  - Astro
  - GitHub Actions
date: 2026-12-20
updated: 2026-12-20
github: https://github.com/NikitaBoyarkin/tiny-projects
bet: "Une réponse courte ne devient une preuve que si la source, l’instantané et la porte sont à côté du chiffre : une question, un dossier."
failureBar: "Une réponse est rejetée si answer.py n’est pas déterministe, si le chiffre du README contredit answer.json, ou si le hub s’écarte du manifeste."
retro: "Le pilote a montré que la vraie histoire n’est pas « Python coûte cher » mais « une entreprise porte l’écart » : une réserve honnête vaut mieux qu’un joli chiffre."
related:
  - /projects/vacancy-map/
  - /projects/site/
---

## Situation

Le portfolio compte de gros cas, mais une question simple sur l’argent — ce que vaut une compétence, de combien le rouble a réellement baissé, qui a fait monter les prix plus vite — reste d’habitude dans une conversation ou un billet, et n’est presque jamais vérifiée par une seule commande.

## Tâche

Disposer d’une couche de réponses courtes à des questions d’argent concrètes — un chiffre, une source et une porte reproductible chacune — sans diluer les cas phares.

## Actions

Chaque réponse est un dossier `tiny/NN-slug` du dépôt : un `README.md` avec la question mot pour mot et la réponse en une phrase, un `answer.py` qui écrit `answer.json` de façon déterministe et hors ligne, un instantané versionné sous `data/` et un `SOURCE.md` avec l’URL, la date de capture et l’empreinte. Aucun réseau, aucun résultat retouché à la main.

`make check` exécute chaque `answer.py` et vérifie que `answer.json` n’a pas changé, que la question, la réponse et le chiffre figurent mot pour mot dans le README, que `SOURCE.md` cite une URL et que `manifest.json` égale le manifeste fraîchement généré. Le `make check` racine du portfolio appelle cette porte. Le hub du site est rendu par script entre des marqueurs, à partir de `manifest.json`, donc il ne peut pas s’écarter du dépôt ; un test tient la synchronisation en reconstruisant le bloc et en le comparant au fichier.

## Résultat

Trois réponses d’argent :

- **Python et salaire.** La médiane est de 450 000 ₽ avec Python contre 139 838 ₽ sans, soit 3,2 fois plus — mais en retirant une entreprise, Alabuga, il reste 158 200 ₽ contre 139 838 ₽, soit +13 % seulement. Le lien tient à un seul employeur.
- **Le taux réel du rouble.** Nominalement, le rouble a perdu 58,5 % face au dollar (38,4 → 92,6 ₽), mais corrigé des inflations des deux pays, la baisse est de 37,9 %.
- **Les prix en Russie et aux États-Unis.** Sur 2014–2024, les prix ont monté de 98,5 % en Russie et de 32,5 % aux États-Unis, soit 1,5 fois plus vite.

## Ce que j’ai compris

Un chiffre court ne vaut que par ce qui l’entoure. L’écart de salaire paraissait spectaculaire jusqu’à ce qu’une seule offre atypique soit retirée : la réponse honnête n’est pas « Python vaut 3,2 fois plus » mais « une entreprise porte presque tout l’écart ». C’est la réserve qui rend la réponse utilisable, pas le chiffre.

La seconde leçon est la porte. Exiger que chaque réponse se recalcule hors ligne, que le chiffre du README corresponde à `answer.json` et que la source soit citée transforme une collection d’affirmations en dépôt vérifiable : un chiffre périmé fait échouer la commande au lieu de vieillir en silence.

## Limites

L’instantané des offres d’emploi porte sur une date (2026-12-18) et les compétences n’ont été extraites que pour 219 offres sur 658. Les données de la Banque mondiale sont des moyennes annuelles, la série s’arrête en 2024 et l’instantané a été pris en 2026. Trois réponses forment un pilote sur un thème, l’argent, et non une carte complète des questions.

## Documentation

Version française courte : l’étude complète (mesures, code, limites) est dans la [version anglaise](https://nikitaboyarkin.github.io/en/projects/tiny/).

- [tiny-projects](https://github.com/NikitaBoyarkin/tiny-projects) — le dépôt : `TEMPLATE/`, `scripts/check_tiny.py`, `scripts/build_manifest.py`, `manifest.json`.
