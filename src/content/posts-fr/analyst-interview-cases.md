---
title: "Études de cas d'entretien : comment diagnostiquer une baisse de métrique"
date: 2026-08-27
category: decision-log
image: /images/og/analyst-interview-cases.png
tags:
  - career
  - interview
  - sql
  - case-study
excerpt: "En entretien, on donne à l'analyste une baisse de métrique et deux heures pour poser un diagnostic. Je décompose deux cas — fintech et marketplace — et j'en tire un modèle universel : de la clarification du contexte au plan de rétablissement avec signaux d'arrêt."
related:
  - /posts/data-analyst-portfolio-checklist/
  - /posts/product-analyst-collaboration/
  - /posts/analyst-proactivity/
  - /projects/gmv-drop-rca/
keywords:
  - études de cas entretien analyste
  - diagnostic de baisse de métrique
  - études de cas produit
draft: false
---

## Version courte

L'étude de cas opérationnelle en entretien est le format le plus fréquent pour un poste d'analyste produit ou d'analyste crédit :

- on vous donne une baisse de métrique,
- des tables
- et deux heures pour établir un diagnostic.

Une bonne réponse ne commence pas par du SQL — elle commence par :

- une clarification du contexte,
- le choix du primary KPI et des guardrails,
- et ce n'est qu'ensuite qu'on entre dans la segmentation et la décomposition de l'entonnoir.

> Cette note est un decision-log sur deux cas issus de la préparation aux entretiens.

Le premier est une fintech, une baisse du taux d'approbation sur un produit de crédit après une modification du scoring

> (le principal, car l'objectif de l'auteur est un poste d'analyste en banque).

Le second est une marketplace, une baisse de conversion après une release iOS (deuxième cas, illustratif).

> Des deux cas se dégage un modèle de diagnostic universel que je reproduis dans tout entretien comportant une tâche opérationnelle.

## Étape 1. Clarifier le contexte et choisir les métriques

> Un candidat faible ouvre immédiatement le SQL.

> Un candidat solide consacre les dix premières minutes à clarifier, car sans cela toute requête porte sur le mauvais sujet.

**Cas fintech.**

Le manager dit : « Le taux d'approbation est passé de 45 % à 38 %, l'entreprise perd 200 clients par jour ».

La première erreur est d'accepter l'approval rate comme primary KPI.

Sur un produit de crédit, l'approbation est un proxy, pas l'objectif.

L'objectif est le profit espéré par demande : `Expected Profit per Application = (approuvés × taux d'intérêt moyen) − (défauts × pertes)`.

Tant que le candidat n'a pas reformulé le primary KPI en argent, il résout une métrique, pas un problème métier.

Les guardrails en fintech sont plus stricts qu'en e-commerce :

- default rate < 10 % (qualité du portefeuille),
- approval rate > 35 % (viabilité du business),
- et l'interdiction non négociable de refuser ceux qui ont remboursé correctement par le passé.

Sans ces contraintes, « revenir à l'ancien scoring » est une décision à l'aveugle.

**Cas marketplace.**

Le manager dit : « La conversion est passée de 8 % à 5 % après la release iOS ».

Ici le primary KPI est plus simple : Revenue per paying user sur iOS, car c'est directement de l'argent.

Mais les guardrails suivent la même logique :

- App crash rate > 2 % — rollback immédiat,
- Payment error rate > 5 % — problème chez le prestataire de paiement.

À clarifier dans les dix premières minutes :

- La baisse est-elle statistiquement significative ou est-ce du bruit ? Combien d'événements par jour ?
- La baisse ne touche-t-elle qu'une seule plateforme ou toutes ?
- Y avait-il des tests A/B parallèles au moment de la release ?
- Quelle est la fenêtre d'observation — heures, jours, semaines ? Dans un produit de crédit, les défauts se manifestent au bout de mois, en e-commerce — au bout de minutes.

## Étape 2. Segmentation pour localiser le problème

Après clarification, la première requête SQL ne porte pas sur l'entonnoir, mais sur la segmentation.

Objectif : répondre à « où exactement se situe la baisse » :

- plateforme,
- version,
- géo,
- segment d'utilisateur.

**Marketplace — segmentation par plateforme.**

La première requête compare la conversion sur iOS, Android et Web sur deux jours.

Si iOS a baissé tandis qu'Android et Web sont stables, c'est un bug spécifique à l'application, pas un problème systémique.

Si les trois ont baissé, le problème vient des composants communs :

- prestataire de paiement,
- analytique,
- données.

```sql
SELECT
  os,
  DATE(event_ts) as date,
  COUNT(DISTINCT session_id) as sessions,
  COUNT(CASE WHEN checkout_step = 'payment_success' THEN 1 END) as success,
  ROUND(100.0 * COUNT(CASE WHEN checkout_step = 'payment_success' THEN 1 END)
    / COUNT(DISTINCT session_id), 2) as cvr_pct
