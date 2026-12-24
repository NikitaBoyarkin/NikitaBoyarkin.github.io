---
title: "Première transaction : comment mesurer l'activation d'un produit fintech"
date: 2026-08-27
category: decision-log
image: /images/og/first-value-moment-activation.png
tags:
  - retention
  - activation
  - cohort-analysis
  - fintech
excerpt: "60 % des utilisateurs d'une néobanque passent le KYC et ne reviennent jamais : un compte vide, sans mouvement d'argent. Pourquoi l'activation doit se mesurer à la première transaction, et non à l'inscription — et comment TTFV prédit la rétention D7/D30."
related:
  - /projects/volta/
  - /posts/cohort-triangles-retention/
  - /posts/volta-neobank-case-study/
keywords:
  - premier moment de valeur (first value moment)
  - TTFV temps jusqu'à la première transaction
  - activation fintech
  - rétention D7
  - carte virtuelle
draft: false
---

Dans volta-banking, je considérais d'abord la fin du KYC comme l'activation. Les cohortes se comportaient étrangement : la rétention D7 des « activés » s'étalait de 8 % à 60 %, et aucune segmentation par canal n'expliquait cette dispersion. Il s'est avéré que la métrique était fausse. Dans la fintech, le KYC relève de la conformité (compliance), et non de la valeur.

La véritable activation, c'est le premier mouvement d'argent significatif sur le compte, et la différence entre « avoir passé le KYC en 5 minutes » et « avoir effectué la première transaction en 24 heures » est celle entre une rétention de 8 % et de 40 %.

## Version courte

Le First Value Moment (FVM) dans un produit fintech est l'instant où l'utilisateur obtient pour la première fois de la valeur : il effectue un achat par carte, transfère de l'argent, reçoit son salaire sur le compte. Le Time to First Value (TTFV) est le temps écoulé entre l'inscription et cet instant.

Les utilisateurs dont le TTFV est < 24 heures ont une rétention D7 de 2 à 3 fois supérieure et une rétention annuelle de 3 à 5 fois supérieure à ceux qui restent bloqués sur un compte vide. Le dépôt direct du salaire est le prédicteur le plus fort de la rétention à long terme, et une carte virtuelle instantanée fait progresser l'activation de 25 à 30 %. Cette note revient sur la manière dont j'ai cessé de mesurer l'inscription pour mesurer la transaction.

## Qu'est-ce que le First Value Moment, et pourquoi ce n'est pas le KYC

Dans les produits SaaS, l'activation est généralement liée à la première action utile : envoyer une première campagne, connecter une source de données, créer un premier tableau de bord. En fintech, l'inertie mentale est plus forte : par défaut, l'équipe considère comme « activé » celui qui a passé le KYC.

C'est une erreur de catégorie — le KYC est une porte réglementaire (regulator gate), pas un moment de valeur. Après le KYC, l'utilisateur est dans le même état qu'avant son inscription : le produit n'a encore rien fait pour lui.

Selon le cadre ProductQuant, le First Activation Event (FAE) doit répondre à quatre critères :

1. **Value delivered** — un résultat, pas un processus. Pas « KYC validé », mais « argent débité/crédité ».
2. **Happens early** — dès la première session, ou au moins au cours de la première semaine.
3. **Predicts retention** — dans les données de cohortes, un écart significatif de rétention entre ceux qui ont accompli l'événement et ceux qui ne l'ont pas accompli.
4. **Operationalizable** — l'événement peut être instrumenté et testé par A/B.

Benchmark du taux d'activation par secteur selon ProductQuant : SaaS moyen — 37,5 %, CRM — 42,6 %, IA/ML — 54,8 %, **fintech — 5,0 %**. Le plus bas de toutes les verticales. Cela ne signifie pas que les produits fintech sont mauvais — cela signifie que le secteur a historiquement mesuré la mauvaise métrique et ne voit pas l'activation réelle.

Le TTFV se calcule simplement :

```
TTFV = (Date du premier événement de valeur) − (Date d'inscription)
```

L'activation se divise en deux couches : **Time to First Value** — la valeur perçue à un stade précoce (premier achat, premier virement), et **Time to Core Value** — la formation d'une habitude prédictive de la rétention à long terme (projet de paie, prélèvement automatique des abonnements). Sans la seconde couche, la première ne donne qu'un pic ponctuel suivi de churn.

