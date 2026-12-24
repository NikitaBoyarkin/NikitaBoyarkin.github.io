---
title: Bot Telegram pour analyste
description: "Un bot Telegram pour l’analyste sans BI : un export CSV brut devient p-value, lift et intervalle à 95 % en 30 secondes — 12 commandes, historique et export HTML."
star:
  situation: "Les PM et les analystes ont souvent accès à aucune BI : vérifier une hypothèse A/B attend un tableau de bord, et le CSV exporté reste sans statistiques"
  task: "Vérifier une hypothèse directement dans Telegram — obtenir un résultat correct avec garde-fous depuis un CSV, sans BI et sans notebook"
  action: "Bot sur aiogram, pandas, scipy et statsmodels : 12 commandes, test de Welch ou chi-deux, garde-fous SRM et puissance, analytique en modules purs, pytest + ruff + mypy en CI"
  result: "Depuis un CSV — p-value, lift et intervalle à 95 % en moins de 30 secondes, plus une note de puissance et un graphique ; /export renvoie un rapport HTML autonome"
track: experiments
hero: images/bot.svg
ogImage: /images/og/bot.png
impact:
  - "A/B depuis un CSV dans Telegram : test de Welch ou chi-deux, p-value, lift, intervalle à 95 %, garde-fous SRM et puissance, graphique"
  - "12 commandes : description des données, entonnoir, A/B, cohortes, RFM, tendance, corrélations, historique, export"
  - "Les garde-fous avertissent au lieu de se taire : une violation SRM et une puissance insuffisante sont visibles dans la réponse"
  - "L’analytique vit dans src/analytics/ en modules purs couverts par pytest ; la CI lance pytest + ruff + mypy"
  - "Les envois sont plafonnés avant analyse : 10 Mo / 100 k lignes, offre gratuite 5 Mo et 10 analyses par jour"
tools:
  - Python
  - aiogram
  - pandas
  - SciPy / statsmodels
  - matplotlib
  - SQLite
  - pytest / ruff / mypy
  - Docker / Fly.io
private: true
date: 2025-06-19
updated: 2026-10-25
demo: demos/telegram/index.html
diagram: "diagrams/telegram-bot.html"
diagramLabel: "Schéma : test A/B depuis un CSV"
related:
  - /posts/telegram-reporting-bot/
faq:
  - question: "Quelles commandes le bot propose-t-il ?"
    answer: "12 commandes : /start, /help, /describe, /funnel, /abtest, /cohort, /rfm, /trend, /correlate, /history, /export, /cancel."
  - question: "Que faut-il envoyer pour /abtest ?"
    answer: "Un CSV avec une colonne de groupe et une colonne de métrique ; la métrique est numérique ou binaire 0/1."
  - question: "Que calcule le bot en plus de la p-value ?"
    answer: "Un test de Welch pour une métrique numérique ou un chi-deux pour une métrique binaire, puis le lift, l’intervalle à 95 %, les garde-fous SRM et puissance, et un graphique."
  - question: "Où sont stockées les données ?"
    answer: "En local uniquement : les 10 dernières analyses dans SQLite. Le token est lu dans la variable BOT_TOKEN, .env est ignoré par git."
  - question: "Comment est-il déployé ?"
    answer: "Le long polling exige un processus toujours actif : un worker Fly.io construit depuis le Dockerfile, ou un docker run local. La CI lance pytest + ruff + mypy."
---

## Situation

Les PM et les analystes ont souvent accès à aucune BI : vérifier une hypothèse A/B attend un tableau de bord, et le CSV exporté reste là, sans statistiques. L’hypothèse est écrite, la donnée exportée, mais la p-value, le lift et un contrôle SRM demandent encore un notebook et quelqu’un qui se souvient de la formule.

## Tâche

Amener la vérification d’hypothèse dans Telegram : un résultat correct, avec garde-fous, obtenu depuis un CSV — sans BI, sans notebook, sans statistiques à la main.

## Actions

Pile : aiogram 3, pandas, scipy, statsmodels. L’interface suit la langue de Telegram, la sortie analytique reste en anglais.

| Commande | Ce qu’elle fait |
|---|---|
| `/describe` | Forme, types, manquants, describe numérique, plage de dates |
| `/funnel` | Conversion étape par étape et globale, avertissement si les étapes ne décroissent pas |
| `/abtest` | Welch ou chi-deux, p-value, lift, intervalle à 95 %, garde-fous SRM et puissance |
| `/cohort`, `/rfm` | Rétention par cohorte hebdomadaire ; segmentation récence, fréquence, montant |
| `/trend`, `/correlate` | Tendance journalière ou mensuelle ; corrélations de Pearson deux à deux |
| `/history`, `/export` | Les 10 dernières analyses ; la dernière en rapport HTML autonome |

Schémas d’entrée : `step,users`, `group,metric` (numérique ou binaire `0/1`), `user_id,date`, `user_id,date,amount` ; `date` accepte aussi `dt`, `ts`, `timestamp`, `дата`.

- **Ingénierie** : analytique en modules purs et testés dans `src/analytics/`, CI avec pytest, ruff et mypy, envois plafonnés avant analyse (10 Mo / 100 k lignes), historique SQLite.

## Résultat

Depuis un CSV : p-value, lift et intervalle à 95 % en moins de 30 secondes, avec une note de puissance et un graphique. `/export` renvoie la dernière analyse en rapport HTML autonome, joignable à une discussion d’hypothèse.

## Ce que j’ai compris

La valeur d’une analyse se perd moins dans la statistique que dans la distance entre l’export et la réponse : une hypothèse meurt parce qu’y arriver demande un environnement et quelqu’un qui se souvient des détails, et le temps de parcourir ce chemin la question a vieilli. L’outil raccourcit le chemin au lieu de réinventer la méthode. Et un garde-fou appartient à la réponse : un avertissement qu’il faut demander séparément n’est jamais demandé.

## Points de discussion

- **Pourquoi un bot plutôt qu’un tableau de bord.** Un tableau de bord répond à des questions fixées d’avance, une hypothèse naît dans un fil et vit quelques minutes.
- **Pourquoi deux tests plutôt qu’un.** Le numérique et le binaire demandent des modèles d’erreur différents ; un compromis coûterait sur les deux.

## Limites

Le bot calcule mais ne conçoit pas l’expérience : indépendance des observations, effet de nouveauté et comparaisons multiples restent à l’analyste. La donnée n’arrive que sous forme de CSV, sans connexion à un entrepôt, et l’offre gratuite plafonne à 5 Mo et 10 analyses par jour. Le dépôt est privé : aucun code public.

## Documentation

Version française courte : l’étude complète (mesures, code, limites) est dans la [version anglaise](https://nikitaboyarkin.github.io/en/projects/bot/).

- Le dépôt est privé — disponible sur demande. Aucun code public ; la fiche ne pointe pas vers un dépôt vide ou factice.