FROM events_checkout
WHERE DATE(event_ts) IN (CURRENT_DATE - INTERVAL 1 DAY, CURRENT_DATE)
  AND os IN ('iOS', 'Android', 'Web')
GROUP BY os, DATE(event_ts)
ORDER BY os, date DESC;
```

**Fintech — segmentation par segment d'utilisateur.**

Sur un produit de crédit, la segmentation se fait selon l'ancienneté de l'utilisateur et son revenu.

Les nouveaux utilisateurs à faible revenu sont les plus touchés — si `new_version` du scoring coupe précisément ce segment, ce n'est pas une « amélioration de la qualité du portefeuille », mais un biais systémique.

```sql
SELECT
  CASE
    WHEN DATEDIFF(YEAR, signup_date, CURRENT_DATE) < 2 THEN 'new_user'
    ELSE 'established_user'
  END as user_segment,
  CASE
    WHEN income_level < 30000 THEN 'low_income'
    WHEN income_level < 60000 THEN 'mid_income'
    ELSE 'high_income'
  END as income_bracket,
  cd.scoring_version,
  COUNT(DISTINCT cd.application_id) as applications,
  ROUND(100.0 * COUNT(CASE WHEN cd.decision = 'approved' THEN 1 END) /
    COUNT(DISTINCT cd.application_id), 2) as approval_rate,
  ROUND(AVG(cd.approved_amount), 2) as avg_approved_amount
FROM credit_decisions cd
JOIN users u ON cd.user_id = u.user_id
WHERE DATE(cd.decision_date) BETWEEN CURRENT_DATE - INTERVAL 30 DAY AND CURRENT_DATE
GROUP BY user_segment, income_bracket, scoring_version
ORDER BY scoring_version DESC, user_segment, income_bracket;
```

> Un seul principe :

- la segmentation répond à « qui précisément a été touché »,
- et non à « de combien la métrique a baissé ».

Le chiffre, nous le connaissons déjà dans l'énoncé — il nous faut une localisation.

## Étape 3. Vérification des données et du tracking

Avant d'expliquer la baisse, vérifiez qu'elle est réelle.

C'est l'étape que les candidats faibles sautent entièrement.

Vérifications habituelles :

- Le tracking des événements n'est-il pas cassé ?

  > Si le nombre d'événements a été divisé par deux à trafic égal, ce n'est pas une baisse de métrique, c'est une baisse d'analytique.

- La définition de la métrique a-t-elle changé ?
  > En fintech — le champ `decision` a-t-il changé dans les nouveaux enregistrements.
- Une expérience parallèle n'est-elle pas en train de fausser le tableau ?
  > La table `experiments` est la première à joindre.
- Un outlier sur une seule journée ne tire-t-il pas toute la période ?

> Dans le cas marketplace, les expériences parallèles sont une vérification obligatoire : si 20 % du trafic était dans un test A/B sur un nouveau design du panier, la baisse de conversion peut être un artefact de mix, pas un bug de la release.

## Étape 4. Décomposition de l'entonnoir

Après localisation, la requête suivante décompose l'entonnoir par étapes.

Objectif : trouver l'étape exacte où la conversion chute.

**Marketplace — étapes de l'entonnoir par version.**

On compare la conversion entre les étapes `cart_view → checkout_start → payment_form → payment_confirm → payment_success` avec une ventilation par `app_version`.

- Si la baisse se situe entre `checkout_start` et `payment_form` — bug dans l'UI du formulaire de paiement ;
- si elle se situe entre `payment_confirm` et `payment_success` — problème chez le prestataire de paiement.

```sql
SELECT
  app_version,
  checkout_step,
  COUNT(DISTINCT session_id) as users,
  ROUND(100.0 * COUNT(DISTINCT session_id) /
    LAG(COUNT(DISTINCT session_id)) OVER (PARTITION BY app_version
      ORDER BY CASE checkout_step
        WHEN 'cart_view' THEN 1
        WHEN 'checkout_start' THEN 2
        WHEN 'payment_form' THEN 3
        WHEN 'payment_confirm' THEN 4
        WHEN 'payment_success' THEN 5
      END), 2) as step_cvr_pct