## Pourquoi l'activation est une étape distincte, et non l'entonnoir d'inscription

L'entonnoir pirate classique AARRR suppose implicitement qu'Acquisition → Activation est une seule transition. En fintech, cinq portes s'intercalent entre les deux, chacune avec son propre drop-off :

| Porte | Problème | Levier d'optimisation |
|---|---|---|
| 1. KYC Completion | Attente de 3 à 7 jours, la motivation s'évapore | Préchargement de la valeur dans l'onboarding (offres, preuve sociale) |
| 2. Card Issuance | Attendre la carte physique 2 semaines tue l'élan | Carte virtuelle instantanée / parcours UPI-first |
| 3. First Funding | Compte vide = compte fantôme | Partenariats payroll, virements instantanés |
| 4. First Spend | Barrière psychologique face à un nouveau moyen de paiement | Mécanique de cashback, rappels de paiement de factures |
| 5. Habit Formation | Une dépense ponctuelle ≠ rétention | Autopay (salaire, abonnements, loyer) |

Selon ProductGrowth, **~60 % des utilisateurs se perdent entre le KYC et la première transaction**. Si l'on ne mesure que le KYC completion, ce trou reste invisible — le tableau de bord affiche 90 % d'activation alors que 36 % des utilisateurs utilisent réellement le produit. C'est précisément pourquoi l'activation est une étape distincte, avec ses propres métriques, déclencheurs et expériences, et non « la fin de l'onboarding ».

## Métriques : TTFV, rétention D7/D30 des activés vs non activés

Le jeu de métriques de base pour l'analyse d'activation en fintech :

- **TTFV** — temps entre l'inscription et la première transaction. Mesuré en heures/jours, la distribution est fortement asymétrique (la médiane compte plus que la moyenne).
- **Activation rate (24–72 h)** — part des utilisateurs ayant effectué une première transaction dans la fenêtre.
- **Rétention D7 des activés vs non activés** — le principal sanity check vérifiant que la métrique prédit réellement la rétention.
- **Rétention D30 avec recurring funding** — séparément pour ceux qui disposent d'un autopay/salaire/abonnements.
- **ARPU au premier mois** — pour relier activation et monétisation.

Squelette SQL pour calculer le TTFV et l'écart de rétention :

```sql
WITH first_tx AS (
  SELECT
    u.user_id,
    u.registered_at,
    MIN(t.event_at) AS first_tx_at,
    EXTRACT(EPOCH FROM (MIN(t.event_at) - u.registered_at)) / 3600 AS ttfv_hours
  FROM users u
  JOIN transactions t
    ON t.user_id = u.user_id
   AND t.event_at >= u.registered_at
  GROUP BY u.user_id, u.registered_at
),
activated AS (
  SELECT user_id, ttfv_hours,
         CASE WHEN ttfv_hours <= 72 THEN 1 ELSE 0 END AS activated_72h
  FROM first_tx
),
retention AS (
  SELECT
    a.user_id,
    a.activated_72h,
    MAX(CASE WHEN e.event_at >= a.first_tx_at + INTERVAL '7 days'
              AND e.event_at <  a.first_tx_at + INTERVAL '8 days'
             THEN 1 ELSE 0 END) AS d7
  FROM activated a
  LEFT JOIN events e ON e.user_id = a.user_id
  GROUP BY a.user_id, a.activated_72h
)
SELECT
  activated_72h,
  COUNT(*)                                   AS users,
  AVG(d7)::numeric(4,3)                      AS d7_retention
FROM retention
GROUP BY activated_72h;
```

La coupe par cohortes montre : les utilisateurs avec TTFV ≤ 24 heures ont une rétention D7 de 40 à 55 %, ceux avec TTFV de 24 à 72 heures — 25 à 35 %, ceux avec TTFV > 72 heures — 8 à 15 %. L'écart de 3 à 5 fois se maintient en D30 et en rétention annuelle. C'est la confirmation empirique que la première transaction est le véritable FAE.

Benchmarks intersectoriels du TTFV (Userpilot, 2025) :

