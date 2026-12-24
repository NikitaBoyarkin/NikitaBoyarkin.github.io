---
title: "GitHub Actions pour l'analyste : automatiser sans passer par la file d'attente des développeurs"
date: 2026-08-27
category: guide
image: /images/og/github-actions-automation.png
tags:
  - python
  - automation
  - ci-cd
  - github-actions
excerpt: "Un rapport à 7 h du matin sans ordinateur portable allumé ni serveur loué. Comment l'analyste automatise ses pipelines et ses rapports avec GitHub Actions — cron, secrets, artefacts et déclencheurs sur push."
related:
  - /posts/reproducible-data-pipelines/
  - /posts/telegram-reporting-bot/
  - /projects/sql/
keywords:
  - github actions analyste
  - automatisation analyste
  - ci/cd pour rapports
draft: false
---

## Version courte

L'analyste possède rarement l'infrastructure : pas de serveur, pas de cluster Kubernetes, pas de droits sur l'environnement de production. En revanche, il dispose d'un dépôt de code et de l'habitude de lancer ses scripts à la main quand il lui faut un chiffre. Le lancement manuel n'est pas un pipeline, c'est un rituel : oubliez de le lancer, pas de rapport ; ordinateur éteint, pas de données ; développeurs occupés, la file d'attente CI reste bloquée une semaine.

GitHub Actions comble ce vide sans budget et sans passer par la file des développeurs. C'est un runner gratuit qui exécute votre Python selon un cron, dépose le résultat dans le dépôt, envoie le rapport sur Telegram et consigne l'erreur quand quelque chose casse.

Pour les petites tâches analytiques — collecte de données, digest quotidien, régénération d'un jeu de données, exécution de tests sur les métriques — cela suffit. Dans cette note, je décompose la mise en place d'un tel workflow, du YAML au script opérationnel, sans perdre une seule minute de temps d'administration.

## Pourquoi GitHub Actions

Quand la tâche « lancer un script selon un calendrier » se présente pour la première fois, l'analyste a en général trois options :

- **Cron local.** Cela fonctionne, mais la machine doit rester allumée. Un rapport à 7 h du matin signifie que l'ordinateur portable ne dort pas. Cela viole aussitôt la règle « ne pas lancer à la main ».
- **Serveur ou cloud personnel.** Cela demande de l'argent et de la configuration. L'analyste n'est pas administrateur : monter un VPS, configurer supervisor, surveiller les certificats, c'est un autre métier. Google Cloud Scheduler résout le problème, mais éparpille le projet sur plusieurs services alors que tous les fichiers sont déjà dans git.
- **GitHub Actions.** Le runner se lève tout seul, le code est déjà dans le dépôt, le calendrier se définit en une seule ligne cron. Gratuit pour les dépôts privés : 2 000 minutes par mois et 500 Mo pour les artefacts. Pour un script analytique qui tourne quelques minutes par jour, la limite est presque imperceptible — mon projet personnel a consommé 133 minutes en 20 jours.

Il existe trois types de déclencheurs :

- **Planification** — cron en UTC, par exemple `0 7 * * *` pour un lancement chaque jour à 07:00.
- **Événement** — `push`, `pull_request`, release. Pratique pour exécuter les tests sur les métriques à chaque modification de code.
- **Manuel** — `workflow_dispatch`, un bouton dans l'interface pour les lancements ponctuels.

Pour l'analyste, ce sont trois scénarios distincts : un digest quotidien par cron, des tests de régression à chaque PR et un lancement ad hoc à la demande sans ouvrir l'ordinateur portable localement.

## Architecture d'un projet minimal

Un dépôt pour un script analytique automatisé ressemble à ceci :

```
analytics-bot
│
├── .github
│   └── workflows
│       └── run_daily.yml
│
├── .gitignore
├── requirements.txt
├── parser.py
├── cleanup.py
├── parsed_data.csv
└── README.md
```

Trois rôles de fichiers :

- `run_daily.yml` — description du workflow : quand lancer, quoi installer, quels scripts appeler, où committer le résultat.
- `parser.py` — script principal : collecte les données, calcule les métriques, envoie le rapport sur Telegram, met à jour `parsed_data.csv`.
- `cleanup.py` — script utilitaire : supprime les lignes de plus de trois mois pour éviter que le CSV ne grossisse démesurément.

