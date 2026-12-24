---
title: "Automatiser les rapports hebdomadaires avec un bot Telegram"
date: 2025-05-08
category: decision-log
image: /images/og/telegram-reporting-bot.png
tags:
  - automation
  - telegram
  - reporting
  - python
  - article
excerpt: "Les rapports hebdomadaires semblent une petite tâche, mais avalent des heures. Comment déplacer la routine des diapositives vers un bot Telegram planifié, ce que cela a donné et les leçons tirées d'un an et demi d'exploitation."
updated: 2026-08-25
related:
  - /projects/bot/
  - /posts/rfm-segmentation-practical/
  - /posts/cohort-retention-guide/
  - /posts/bayesian-ab-testing/
keywords:
  - rapports bot Telegram
  - automatisation des rapports Python
  - rapport planifié bot Telegram
draft: false
---

La rédaction des rapports hebdomadaires fait partie de ces tâches qui paraissent mineures mais avalent des heures. Chaque lundi, quelqu'un extrait des chiffres de SQL, copie des captures d'écran, rédige un résumé et le publie dans un canal. Nous avons décidé d'automatiser cela avec un bot Telegram. Ceci est un decision-log : ce qui a marché, ce qui n'a pas marché.

## Version courte

Ce billet est un decision-log sur la façon dont les rapports hebdomadaires sont passés d'une routine manuelle à un bot Telegram qui collecte les métriques et les diffuse selon un planning. On y décrit le pipeline minimal (SQL → schedule → telebot → canal), le formatage du message selon les limites de Telegram et les leçons d'exploitation.

Le lecteur repart avec une ossature de bot prête à l'emploi et une idée claire de quand l'automatisation d'un tel rapport est justifiée — et de quand elle ne l'est pas.

## Le problème des rapports manuels

La rédaction manuelle des rapports a des coûts cachés :

- Dépend d'une seule personne — partie en congé, il n'y a plus de rapport.
- Arrive de façon irrégulière — tantôt à 9:00, tantôt après le déjeuner.
- Le format dérive avec le temps — un tableau, puis du texte, puis une capture d'écran.
- Les gens recopient des chiffres au lieu de les interpréter.

Le vrai coût n'est pas les heures, mais l'attention : l'analyste dépense sa concentration sur la mécanique au lieu d'analyser les indicateurs.

## Ce que fait le bot

Chaque lundi à 9:00, le bot :

1. Se connecte à l'entrepôt et exécute des requêtes SQL validées à l'avance.
2. Calcule les variations semaine sur semaine et année sur année.
3. Assemble un message compact avec 5 à 7 métriques clés.
4. Le publie dans le canal de l'équipe.
5. Journalise l'exécution — une panne se voit tout de suite, pas une semaine plus tard.

La commande `/report` permet à quiconque de demander manuellement une version à jour. C'est une assurance contre « publie-le tout de suite ».

<iframe src="/demos/telegram/index.html" title="Schéma du pipeline : entrepôt → SQL → formatage → Telegram API → canal" height="280" loading="lazy" style="width:100%;border:0;border-radius:10px"></iframe>

## Pourquoi Telegram

L'équipe vivait déjà dans Telegram. Y déposer le rapport a supprimé le frottement : pas de nouvel outil, pas de connexion, pas de filtres de messagerie. Le rapport se trouve là où les gens consultent déjà leurs messages. Un tableau de bord BI séparé pour un simple instantané hebdomadaire serait overkill : personne ne l'ouvrirait lundi matin.

## En pratique

Dans le projet personnel `telegram_bot` (dépôt privé — accès sur demande), j'ai assemblé le pipeline minimal : requête SQL → `schedule` → `telebot` → canal. Sans framework ni orchestrateur — une page de code. Ce n'est pas un système de production, mais une vérification du concept : Telegram suffit-il comme canal pour des instantanés opérationnels ? Oui.

### Ce qui a changé

| | Avant le bot | Après |
|---|---|---|
| **Temps le lundi** | ~40 min pour collecter + diffuser | ~3 min pour un coup d'œil rapide |
| **Régularité** | Quand l'auteur y arrivait | Toujours 09:00 |
| **Format** | Dérivait de semaine en semaine | Modèle stable |
| **Accès** | Auteur uniquement | Toute l'équipe (`/report`) |
| **Pannes** | Remarquées une semaine plus tard | Immédiatement dans le journal |