| Secteur | TTFV moyen | Objectif top-quartile |
|---|---|---|
| SaaS (général) | 1 j 12 h 23 min | < 2 heures |
| CRM & Sales | 1 j 4 h 43 min | < 2 heures |
| Fintech & Insurance | 1 j 17 h 11 min | < 1 jour |
| E-commerce | 20–40 min | < 15 min |
| Mobile Apps | 10–15 min | < 5 min |

Réduire le TTFV de 50 % apporte +200 à 300 % de rétention et +150 à 250 % de monétisation. Un TTFV < 10 minutes réduit le CAC de 40 à 60 %.

## Études de cas : ce qui fonctionne dans les néobanques réelles

### Salt Bank (Roumanie, 2024)

Plus de 100 000 inscriptions au cours de la première semaine, mais activation sous l'objectif : les utilisateurs passaient le KYC et attendaient une carte physique, sans comprendre qu'ils pouvaient payer de façon numérique. Solution : bouton « Ajouter au Wallet » directement dans l'onboarding, messages in-app centrés sur les paiements numériques juste après le KYC, campagne de 5 % de cashback le premier mois.

Résultat : **+80 % d'activation**, délai avant activation réduit de plusieurs jours à < 1 jour, +50 % des utilisateurs ont effectué un achat dans les 7 jours. L'étude de cas Amplitude illustre comment le déplacement du focus de « l'émission de carte » vers « la valeur numérique instantanée » change la métrique.

### Revolut : « la boucle de 5 minutes »

Revolut traitait la vitesse du KYC comme une fonctionnalité de croissance, et non de conformité. Leur moteur viral reposait sur la compression du temps entre l'invitation et le premier paiement à < 5 minutes. Activation précoce — 30 à 35 %, après optimisations — ~90 %.

« Bugs de croissance » du KYC : correction des problèmes de caméra/flash de nuit, accélération de la vérification. Test de parrainage en Roumanie : de 2 000 à 64 000 utilisateurs en 3 jours — la file d'attente KYC est passée de 1 à 3 minutes à 2 semaines. Leçon : les programmes de parrainage exigent du throttling et une capacité d'absorption des pics, sinon le pic viral détruit l'activation par les files d'attente.

### N26 : le coût du frottement

Analyse UX comparative : N26 exigeait **132 étapes** du téléchargement au premier paiement, contre 53 chez Revolut. Note de l'UX KYC : −1443 (la pire de l'échantillon).

Points de frottement : ressaisie de l'identifiant/mot de passe à l'intérieur du parcours KYC, absence d'indicateur de progression, commande de la carte physique à l'intérieur du KYC (non critique pour la sécurité), écrans séparés pour des questions apparentées (« US citizen ? » / « US taxes ? »), absence de pré-remplissage de l'adresse par GPS et de scan NFC du passeport.

Conclusion : un onboarding excessif tue le dropout de milieu d'entonnoir avant la première transaction — c'est-à-dire exactement la partie de l'entonnoir que l'équipe ne voit habituellement pas.

### Chime : concentrer l'effort sur le financement

Métriques d'onboarding : 4,5 minutes pour la demande, dans le top 3 du faible frottement de l'Incognia Fintech Onboarding Friction Index.

Découverte clé (étude de cas Plaid) : les utilisateurs qui connectent une banque externe via Plaid **rechargent 3,2 fois plus souvent** leur compte Chime, dépensent 5 fois plus au cours des 12 premiers mois et sont 3 fois plus souvent actifs au bout de 12 mois.

Post-onboarding : ~12 e-mails au cours des 15 premiers jours, incitations à activer la carte, à configurer l'épargne et le dépôt direct.

Chime montre que l'activation n'est pas un seul événement, mais une séquence : bank linking → funding → direct deposit → habitude.

### Qonto (néobanque B2B)

Workflows multi-étapes (agrégation de comptes) — fort drop-off. Solution : guidage IA contextuel à l'intérieur du workflow. Résultat : **TTFV réduit de 40 %**, le taux d'activation de la fonction « agrégation de comptes » est passé de 8 % à 16 %. Le cas B2B est important car en fintech d'entreprise le TTFV est plus long, mais la mécanique reste la même : une aide contextuelle aux points complexes du workflow produit un lift mesurable.