Un YAML = un scénario. Quand les tâches se multiplient, créez des fichiers workflow distincts au lieu de tout regrouper dans un seul job. Cela permet de paralléliser l'exécution et de ne pas mélanger les logiques : la collecte quotidienne et le nettoyage hebdomadaire des données relèvent de deux fichiers différents.

## Un workflow opérationnel : de A à Z en YAML

Le `run_daily.yml` minimal qui se lance par cron à 07:00 UTC, installe les dépendances, exécute le parser, committe le CSV mis à jour et nettoie les anciennes données :

```yaml
name: Daily analytics bot

on:
  schedule:
    - cron: '0 7 * * *'
  workflow_dispatch: {}

env:
  BOT_TOKEN: ${{ secrets.TELEGRAM_TOKEN }}
  CHANNEL_ID: ${{ secrets.TELEGRAM_CHANNEL }}

jobs:
  daily-run:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Set up Python
        uses: actions/setup-python@v5
        with:
          python-version: '3.11'

      - name: Install dependencies
        run: python -m pip install -r requirements.txt

      - name: Run parser
        run: python parser.py

      - name: Commit CSV if changed
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
        run: |
          git config user.name "github-actions[bot]"
          git config user.email "github-actions[bot]@users.noreply.github.com"
          git add parsed_data.csv
          git diff --cached --quiet || git commit -m "Update CSV with latest data"
          git push

      - name: Delete old data
        run: python cleanup.py
```

Points clés :

- **Cron en UTC.** Si vous êtes dans un autre fuseau horaire, tenez compte du décalage. `0 7 * * *` correspond à 07:00 UTC, soit 10:00 à Moscou.
- **`workflow_dispatch`** ajoute un bouton de lancement manuel dans l'interface Actions. Utile pour le débogage et les exécutions ad hoc.
- **`GITHUB_TOKEN`** — jeton intégré pour committer et pousser dans le même dépôt. Inutile de le créer séparément, GitHub le fournit automatiquement.
- **`actions/setup-python@v5`** — version de Python figée. Sans cette étape, le runner utilise l'interpréteur système dont vous ne contrôlez pas la version.
- **`git diff --cached --quiet || git commit`** — ne committe que s'il y a des changements. Aucun commit vide n'est créé, l'historique reste propre.

Pour ajouter un déclencheur sur `push` dans `main`, on ajoute un bloc séparé :

```yaml
on:
  schedule:
    - cron: '0 7 * * *'
  push:
    branches:
      - main
  workflow_dispatch: {}
```

Cela permet d'exécuter les tests de régression à chaque modification de code, et pas seulement selon le calendrier. Pour un analyste qui modifie le calcul d'une métrique, c'est une assurance : un invariant cassé bloque le build avant le merge.

## Le script de l'analyste : collecte, calcul, rapport

La partie Python reste un script ordinaire. GitHub Actions n'impose pas de structure de code — il exécute simplement ce que vous avez écrit. Les secrets du YAML arrivent comme variables d'environnement, que lit `os.getenv`.

```python
import os
import requests
import pandas as pd

BOT_TOKEN = os.getenv("BOT_TOKEN")
CHANNEL_ID = os.getenv("CHANNEL_ID")

def collect_data() -> pd.DataFrame:
    # votre parsing ici : API, base de données, scraping
    # on renvoie un DataFrame avec les métriques quotidiennes
    return pd.DataFrame({
        "date": ["2026-08-27"],
        "visits": [1240],
        "signups": [38],
        "conversion": [0.0306],
    })

def build_report(df: pd.DataFrame) -> str:
    row = df.iloc[-1]
    return (
        f"Résumé du {row['date']}\n"
        f"Visites : {row['visits']}\n"
        f"Inscriptions : {row['signups']}\n"
        f"Conversion : {row['conversion']:.1%}"
    )

def send_to_telegram(text: str) -> None:
    url = f"https://api.telegram.org/bot{BOT_TOKEN}/sendMessage"
    requests.post(url, data={
        "chat_id": CHANNEL_ID,
        "text": text,
        "parse_mode": "HTML",
    })

if __name__ == "__main__":
    df = collect_data()
    df.to_csv("parsed_data.csv", index=False, mode="a", header=False)
    send_to_telegram(build_report(df))
```

