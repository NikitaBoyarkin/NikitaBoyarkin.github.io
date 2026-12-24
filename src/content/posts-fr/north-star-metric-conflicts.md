---
title: "North Star et conflits de métriques : pourquoi une seule métrique casse le produit"
date: 2026-08-27
category: framework
image: /images/og/north-star-metric-conflicts.png
tags:
  - metric-design
  - north-star
  - metrics
  - goodhart
excerpt: "La North Star Metric concentre l'équipe sur une seule métrique de valeur, mais sans guardrails ni arbre de métriques, elle provoque elle-même des conflits qui cassent le produit. Analyse à partir des cas réels de Bing, Yandex et de B2B SaaS."
related:
  - /posts/dashboards-that-dont-lie/
  - /posts/cohort-retention-guide/
  - /projects/posthog/
  - /glossary/north-star-metric/
  - /glossary/guardrail-metric/
keywords:
  - north star metric
  - arbre de métriques
  - loi de Goodhart
  - conflit de métriques
  - métriques guardrail
draft: false
---

## Version courte

La North Star Metric (NSM) est une seule métrique qui reflète le mieux la valeur du produit pour l'utilisateur et prédit la croissance à long terme. Autour d'elle se construit un arbre de métriques : input → output → business result, tandis que les guardrails protègent le système contre l'optimisation locale.

Sans cette structure, la NSM devient une roulette : les équipes optimisent un chiffre et le produit se dégrade. La loi de Goodhart — « lorsqu'une métrique devient un objectif, elle cesse d'être une bonne métrique » — n'est pas une théorie, mais une pratique documentée chez Bing, Yandex et des dizaines de B2B SaaS.

## Un système de métriques, pas un seul chiffre

La North Star Metric est une boussole, non un dictateur. Elle ne fonctionne qu'en lien avec trois niveaux :

| Niveau | Ce que l'on mesure | Exemple |
|--------|-------------------|---------|
| **Business Result** | Résultat final de l'entreprise | Revenue, Retention, LTV |
| **Output (NSM)** | Action clé porteuse de valeur | Transactions conclues par mois |
| **Input** | Déclencheurs menant à la NSM | Première recherche, activation d'une fonctionnalité |

Les métriques input sont des leading indicators : elles bougent avant la NSM et le revenue. Si vous ne regardez que la NSM, vous apprenez le problème quand il est déjà trop tard. Si vous ne regardez que les input, vous ne savez pas si le signal est arrivé jusqu'à l'argent. L'arbre de métriques relie les deux extrémités par la causalité, non par la corrélation.

Exemples de NSM pour différents produits :

| Produit | North Star Metric | Pourquoi elle convient |
|---------|-------------------|------------------------|
| Éditeur SaaS | Documents collaboratifs par mois | Reflète l'engagement des équipes |
| Streaming | Heures de visionnage du contenu clé | Lié à la rétention et aux abonnements |
| Marketplace | Transactions conclues | L'acheteur et le vendeur ont tous deux reçu de la valeur |

On choisit la NSM à partir des entonnoirs, de l'event tracking, de l'analyse de corrélation et de tests A/B. La corrélation avec la retention est une condition nécessaire mais non suffisante. Sans vérification de la causalité, la métrique devient une superstition.

### NSM vs OMTM

| Critère | North Star Metric | One Metric That Matters |
|---------|-------------------|-------------------------|
| Horizon | Long terme, stable | Court terme, change selon la phase |
| Rôle | Boussole commune de l'entreprise | Priorité du trimestre / sprint |
| Lien avec le business | Valeur + croissance | Levier concret à l'instant présent |

La NSM n'annule pas l'OMTM. Ce sont deux outils distincts : la NSM fixe la direction pour des années, l'OMTM concentre le trimestre. Les confondre revient soit à perdre le focus long terme, soit à vouloir faire avancer toute l'entreprise avec une seule métrique.

## Les guardrails — l'armure de la NSM

Les guardrail metrics protègent la NSM contre l'optimisation locale. Elles signalent quand l'amélioration d'un indicateur en nuit un autre. Guardrails typiques :

- Temps nécessaire à la tâche
- NPS / score de satisfaction
- Contacts avec le support
- Qualité de l'audience, marge
- Retention par cohortes