### Niyo, Fi, Jupiter (Inde) : l'échec du tableau de bord vide

Ces trois néobanques redirigent l'utilisateur après le KYC vers un tableau de bord à solde zéro avec une invite générique « Rechargez votre compte ». Niyo : positionnement fort (zero forex), mais décalage des attentes — KYC en 5 minutes, puis 5 à 7 jours d'attente de la carte.

Fi : gagne grâce au ton conversationnel et à l'aperçu de la valeur (Jars, analytique) pendant l'onboarding — engagement émotionnel avant le travail lourd. Jupiter : KYC < 2 minutes via DigiLocker, mais onboarding « clinique » — la rapidité sans attachement crée un problème aigu de première transaction.

Correctif : remplacer le « Add money » générique par des CTA spécifiques liés à l'intention (« Rechargez pour obtenir ₹250 de cashback sur votre premier achat » / « Configurez le projet de paie »).

## Hiérarchie des premières transactions

Toute première transaction ne prédit pas la rétention de la même façon. Selon MX et ProductGrowth :

| Type de transaction | Effet sur la rétention | Remarques |
|---|---|---|
| Dépôt direct / versement de salaire | Le plus élevé | Signal le plus fort de « compte principal ». Lift de rétention 3–5x. Indicateur avancé de la rétention au mois 12 (22 % → 42 % pour le top-quartile) |
| Prélèvements récurrents / Autopay | Élevé | 10–15+ transactions/mois ou factures récurrentes dans les 90 premiers jours → 2,5 fois plus de chances de rester actif au bout d'un an |
| Achat par carte | Modéré | Critique pour l'activation, mais sans financement ultérieur le churn reste élevé |
| P2P / virement externe | Faible à modéré | Utile pour le premier financement, mais souvent ponctuel |

Corrélations quantitatives (MX) : connexion au premier mois → +26 % de probabilité d'activité numérique un an plus tard ; connexion 4+ jours au premier mois → +550 % ; virement mobile au premier mois → +195 %. Configuration du dépôt direct → +76 % ; agrégation de comptes externes → +48 % ; paiement numérique de factures → 80 % de churn en moins.

D'où la règle pratique : la première transaction comme métrique d'activation exige une **typologie**. Un achat par carte active, mais ne retient pas. Le projet de paie et l'autopay retiennent. Une métrique « première transaction » sans distinction de type masque le véritable levier.

## La fenêtre de 72 heures et les déclencheurs

~77 % des utilisateurs d'applications mobiles sont perdus au 3e jour (benchmark intersectoriel). Un utilisateur sans financement ni transaction au Day 3 est en zone de risque sévère de churn. Règle des 48 heures : une incitation au financement ou à une micro-transaction dans les 48 heures augmente fortement l'adhésion à long terme.

Tactiques de déclenchement par fenêtre :

| Fenêtre | Tactique | Effet |
|---|---|---|
| 0–24 h | Carte virtuelle instantanée + push « La carte est prête — cashback sur le premier achat » | +25 à 30 % d'activation ; taux d'ouverture 35 à 45 %, CTR 10 à 15 % |
| 0–48 h | Cashback avec barre de progression | Le premier cashback doit être atteignable en 1 à 2 transactions |
| 0–72 h | Versement de salaire — invite contextuelle à la réception de la paie | Lift de rétention 3–5x |
| Day 3–7 | Mécanisme de parrainage lié au premier paiement, et non à l'inscription | +10 % au taux de parrainage |
| Day 7–14 | Configuration de l'autopay (abonnements, loyer, factures) | Ancrage au cycle de paie |

Deux nuances importantes. Premièrement, le parrainage doit se déclencher sur un événement direct — Chime a fait du parrainage le premier moteur d'acquisition, mais le bonus se déclenchait sur le dépôt direct du filleul, et non sur le téléchargement. Deuxièmement, le cashback « gagné » fonctionne mieux que le cashback « offert » : un cashback que l'utilisateur « gagne » par une transaction est perçu comme son propre mérite et le lie plus fortement au produit qu'un simple bonus offert.

## Comment calculer et interpréter en pratique

Le projet Volta m'a appris trois choses que je transposerais dans toute analyse d'activation fintech :