FROM events_checkout
WHERE os = 'iOS' AND DATE(event_ts) = CURRENT_DATE
GROUP BY app_version, checkout_step
ORDER BY app_version, checkout_step;
```

**Fintech — étapes de la demande par version de scoring.**

Dans l'entonnoir de crédit, les étapes sont autres : `application → documents → scoring → sanctions → decision`.

La requête sur `application_step` et `scoring_version` montre à quelle étape `new_version` rejette les demandes.

```sql
SELECT
  application_step,
  scoring_version,
  COUNT(DISTINCT application_id) as applications,
  COUNT(CASE WHEN step_status = 'approved' THEN 1 END) as approved,
  ROUND(100.0 * COUNT(CASE WHEN step_status = 'approved' THEN 1 END) /
    COUNT(DISTINCT application_id), 2) as approval_rate
FROM loan_applications
WHERE DATE(applied_date) BETWEEN CURRENT_DATE - INTERVAL 30 DAY AND CURRENT_DATE
GROUP BY application_step, scoring_version
ORDER BY scoring_version DESC, application_step;
```

> Principe : une requête = une étape de l'entonnoir avec une ventilation par version / segment.

Si le candidat écrit une seule « grosse » requête pour tout l'entonnoir sans `LAG`, il perd la conversion entre les étapes.

## Étape 5. Hypothèses et vérification par SQL

Une fois l'étape localisée, on formule des hypothèses et on les vérifie par des requêtes.

Dans les études de cas d'entretien, les hypothèses ne sont pas une liste « de ce qui pourrait être », mais une liste « de ce que je vérifie précisément dans la requête suivante ».

**Marketplace — hypothèse sur Apple Pay.**

Si la baisse se situe à l'étape `payment_form → payment_confirm` et uniquement sur iOS, la première hypothèse est qu'une intégration de méthode de paiement précise est cassée.

La requête ci-dessous vérifie le success rate par `payment_method` et `app_version` sur iOS : si Apple Pay est à 34 % et Stripe à 98 %, le diagnostic est confirmé.

```sql
SELECT
  payment_method,
  app_version,
  COUNT(*) as attempts,
  COUNT(CASE WHEN payment_status = 'success' THEN 1 END) as success,
  ROUND(100.0 * COUNT(CASE WHEN payment_status = 'success' THEN 1 END) /
    COUNT(*), 2) as success_rate,
  ROUND(AVG(CASE WHEN payment_status = 'success' THEN amount ELSE NULL END), 2) as avg_amount,
  STRING_AGG(DISTINCT error_code, ', ') as errors
FROM payments p
JOIN events_checkout e ON p.session_id = e.session_id
WHERE DATE(p.created_at) = CURRENT_DATE
  AND e.os = 'iOS'