Ossature du bot :

```python
import telebot
import schedule
import time
from db import run_report_queries

bot = telebot.TeleBot(TOKEN)
CHANNEL = "@team_metrics"

def send_weekly():
    # SQL → dictionnaire de métriques avec WoW et YoY
    metrics = run_report_queries()
    text = format_report(metrics)
    try:
        bot.send_message(CHANNEL, text, parse_mode="HTML")
        log_run(status="ok")
    except Exception as e:
        # Repli : le silence est pire qu'une erreur
        bot.send_message(CHANNEL, f"⚠️ Rapport non généré : {e}")
        log_run(status="error", err=str(e))

# Lundi 09:00
schedule.every().monday.at("09:00").do(send_weekly)

@bot.message_handler(commands=["report"])
def manual(message):
    send_weekly()

while True:
    schedule.run_pending()
    time.sleep(1)
```

Le formatage du message demande lui aussi de la minutie. Telegram prend en charge les balises HTML, mais pas tout : `<b>`, `<i>`, `<code>` fonctionnent, alors que les couleurs et les tableaux ne passent pas. Modèle final :

```python
def format_report(metrics: dict) -> str:
    lines = [
        "<b>📊 Rapport hebdomadaire</b>",
        f"Période : {metrics['period']}",
        "",
    ]
    for m in metrics["items"]:
        # ▲ vert / ▼ rouge — WoW
        arrow = "🟢" if m["wow"] > 0 else "🔴"
        lines.append(
            f"{m['name']}: <b>{m['value']}</b>  "
            f"{arrow} {m['wow']:+.1%} WoW  "
            f"{m['yoy']:+.1%} YoY"
        )
    lines.append("")
    lines.append("ℹ️ /report — instantané à jour")
    return "\n".join(lines)
```

Les badges ▲▼ et les indicateurs emoji fonctionnent dans Telegram sans casser le formatage. Inutile de mettre de la couleur — il n'y en a de toute façon pas.

Ce que j'ai appris :

- **La fiabilité prime sur le format.** Un bot en panne détruit la confiance plus vite qu'un rapport laid.
- **Un repli est obligatoire.** Si la base est tombée, le bot doit le dire explicitement plutôt que se taire — le silence se découvre une semaine plus tard sous forme de « où est le rapport ? ».
- **Rester lisible d'un coup d'œil.** Un seul message avec 5 à 7 métriques bat un long document. Badges ▲▼ pour le WoW, aucune couleur nécessaire — Telegram la supprime de toute façon.
- **Journaliser chaque exécution.** Une table `report_runs(status, ts, err)` est le premier pas vers une supervision sans système de supervision.
- **Séparer le SQL du bot.** Les requêtes vivent dans un dépôt et sont relues comme du code. Le bot se contente de les appeler et de les formater.

## Conclusions

Le bot tourne depuis mi-2024. Depuis lors :

- **Pas un seul lundi manqué.** La seule panne est survenue quand l'hôte de la base est tombé ; le bot a honnêtement écrit `⚠️ Rapport non généré`, et l'équipe a appris le problème avant même que l'admin ne le remarque.
- **L'équipe a cessé d'attendre le rapport.** Il est simplement là dans le canal à 09:01. Les nouveaux membres rejoignent le canal et voient l'historique — onboarding nul.
- **Des demandes de nouvelles métriques ont apparu.** Quand le rapport a cessé d'être un problème, les gens ont commencé à réfléchir à *ce* qu'ils voulaient voir, et non à *comment* l'obtenir.

La plus grande surprise : le bot a changé non pas le processus, mais le rythme. Le lundi matin a cessé d'être « qui a fait le rapport ? » pour devenir « et les métriques, comment ça va ? ».

Quand ne pas l'utiliser :

- L'audience a besoin d'un contexte approfondi, de découpes interactives ou d'une validation formelle — un bot ne suffit pas. C'est fait pour des instantanés opérationnels, pas pour un conseil d'administration.
- Les métriques changent chaque semaine — le bot deviendra obsolète plus vite qu'il ne sera rentabilisé.
- L'équipe n'est pas sur Telegram — le canal ne s'imposera pas, et le frottement ne disparaîtra pas.