La règle est simple : on optimise la NSM, mais les guardrails ne passent pas sous le seuil. Si le revenue augmente alors que le churn grimpe, ce n'est pas de la croissance — c'est un transfert d'argent du futur vers le présent.

## Comment Goodhart casse les métriques

Loi de Goodhart : « lorsqu'une métrique devient un objectif, elle cesse d'être une bonne métrique ». Le mécanisme est simple : dès lors que le KPI et les bonus dépendent de la métrique, l'équipe cherche à la maximiser sans nécessairement améliorer le produit. C'est la mesure qui est optimisée, non la valeur.

Dans les produits, cela se manifeste ainsi : une métrique intermédiaire progresse, la valeur utilisateur stagne ou chute. Les tests A/B gagnent sur la primary metric, tandis que les retours qualitatifs disent que l'expérience s'est dégradée. Sans guardrails ni signaux qualitatifs, on s'en aperçoit des mois plus tard — quand la retention ou le revenue s'effondre.

## Cas réels de conflits de métriques

Suivent des cas documentés où l'optimisation d'une métrique en a cassé une autre. Je les utilise dans mon travail comme rappel : « quel guardrail avons-nous oublié ? »

### Bing : Queries per User, une fausse North Star

Microsoft Bing a choisi « le nombre de requêtes par utilisateur » comme North Star pour lutter contre Google. Les équipes ont lancé des fonctionnalités qui poussaient les utilisateurs à formuler davantage de requêtes pour trouver la même réponse : résultats repoussés vers le bas, davantage de blocs « requêtes similaires », clics intermédiaires superflus. Les tests A/B gagnaient sur la primary metric.

Conflit : les utilisateurs cherchaient plus, mais trouvaient la réponse plus lentement. Les retours qualitatifs montraient une insatisfaction croissante. La métrique incitait à dégrader l'UX — un Goodhart classique.

Retournement : l'équipe est passée à la minimisation des queries per session et à la maximisation des sessions per user. L'idée : un utilisateur satisfait revient souvent et repart vite, parce qu'il trouve immédiatement sa réponse. La North Star est restée (la croissance de l'engagement), mais la forme de la métrique est passée de « plus de requêtes » à « réponse rapide ».

Leçon : la forme de la NSM détermine la direction de l'optimisation. « Plus de requêtes » et « réponse rapide » sont deux objectifs différents, même si les deux parlent d'engagement.

### Yandex : copies hors ligne de pages dans le navigateur mobile

La fonctionnalité enregistrait n'importe quelle page sur l'appareil : à la visite suivante, elle se chargeait instantanément et conservait la position de défilement. À première vue, un pur bénéfice.

- L'action utile progressait : les utilisateurs ouvraient davantage d'onglets.
- Le total des navigations vers les sites pouvait baisser — auparavant, certaines pages étaient parfois ouvertes deux fois.
- Les vues hors ligne ne génèrent pas d'impressions publicitaires, ce qui pénalise l'écosystème.

Conflit : la métrique « onglets ouverts » augmentait, la métrique « impressions publicitaires » baissait. L'équipe optimisait l'UX mais frappait le modèle économique.

Leçon : une métrique UX sans lien avec le revenue ne donne que la moitié de l'image. Le guardrail aurait dû être le revenue per session.

### Yandex : page promotionnelle du navigateur — micro vs macroconversion

L'optimisation du clic « Télécharger » affichait une hausse. Mais :

- La microconversion « clic sur le téléchargement » augmente.
- La macroconversion « installation » n'est pas garantie — on télécharge, mais on n'installe pas.
- Au-dessus : l'usage et le retour — on installe, mais on n'utilise pas.

L'équipe a pris comme proxy une métrique de plus haut niveau — le total des navigations vers les sites depuis le navigateur. Cela a déplacé le focus de « téléchargé » vers « utilisé ».

Leçon : optimiser l'étage bas de l'entonnoir sans lien avec l'étage haut, c'est acheter des visiteurs coûteux qui partent après la première page.

### Yandex : fonds d'écran pour la page de démarrage

On comptait le nombre de changements de fond d'écran par jour comme proxy de l'engagement. Il s'est avéré que les utilisateurs changeaient un fond qui ne leur plaisait pas. La métrique montait, aucune valeur n'était créée.