1. **Trouver d'abord le FAE dans les données, puis mesurer.** Segment retained (actif au 90e jour, multi-sessions après le 7e jour) vs churned (présent, puis disparu après le 14e jour). Comparer les actions de la première semaine. Choisir l'événement que les utilisateurs retained accomplissent nettement plus souvent. Vérifier le biais de sélection et l'accessibilité expérimentale — si un événement ne corrèle avec la rétention que parce que seuls les « bons » utilisateurs venant d'un canal long l'accomplissent, ce n'est pas un FAE, mais un artefact.

2. **Mesurer la distribution du TTFV, et non la moyenne.** La moyenne est inutile en fintech — une queue lourde d'utilisateurs « ont ouvert un compte et sont revenus trois mois plus tard » la tire vers le haut. La médiane et les percentiles (p25, p50, p75, p90) donnent une image juste. Le graphique adapté : ECDF du TTFV avec lignes verticales à 24 h / 72 h.

3. **La coupe par cohortes active vs inactive en D7 et D30 est un sanity check obligatoire.** S'il n'y a pas d'écart de rétention, la métrique d'activation est fausse. S'il y a un écart, mais uniquement en D7, et qu'il se résorbe en D30, c'est de la première valeur sans valeur centrale : il faut chercher un second événement (autopay, salaire).

Squelette Python pour valider le FAE :

```python
import pandas as pd

def fae_validation(users: pd.DataFrame, events: pd.DataFrame,
                    candidate_event: str, day_thresholds=(7, 30)) -> pd.DataFrame:
    """Vérifie si l'événement candidat prédit la rétention."""
    first_event = (
        events[events.event_name == candidate_event]
        .groupby("user_id")["event_at"].min()
        .rename("first_event_at")
    )
    users = users.join(first_event, on="user_id")
    users["activated"] = users["first_event_at"].notna()
    rows = []
    for d in day_thresholds:
        retained = (
            events[events.event_at >= users.registered_at.min() + pd.Timedelta(days=d)]
            .groupby("user_id").size().rename(f"active_d{d}")
        )
        users = users.join(retained, on="user_id")
        users[f"active_d{d}"] = users[f"active_d{d}"].fillna(0).gt(0).astype(int)
        pivot = users.groupby("activated")[f"active_d{d}"].mean()
        rows.append({
            "day": d,
            "retention_activated": pivot.get(True, 0),
            "retention_not_activated": pivot.get(False, 0),
            "lift": pivot.get(True, 0) / max(pivot.get(False, 0), 1e-6),
        })
    return pd.DataFrame(rows)
```

Un lift > 2 en D7 et > 3 en D30 constitue un seuil raisonnable pour reconnaître un événement comme FAE valide.

## Conclusions

- **Mesurer l'activation à la première transaction, et non au KYC.** Le benchmark fintech du taux d'activation par KYC est d'environ ~100 %, contre 5 % pour le véritable FAE. Un écart de 20 fois — c'est là que se trouve la marge de progression.
- **Réduire le TTFV à < 24 heures.** Salt Bank a réduit le délai avant activation de plusieurs jours à < 1 jour et gagné +80 % d'activation. Une carte virtuelle instantanée apporte seule +25 à 30 %.
- **Viser le dépôt direct.** Le versement de salaire est le prédicteur le plus fort de la rétention au mois 12 (lift 3–5x). Une invite contextuelle à la réception de la paie (« La paie est arrivée — configurez l'autopay pour le loyer ») fonctionne mieux qu'un CTA générique.
- **Déclencher dans la fenêtre de 72 heures.** Un utilisateur sans transaction au Day 3 est presque perdu. Un push vers le financement ou une micro-transaction dans les 48 premières heures apporte l'essentiel du lift.
- **Typer la première transaction.** Un achat par carte active, mais ne retient pas. Le projet de paie et l'autopay retiennent. Une métrique « première transaction » sans distinction de type masque le véritable levier.
- **Remplacer les CTA génériques par des CTA liés à l'intention.** « Ajoutez X pour obtenir Y de cashback » / « Configurez le projet de paie pour ce mois » / « Connectez un compte externe » — la précision bat le « Rechargez votre compte » générique sur tous les segments.