GROUP BY payment_method, app_version
ORDER BY success_rate ASC, attempts DESC;
```

**Fintech — hypothèse sur la cause des refus.**

Si `new_version` coupe à l'étape du scoring, on examine `reason_code`.

Si la part des refus avec le motif `insufficient_income` est passée de 15 % à 35 % tandis que les autres motifs restent stables, c'est une modification précise d'une règle, et non une conservatité générale.

```sql
SELECT
  scoring_version,
  reason_code,
  COUNT(DISTINCT application_id) as rejections,
  ROUND(100.0 * COUNT(DISTINCT application_id) /
    SUM(COUNT(DISTINCT application_id)) OVER (PARTITION BY scoring_version), 2) as pct_of_rejections
FROM credit_decisions
WHERE decision = 'rejected'
  AND DATE(decision_date) BETWEEN CURRENT_DATE - INTERVAL 30 DAY AND CURRENT_DATE
GROUP BY scoring_version, reason_code
ORDER BY scoring_version DESC, rejections DESC;
```

## Étape 6. Effet métier et qualité du portefeuille

Dans le cas fintech, cette étape est la clé.

Une baisse de l'approval de 45 % à 38 % a l'air mauvaise, mais peut être justifiée si les défauts ont baissé plus fortement que les revenus.

On calcule le net expected profit per loan : revenu d'intérêts moins pertes sur défauts.

```sql
SELECT
  cd.scoring_version,
  COUNT(DISTINCT cd.application_id) as approved,
  ROUND(AVG(cd.interest_rate), 2) as avg_interest_rate,
  ROUND(AVG(cd.approved_amount), 0) as avg_loan_amount,
  ROUND(SUM(cd.approved_amount * cd.interest_rate / 100) / COUNT(*), 2) as avg_annual_interest_income,
  ROUND(SUM(d.loss_amount) / COUNT(DISTINCT cd.application_id), 2) as avg_loss_per_loan,
  ROUND(
    SUM(cd.approved_amount * cd.interest_rate / 100) / COUNT(*) -
    SUM(d.loss_amount) / COUNT(DISTINCT cd.application_id), 2
  ) as net_expected_profit_per_loan
FROM credit_decisions cd
LEFT JOIN defaults d ON cd.application_id = d.application_id
WHERE DATE(cd.decision_date) BETWEEN CURRENT_DATE - INTERVAL 90 DAY AND CURRENT_DATE - INTERVAL 30 DAY
  AND cd.decision = 'approved'