L'équipe a tenté de suivre les préférences exactes, s'est enlisée dans un dédale inextricable et est revenue à la retention — un signal lent, mais honnête. Décision : si la retention reste flat après la sortie, la fonctionnalité est supprimée.

Leçon : une « simple » métrique proxy récompense souvent un comportement différent de celui que vous vouliez mesurer. Mieux vaut un signal honnête et lent qu'un signal rapide et faux.

### Yandex Browser : widgets Dzen sur la page de démarrage

On a ajouté des widgets d'actualités et de météo directement dans le navigateur.

- La retention du navigateur et les navigations vers les sites à l'intérieur du navigateur ont augmenté.
- Les utilisateurs ont cessé de venir sur la page d'accueil de Yandex pour ce même contenu.
- Sur la page d'accueil se trouvent d'autres fonctionnalités (alertes d'urgences, responsabilité sociale) qui ont souffert.

L'équipe du navigateur a « mangé » les métriques d'un produit voisin. Solution : les widgets ont renvoyé vers la page d'accueil de Yandex au lieu d'afficher le contenu dans le navigateur.

Leçon : dans un écosystème de produits, la métrique d'une équipe peut cannibaliser celle d'une autre. Un guardrail ne se limite pas à l'intérieur d'un produit : il s'applique aussi entre produits de l'entreprise.

### Amoeba : $120M ARR B2B SaaS — acquisition vs retention

Trimestre de croissance record : le CAC a baissé de 15 %, les leads ont augmenté de 30 %, la conversion MQL→SQL est stable, nouveaux logos +22 %. L'équipe optimisait l'entonnoir.

Six mois plus tard :

- Le NRR est tombé de 118 % à 104 % pour ces cohortes.
- Le churn à 90 jours est passé de 6 % à 11 % (en particulier depuis le paid social).
- Le time-to-first-expansion a augmenté de 40 %.
- L'engagement produit a chuté de 18 %.

Cause : l'optimisation de la conversion et d'un CAC bas a attiré des clients low-fit. Le produit n'a pas changé — c'est la qualité de l'audience qui a changé. Dégât : $2.3M en ARR at-risk, CAC payback passé de 18 à 26+ mois.

Leçon : des métriques d'acquisition sans guardrail de retention sont un luxe que seul un produit au LTV infini peut s'offrir. En réalité, les clients low-fit détruisent l'unit economics.

### Fortune 150 Energy Company : une refonte UX a tué l'enrollment

L'équipe a lancé une refonte de la page d'accueil : page raccourcie de 40 %, messaging de marque, fenêtre modale au lieu d'une page dédiée à la recherche d'offres, navigation simplifiée. La métrique principale — l'initiation de la recherche d'offres — est restée flat.

21 jours après le déploiement complet, on a découvert une baisse à deux chiffres des inscriptions finalisées (enrollment).

Pourquoi : la modale a supprimé le « seuil d'engagement ». Le passage sur une page distincte était un signal « j'ai commencé la tâche », alors que la modale était perçue comme une pop-up facile à fermer. En bref, une « amélioration UX » a tué la macroconversion.

Leçon : un résultat flat sur la primary metric ne veut pas dire flat partout. Si l'on ne regarde pas les métriques en aval, on peut célébrer une refonte réussie pendant que les inscriptions s'effondrent.

## Conflit de définitions, non de chiffres

Parfois, un conflit de métriques est un conflit de définitions. Des équipes différentes regardent « la même chose » et voient des choses différentes.

### $5M Single Source of Truth → 17 Sources of Lies

L'entreprise a dépensé $5M en data warehouse, data lake, lakehouse, MDM et data mesh. À la question du board « combien avons-nous de clients », quatre équipes ont donné quatre réponses :

| Équipe | Clients | Source | Définition |
|--------|---------|--------|------------|
| Finance | 42 573 | Data warehouse | Recognized revenue |
| Sales | 38 912 | CRM | Signed contracts |
| Product | 51 246 | Lakehouse | Ceux qui se sont connectés |
| Marketing | 67 892 | CDP | Abonnés email |

Origine du problème : chaque équipe définissait « client », « revenu » et « utilisateur actif » à sa manière. Tenter d'imposer une définition unique n'a fait que multiplier le conflit.

### InfluxData : 10 minutes de réconciliation à chaque réunion

Les données étaient éparpillées entre PostgreSQL (produit), Marketo (marketing), Salesforce (CRM), Domo (BI) et Google Analytics (web). Marketing et ventes regardaient le même métier et voyaient des chiffres différents. Les 10 premières minutes des réunions de direction passaient à réconcilier les tableaux de bord au lieu de discuter de la croissance.

### Que faire

Dans son essai *The Single Source of Truth Illusion*, Sergey Gromov soutient que le problème n'est pas technique, mais sémantique. Le revenue pour le produit, c'est $1000 au moment du paiement. Pour les finances, c'est $83/mois selon l'échéancier de reconnaissance du revenu. Les deux chiffres sont corrects dans leur contexte.

Conclusion de Gromov : il ne faut pas « une seule version de la vérité », mais **un système qui explique chaque version de la vérité** — des métriques gouvernées, documentées, contextualisées. L'analyste ne choisit pas quelle équipe a « raison » : il réconcilie les définitions et rend l'écart explicite.

## Comment concevoir des guardrails

Un guardrail n'est pas « une métrique de plus », c'est une contrainte. Quelques règles pratiques :

1. **Un guardrail par menace.** Si la NSM peut être « gonflée » en dégradant la qualité — guardrail sur la qualité. Si par cannibalisation d'un produit voisin — guardrail sur la métrique du voisin. Si par une audience de faible qualité — guardrail sur la retention/quality.
2. **Un seuil, pas une tendance.** « Churn pas au-dessus de 5 % » fonctionne mieux que « le churn ne doit pas augmenter ». Un seuil donne un signal de déclenchement explicite.
3. **Le guardrail est lié à la NSM par causalité, non par corrélation.** S'il n'y a pas de mécanisme entre les deux, le guardrail n'est que du bruit.
4. **Le guardrail se mesure sur la même cohorte que la NSM.** Comparer la NSM de ce trimestre au churn du passé est un piège de lag.
5. **Les signaux qualitatifs sont aussi des guardrails.** NPS, contacts avec le support, session replay captent ce que les chiffres ne voient pas immédiatement.

## Équilibrage des métriques

Lorsque la NSM et un guardrail s'opposent, l'équipe tranche explicitement, non « par défaut ». Format :

- Fixer la NSM et les guardrails avec leurs seuils avant de lancer l'expérience.
- Décrire la règle de décision : « hausse de la NSM + guardrail dans le seuil → on déploie ; hausse de la NSM + guardrail violé → on discute du trade-off ».
- Journaliser les décisions : pourquoi on a accepté une hausse au prix d'une baisse du NPS de 2 pp. Sans cela, dans six mois, on ne se souviendra plus pourquoi la métrique a bougé.

## Conclusions

- **Une NSM sans arbre de métriques est un chiffre sans leviers.** Les métriques input donnent ce que l'on peut actionner aujourd'hui ; output et business result montrent où cela mènera demain.
- **Le guardrail fait partie intégrante du système, ce n'est pas une option.** Sans guardrails, Goodhart ne se déclenche pas immédiatement, mais toujours. Mieux vaut poser la contrainte avant le lancement que gérer les conséquences six mois plus tard.
- **La forme de la NSM détermine la direction de l'optimisation.** Bing l'a montré : « plus de requêtes » et « réponse rapide » sont deux objectifs différents. Choisissez une métrique qui récompense la valeur, non l'activité pour l'activité.
- **Une microconversion sans macro ne donne que la moitié de l'image.** La hausse des clics « Télécharger » sans hausse des installations est du bruit, non une victoire. Reliez explicitement les étages de l'entonnoir.
- **Un conflit de métriques dans un écosystème est un conflit entre équipes.** Les widgets du navigateur cannibalisant la page d'accueil de Yandex en sont un exemple : la métrique d'une équipe en a « mangé » une autre. Le guardrail doit être inter-produits.
- **Une source unique de vérité est une illusion si les définitions ne sont pas alignées.** L'analyste commence par réconcilier les définitions, non par choisir le « bon » tableau de bord. L'objectif est un système qui explique chaque version de la vérité, non qui en impose une seule.