Le script reste testable localement : les variables d'environnement se chargent via `.env` et `python-dotenv`, et arrivent depuis les secrets en CI. Le débogage peut donc se faire sur votre machine, sans consommer le quota de minutes du runner.

Les dépendances sont figées dans `requirements.txt` :

```bash
pip freeze > requirements.txt
```

Le fichier entre dans le dépôt, et l'étape `python -m pip install -r requirements.txt` installe exactement les versions avec lesquelles le script fonctionnait localement. Sans cela, le runner plantera un beau matin à cause de la sortie d'une nouvelle version majeure d'une bibliothèque.

## Secrets : des jetons sans fuite

Jeton du bot Telegram, clé API, mot de passe de base de données — rien de tout cela ne doit figurer dans le code. Les secrets se stockent dans les paramètres du dépôt : **Settings → Secrets and variables → Actions → New repository secret**. Après création, la valeur n'est plus visible nulle part — seul le nom subsiste.

Dans le workflow, le secret s'injecte via `${{ secrets.TELEGRAM_TOKEN }}`, et arrive en Python par `os.getenv("BOT_TOKEN")`. Le fichier `.env` doit figurer dans `.gitignore` :

```
.env
*.csv
*.log
```

Le CSV mérite lui aussi d'être ignoré s'il est généré par le runner et commité automatiquement. Cela protège contre un commit accidentel d'un fichier local contenant des données confidentielles.

Point important : les secrets ne sont pas transmis aux dépôts forkés et ne sont pas visibles dans une pull request issue d'un fork. C'est une protection contre les fuites via PR, mais cela signifie aussi qu'un workflow dépendant d'un secret ne peut pas être pleinement exécuté depuis un fork externe.

## Cache, artefacts et déclencheurs

Quand le script est lourd — beaucoup de dépendances à installer ou un modèle à entraîner — le cache et les artefacts passent au premier plan.

**Cache des dépendances.** `actions/setup-python@v5` sait mettre en cache pip par défaut. Pour plus de précision, utilisez `actions/cache@v4` :

```yaml
- name: Cache pip
  uses: actions/cache@v4
  with:
    path: ~/.cache/pip
    key: ${{ runner.os }}-pip-${{ hashFiles('requirements.txt') }}
```

Le cache est retrouvé par une clé qui dépend du hash de `requirements.txt`. Si la liste des dépendances change, le cache est invalidé ; sinon, il est réutilisé. Sur un projet avec pandas, scikit-learn et statsmodels, le temps d'installation passe de plusieurs minutes à quelques secondes.

**Artefacts.** Le résultat d'une exécution — CSV, PNG d'un graphique, rapport HTML — peut être téléversé comme artefact :

```yaml
- name: Upload report
  uses: actions/upload-artifact@v4
  with:
    name: daily-report
    path: report.html
    retention-days: 14
```

L'artefact vit 14 jours et est accessible depuis l'interface Actions. Pratique pour le débogage : une exécution a échoué, vous ouvrez l'onglet, téléchargez le rapport et voyez exactement ce que le script avait généré avant de planter. L'offre gratuite accorde 500 Mo pour les artefacts — largement suffisant pour du HTML et du CSV.

**Déclencheurs sur push et PR.** Pour les tests de régression sur les métriques, un workflow distinct :

```yaml
name: Metrics regression tests

on:
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: '3.11'
      - run: python -m pip install -r requirements.txt
      - run: python -m pytest tests/test_metrics.py -v
```

Ce workflow ne dépend d'aucun secret et s'exécute sans problème depuis un fork. Une modification du calcul de conversion qui casse l'invariant « somme des segments = total » bloque la PR avant le merge. Plus de détails sur les tests de régression sur les invariants dans la note sur les [pipelines de données reproductibles](/posts/reproducible-data-pipelines/).

## Limites et où s'arrête l'offre gratuite