GROUP BY cd.scoring_version
ORDER BY cd.scoring_version DESC;
```

Dans le cas marketplace, l'effet métier se calcule plus simplement : panier moyen × part du trafic iOS × baisse de conversion × nombre de sessions.

Avec un panier moyen de $50, 40 % de trafic iOS et 100k sessions par jour, la perte est de $58–100k sur 24 heures.

C'est cette estimation qui justifie un rollback immédiat.

## Étape 7. Plan de rétablissement avec signaux d'arrêt

Un candidat solide ne se contente pas de « trouver le problème » — il propose un plan avec des critères d'arrêt.

Sans signaux d'arrêt, un plan n'est qu'un vœu.

**Fintech — stratégie hybride sur 3 mois.**

Ne pas revenir entièrement à l'ancien scoring, mais tester un hybride :

- pour les nouveaux utilisateurs à faible revenu — `old_version`,
- pour les autres — `new_version`.

Pilote sur 50 % du trafic, suivi de l'approval et du default rate à 30 jours.

Signal d'arrêt : default rate > 10 % dans une cohorte quelle qu'elle soit — rollback.

**Marketplace — rollback immédiat + canary.**

On restaure l'ancienne version iOS, pendant que les ingénieurs examinent le diff du flux de paiement.

Après le correctif — canary :

- 5 % du trafic pendant 2 heures,
- puis 25 %,
- puis 100 %.

Critères stop/go :

- Apple Pay success rate ≥ 95 % et iOS CVR ≥ 7.5 % — go ;
- delta > 10 % en une heure — stop.

## Étape 8. Red flags en entretien

En entretien, on met la pression — on vérifie si le candidat tient le choc.

Deux pressions typiques et les réponses solides.

**Pression « ça pourrait être un facteur externe ».**

Dans la marketplace : « Peut-être que la passerelle Apple Pay était en panne : rollback ou pas, la conversion chutera quand même ».

- Réponse faible

> « on va regarder les logs ».

- Réponse solide

> « si la passerelle avait été en panne, la baisse serait aussi visible sur Android/Web.
>
> Le taux de succès y est de 98 %.
>
> C'est un bug propre à l'application, on le vérifie par un test d'intégration sur 100 paiements ».

Principe : un facteur externe frappe uniformément toutes les plateformes, un bug spécifique à l'app n'en touche qu'une.

**Pression « on a fait un rollback, mais comment s'assurer que ça ne se reproduise pas ».**

> Faible — « on sera plus attentifs ».

> Solide — « canary 5 % → 25 % → 100 % avec supervision, tests de régression automatiques sur 500 paiements couvrant tous les modes, alerte temps réel sur le success_rate par prestataire, post-mortem sur la raison pour laquelle QA n'a pas attrapé le bug ».

Principe : un processus, pas une intention.

**Pression fintech : « la nouvelle version est la bonne et approuver davantage est dangereux ».**

Une réponse solide examine l'économie.

Si `new_version` coûte moins cher en défauts (6 % contre 8 %), mais qu'on perd sur le volume et que le net profit baisse, c'est une mauvaise affaire.

Hybride :

- pour les catégories où `new_version` améliore le résultat — l'utiliser,
- pour les autres — garder l'ancienne.

## Comment s'exprimer en entretien

Quelques règles pratiques qui distinguent une réponse solide d'une réponse moyenne.

> Dites à voix haute ce que vous vérifiez.

« Je vérifie maintenant l'hypothèse que la baisse ne touche qu'iOS » — c'est banal, mais l'intervieweur suit votre raisonnement.

Un candidat silencieux qui écrit les bonnes requêtes perd face à un candidat bavard qui écrit les mêmes requêtes.

> Nommez les métriques précisément.

- Pas « conversion », mais « CVR de `checkout_start` vers `payment_form` ».
- Pas « revenu », mais « net expected profit per loan ».

La précision du langage = la précision de la pensée.

Séparez primary KPI et guardrails.

- Primary — ce qu'on optimise,
- guardrails — ce qu'on ne casse pas.

En fintech, l'approval est un guardrail, pas le primary.

Dans la marketplace, le crash rate est un guardrail, le primary est le revenue.

Proposez toujours un plan, pas seulement un diagnostic.

Une cause trouvée sans plan de rétablissement fait la moitié de la réponse.

Un plan sans signaux d'arrêt en fait un quart.

## Conclusions

> **Clarifier avant le SQL.**

- Les dix premières minutes servent à clarifier le contexte, choisir le primary KPI et les guardrails.
- Sans cela, toute requête porte sur le mauvais sujet.

> **La segmentation localise, la décomposition précise.**

- Première requête — segmentation (plateforme / version / segment),
- deuxième — décomposition de l'entonnoir par étapes.

Une requête = une étape de l'entonnoir avec une ventilation par version.

> **Vérifiez les données avant d'expliquer.**

- La baisse peut être un artefact de tracking, d'un changement de définition ou d'une expérience parallèle.
- Avant d'expliquer — confirmez que la baisse est réelle.

> **Effet métier en argent, pas en pourcentages.**

- En fintech — net expected profit per loan ; dans la marketplace — estimation des pertes sur 24 heures.
- Les pourcentages ne justifient pas un rollback, l'argent si.

> **Plan avec signaux d'arrêt.**

Pas « on revient en arrière et on regarde », mais des critères stop/go concrets, un horizon d'observation et un seuil d'escalade.

En fintech — stratégie hybride avec seuil sur le default rate ; dans la marketplace — canary avec seuil sur le success rate.

> **Les red flags relèvent du processus, pas de l'intention.**

« On sera plus attentifs » — réponse faible.

« Canary + tests de régression + alerte temps réel + post-mortem » — réponse solide.

L'intervieweur vérifie si vous savez construire un processus, pas si vous savez promettre.