L'offre GitHub Free pour les dépôts privés : 2 000 minutes par mois et 500 Mo d'artefacts. Pour des scripts analytiques, c'est beaucoup. Mon exemple de collecte quotidienne a consommé 133 minutes en 20 jours — le quota mensuel part avec une très large marge.

Là où la limite commence réellement à se faire sentir :

- **Exécutions lourdes.** Si le script entraîne un modèle ML pendant une heure chaque jour, les 2 000 minutes s'épuisent en un mois. C'est le signe que la tâche a dépassé l'offre gratuite et qu'il faut songer à un runner dédié ou à un serveur.
- **Runners macOS.** La consommation de minutes est 10 fois supérieure à celle de Linux. Si macOS n'est pas nécessaire, prenez `ubuntu-latest`.
- **Dépôts publics.** Il n'y a pas de limites pour eux, mais les données et les secrets y seront visibles. Les pipelines analytiques restent généralement privés.
- **Durée d'un workflow.** Un job ne peut pas s'exécuter plus de 6 heures. Pour un analyste, c'est presque jamais un problème, mais cela vaut la peine de le savoir.

L'historique des exécutions et les erreurs se consultent dans l'onglet **Actions → Jobs**. Chaque étape a son propre journal, les `print` Python apparaissent dans la sortie : c'est le canal principal de débogage. Si le script a échoué, vous ouvrez l'étape en échec, lisez la traceback, corrigez le code, poussez, et le runner repart.

## En pratique

La combinaison minimale pour l'analyste : `parser.py` + `run_daily.yml` + secrets dans le dépôt + `.gitignore`. Cela suffit pour recevoir un digest quotidien sur Telegram sans ordinateur portable allumé ni développeurs. Quand s'ajoutent la génération d'un rapport HTML et l'envoi dans un canal, c'est une étape de plus dans le même workflow, pas un nouveau service.

Dans le [bot Telegram de reporting](/posts/telegram-reporting-bot/), ce pattern tourne en production : le script collecte les métriques, compose le message et l'envoie dans le chat. Dans [SQL Analytics Case Study](/projects/sql/), la même approche sert aux tests de régression sur les invariants SQL — exécutions à chaque PR, sans lancement manuel.

## Astuces

- Commencez par une seule étape planifiée par cron. Lancez un workflow avec un simple `echo` et `python --version`, vérifiez que le runner se lève. Ajoutez ensuite votre script.
- Testez le script localement. Le quota de minutes n'est pas infini, et le débogage via Actions est lent : chaque exécution coûte une à deux minutes rien que pour démarrer le runner.
- Stockez les jetons uniquement dans Secrets. Un commit avec un jeton qui a fui entraîne la révocation de la clé et l'émission d'une nouvelle, et non « un simple désagrément ».
- Journalisez l'essentiel avec `print`. Dans Actions, c'est le seul moyen de voir ce qui se passe à l'intérieur du script. `print(f"rows={len(df)}")` avant l'envoi évite un rapport vide.
- Séparez les jobs. Si le projet comporte plusieurs tâches — collecte, rapport, nettoyage des données — placez-les dans des workflows distincts. Cela permet de paralléliser l'exécution et d'isoler les pannes.
- Surveillez la consommation. L'onglet **Settings → Billing** indique combien de minutes ont été utilisées dans le mois. Les runners macOS consomment 10 fois plus de minutes que Linux.

## Conclusions

GitHub Actions pour l'analyste ne concerne pas le CI/CD au sens classique, mais l'automatisation sans budget. Le cron remplace l'ordinateur portable allumé, les secrets remplacent le `.env` sur un serveur, les artefacts remplacent les partages réseau, et les déclencheurs sur push remplacent la relecture du code à l'œil. L'offre gratuite couvre presque tout petit scénario analytique ; quand elle ne suffit plus, c'est le signe que la tâche a dépassé le stade du projet personnel.

Trois choses à faire en premier : monter un workflow minimal avec un lancement par cron, déplacer tous les jetons dans les secrets, ajouter des `print` aux étapes clés du script. Ensuite, selon les besoins : mise en cache pour les dépendances lourdes, artefacts pour les rapports, tests de régression à chaque PR. Sans file d'attente chez les développeurs et sans ordinateur portable allumé.
