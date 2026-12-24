---
title: Volta Neobank — analyse produit
description: "Onboarding d’une néobanque débloqué par un A/B test : +5,72 pp de conversion KYC, €208,5K sur 12 mois à 13,9× de ROI. 23 projets : entonnoir → A/B → rétention → segmentation → RAT v2."
star:
  situation: "« Volta » est une néobanque fictive qui perdait ses utilisateurs à l’onboarding : chaque équipe avait son chiffre, et aucun n’expliquait où fuyait l’argent"
  task: "Identifier l’étape critique de l’onboarding et prouver la conclusion pour qu’elle ne puisse pas être renvoyée à un échantillon arrangeant"
  action: "Une seule boucle découvrir → valider → mesurer → optimiser : entonnoir, A/B de la barre de progression KYC, cohortes, segmentation KMeans, contrôle de causalité DiD"
  result: "Correctif KYC : +5,72 pp de conversion (p < 0,0001) → €208,5K sur 12 mois à 13,9× de ROI ; rétention M3 +9,2 pp"
track: experiments
hero: images/volta.svg
ogImage: /images/og/volta-neobank-case-study.png
impact:
  - +5,72 pp de conversion KYC (Z = 5,82, p < 0,0001), €208,5K sur 12 mois (ROI 13,9×, retour en 5,6 mois)
  - +9,2 pp de rétention M3, +€282K/an de LTV incrémental
  - 4 segments d’utilisateurs issus des données, avec une stratégie de monétisation par segment
  - Réduction de variance CUPED + test AA (type I = 0,050) + correction de Bonferroni
  - "Contrôle DiD : le correctif KYC a relevé causalement la rétention M3 de +9,09 pp (IC 95 % [+6,21 ; +11,96])"
  - "RAT v2 : 5 risques d’audit chiffrés en argent — 3 confirmés, 1 réfuté par le mécanisme, 1 affiné"
  - "23 projets : 12 domaines analytiques + Market & Jobs (JTBD) + la couche de validation RAT v2 + la causalité"
proof:
  - value: "+5.72 pp"
    label: conversion KYC
    kind: measured
  - value: "€208.5K"
    label: revenu sur 12 mois
    kind: derived
  - value: "13.9×"
    label: ROI
    kind: derived
tools:
  - Python
  - pandas / NumPy
  - SciPy / Statsmodels
  - scikit-learn
  - Matplotlib / Seaborn
  - uv + ruff
github: https://github.com/NikitaBoyarkin/volta-banking
updated: 2026-12-05
bet: "La perte en KYC est une friction de formulaire, pas un manque de confiance : on part parce que le parcours est long. Si la méfiance était la cause, découper le KYC en étapes avec une barre de progression n’aurait rien changé."
insight: "Le KYC est le goulot de l’onboarding : 56,6 % de conversion par étape, le plus fort décrochage relatif. On part à cause de la longueur du formulaire, pas d’un manque de confiance."
recommendation: "Découper le KYC en étapes avec une barre de progression, et ne livrer qu’à un lift ≥ MDE de +5 pp sans SRM : +5,72 pp de conversion et 13,9× de ROI sur 12 mois."
failureBar: "Déclaré avant lancement : ne livrer qu’avec la significativité, un lift ≥ MDE de +5 pp et l’absence de SRM ; après lancement, l’effet devait tenir sur la rétention M3, sinon le correctif ne soignait que l’entonnoir."
retro: "Le pari a tenu après lancement : rétention M3 +9,09 pp (IC 95 % [+6,21 ; +11,96]), tendances préalables plates (p = 0,29–0,70), placebo ≈ 0. L’effet ne s’est pas dissous selon les cohortes, la décision est donc restée en vigueur."
demo: demos/volta/index.html
diagram: "diagrams/volta-banking.html"
diagramLabel: "Schéma d’architecture"
date: 2026-08-11
faq:
  - question: "Qu’apporte la couche RAT v2 ?"
    answer: "5 risques d’audit chiffrés en argent : l’onboarding assisté pour les 45+ ne se rentabilise pas (LTV/CAC 0,66, garde-fou ≥3), le garde-fou FX n’est atteignable qu’à l’échelle du SOM (environ €332M/mois), les offres par segment apportent +3,3…+4,2 pp, le lancement de l’ancre tient jusqu’à environ 70K, et le win-back light-touch 45+ ne se rentabilise qu’à 30–90 jours."
  - question: "Où se situe l’abandon dans l’onboarding ?"
    answer: "Le KYC est le goulot critique : le plus fort décrochage relatif (56,6 % de conversion par étape)."
  - question: "La barre de progression corrige-t-elle le problème KYC ?"
    answer: "Oui : lift de +5,72 pp (p < 0,0001), IC 95 % [+3,78 %, +7,66 %], au-dessus du MDE de +5 pp → livrer."
  - question: "L’effet a-t-il tenu ?"
    answer: "Oui : +9,2 pp de rétention M3, +€282K/an de LTV incrémental. Un contrôle DiD confirme la causalité : ATT +9,09 pp (IC 95 % [+6,21 ; +11,96])."
  - question: "Qui sont les utilisateurs, comment monétiser ?"
    answer: "4 segments (Power 12 % / Growth 24 % / Casual 32 % / Dormant 32 %) avec une stratégie par segment ; la migration vaut jusqu’à +€310K/an."
related:
  - /posts/bayesian-ab-testing/
  - /posts/user-journey-path-analysis/
  - /projects/product-ab-funnel/
children:
  - funnel
  - ab
  - retention
  - segmentation
  - churn
  - rfm
  - clv
  - attribution
  - anomalies
  - spend
  - support-churn
  - nps
  - jtbd
  - unit-economics
  - premium-upsell
  - kyc-45
  - referral
  - assisted-cac
  - fx-sourcing
  - premium-offers
  - anchor-cac
  - dormant-winback
  - causal-kyc
sources:
  - trustworthy-online-controlled-experiments
---

## La version en 30 secondes

- **Problème :** le KYC était le goulot de l’onboarding — le plus fort décrochage relatif (56,6 % de conversion par étape).
- **Correctif :** une barre de progression dans le KYC a relevé la conversion de **+5,72 pp** (p < 0,0001), au-dessus du MDE de +5 pp.
- **Argent :** impact métier modélisé **€208,5K sur 12 mois** à 13,9× de ROI (retour en 5,6 mois).
- **Rétention :** l’effet a tenu — **+9,2 pp** de rétention M3, **+€282K/an** de LTV incrémental.
- **Causalité :** un contrôle DiD confirme que le correctif *a causé* le décalage : rétention M3 **+9,09 pp** (IC 95 % [+6,21 ; +11,96]).

## Situation

« Volta » est une néobanque fictive qui perdait ses utilisateurs à l’onboarding. Le marketing voyait du trafic, le produit voyait de l’activation, le support voyait des tickets. Chaque équipe avait son chiffre — et aucun n’expliquait où fuyait l’argent. Nous sommes partis d’une seule question : **quelle étape de l’onboarding est critique ?**

La réponse a été construite par quatre projets reliés en une seule boucle **découvrir → valider → mesurer → optimiser**. Chaque projet est une pièce à conviction qui resserre le dossier. Toutes les données sont synthétiques, générées de façon déterministe (graine) et reproduites à partir du code : n’importe quelle conclusion se revérifie en relançant, sans être prise sur parole.

## Tâche

Il fallait trouver où l’onboarding perdait réellement des utilisateurs, et le prouver par des preuves plutôt que par des chiffres par équipe ; j’ai donc porté la boucle qui resserre le dossier, d’une première question à une réponse défendable.

## Actions

**Données :** générateurs synthétiques à graine (`generate_*.py`) → CSV reproductibles. Le jeu de données de l’entonnoir est versionné ; les autres se génèrent à la demande.

**Méthodologie par projet :**

1. **Entonnoir** — conversion par étape, décrochage absolu et relatif, test du χ² entre canaux. L’inscription perd le plus d’utilisateurs en absolu (2 682, 73,2 % de conversion par étape) ; KYC Complete a le plus fort décrochage relatif (56,6 % de conversion par étape). Le parrainage convertit 11,7 pp mieux que le paid social ; iOS devance Android à chaque étape (13,6 % contre 11,7 % de bout en bout).

2. **A/B (barre de progression KYC)** — calcul de taille d’échantillon, contrôle SRM (déséquilibre de répartition d’échantillon, p = 1,00), intervalle bootstrap, correction des comparaisons multiples (Bonferroni/Holm/BH), test AA sous H₀ (type I = 0,050), CUPED (θ sur le seul bras de contrôle), sensibilité au MDE (effet minimal détectable). Contrôle 55,8 % → traitement 61,5 %, **+5,72 pp**, IC 95 % [+3,78 %, +7,66 %], au-delà du MDE de +5 pp. Porte de décision : p < 0,05 ∧ lift ≥ MDE ∧ pas de SRM → livrer. 6/11 segments naïvement significatifs, 4/11 après Bonferroni.

3. **Rétention** — courbes de cohortes, test t de Welch avant/après et d de Cohen, LTV par formule (décomposition ARPU × rétention). Rétention M1 +11,8 pp de saut d’échelle, M3 +9,2 pp.

4. **Segmentation** — StandardScaler + KMeans, K choisi sur les données (coude du gain marginal, plateau de silhouette K = 2–4, effondrement à K = 5). Segments : Power 12 % / Growth 24 % / Casual 32 % / Dormant 32 %. Lorenz : 12 % des utilisateurs → 41 % du revenu ; 68 % → 92 %. Scénarios de migration : +€26K/mois (€310K/an).

5. **Causalité (DiD)** — comparaison naïve avant/après contre double différence : traité = KYC in-app, comparaison = partenaire, coupure 2024-09. DiD 2×2 et version ajustée sur covariables avec erreur type groupée par cohorte, contrôle des tendances parallèles, résultat placebo, SMD et recouvrement. ATT sur la rétention M3 +9,09 pp (IC 95 % [+6,21 ; +11,96]) ; la version naïve surestime l’activation (+6,29 pp contre +4,92 pp en DiD).

**Méthodes de la couche RAT v2 (projets 18 à 22) :** LTV par utilisateur (ARPU × marge sur coûts variables × mois de rétention) et CAC mélangé avec intervalles bootstrap, test t de Welch ancre contre 45+ ; devis de fournisseurs de liquidité et interpolation logarithmique du volume requis.

Un A/B randomisé d’offres par segment avec correction de Holm et une interaction segment × bras (DiD) ; courbes de CAC marginal par canal, allocation gloutonne du moins cher au plus cher et échelle d’équilibre. Un win-back à trois bras (auto / light-touch / humain) avec tests z et ROI pour 10K traités.

**Structure du code :** `utils/common.py` partagé (`setup()`, `print_section()`, `CONSTANTS`, `data_path()`), `fonctions + main()` — importer un module ne lance pas l’analyse. Rapports Excel via `openpyxl`.

## Plan du projet

23 sous-projets, groupés par les couches de la boucle **découvrir → valider → mesurer → optimiser**. Chaque ligne est une conclusion qui commence par le résultat, avec un lien vers son dossier.

<!-- volta-map:start -->
### Core — la boucle découvrir → valider → mesurer → optimiser

- [Analyse de l’entonnoir](funnel/) — L’entonnoir d’onboarding de la néobanque : le KYC est le goulot à 56,6 % de conversion par étape, l’inscription perd le plus en absolu (2 682). Ventilation par canal et par plateforme.
- [A/B de la barre de progression KYC](ab/) — Une barre de progression dans le KYC a relevé la conversion de +5,72 pp (Z = 5,82, p < 0,0001) face à un MDE de +5 pp. CUPED, test AA et Bonferroni protègent la conclusion ; +€208,5K sur 12 mois à 13,9× de ROI.
- [Rétention et cohortes](retention/) — Les triangles de cohortes montrent un saut après le correctif KYC : M1 +11,8 pp, M3 +9,2 pp et +€282K/an de LTV. La LTV Premium vaut 2,7× celle de Free.
- [Segmentation des utilisateurs](segmentation/) — KMeans avec K = 4 choisi sur les données : Power 12 % portent 41 % du revenu, 68 % en portent 92 %. La migration entre segments vaut jusqu’à +€310K/an.

### Extended — portefeuille élargi

- [Prévision du churn](churn/) — La forêt aléatoire ajoute +0,03 de ROC-AUC à la régression logistique ; le premier facteur de churn est le taux d’erreur d’appareil (23,7 %), pas le solde ni l’activité.
- [Analyse RFM](rfm/) — Un scoring R/F/M de 1 à 5 découpe la base en segments de cycle de vie, des Champions aux Lost ; récence et montant divergent — « fréquents mais petits » et « rares mais gros ».
- [Modélisation de la CLV](clv/) — Trois méthodes de valeur vie : historique, courbe de rétention et Gamma-Gamma. L’ordre Power > Growth > Casual > Dormant tient sur toutes les méthodes.
- [Attribution marketing](attribution/) — Attribution premier contact, dernier contact, linéaire et Shapley. Shapley (guidé par les données) réalloue le budget et place le parrainage en tête ; la conclusion résiste au choix de modèle.
- [Détection d’anomalies](anomalies/) — Isolation Forest obtient le meilleur F1 (50,4 %) en attrapant les anomalies de montant, d’heure nocturne et de fréquence. Le z-score est précis mais prudent ; la comparaison des trois détecteurs s’est faite contre la vérité terrain.
- [Analyse des dépenses](spend/) — Ventilation des dépenses par catégorie et par canal : factures (25,8 %) et voyage (20,2 %) font presque la moitié du volume, l’alimentation est la catégorie la plus fréquente.
- [Support et churn](support-churn/) — Le churn monte avec le nombre de tickets : 37,1 % à zéro contact contre 81,1 % à 3 et plus. Le support est un levier de rétention mesurable, pas seulement un centre de coût.
- [Tendances du NPS](nps/) — Le NPS mensuel reste proche de zéro ; les moteurs les plus forts sont la qualité de l’application (+30,3) et le produit (+29,4), la première source d’insatisfaction est les frais (−59,4).

### Market & Jobs — segments JTBD

- [JTBD × cohortes](jtbd/) — Les segments de « job » et les cohortes comportementales ne sont pas indépendants (χ² p < 0,001) : les Dormant se concentrent chez les nouveaux arrivants numériques 45+ (39,4 %) contre les budgets familiaux (15,1 %).
- [Économie unitaire des voyageurs](unit-economics/) — Les voyageurs perdent €0,45 par €100 d’opération de change ; l’équilibre exige de ramener le coût FX de 1,00 % à 0,55 %, sinon la perte croît avec le volume.
- [Upsell Premium](premium-upsell/) — La conversion Free→Premium se concentre sur l’ancre (17,3 %) et les chercheurs de statut (41,2 %) ; les nouveaux arrivants numériques 45+ ne convertissent qu’à 1,8 % — la promesse de valeur ne se transfère pas.
- [KYC 45+ en profondeur](kyc-45/) — A/B avec effets hétérogènes par âge : 35–44 +11,0 pp et 18–24 +5,3 pp, mais 45+ +1,4 pp (non significatif). Le parrainage (confiance) convertit le mieux les 45+ — la friction est dans la confiance, pas dans l’UX.
- [Segments de parrainage](referral/) — Entonnoir de parrainage par segment JTBD : ancre 29,6 % contre 4,8 % pour les nouveaux arrivants numériques 45+ et 8,6 % pour les familles. L’écart s’ouvre à l’acceptation, pas au KYC.

### RAT v2 — chiffrer l’audit en argent

- [CAC assisté contre LTV](assisted-cac/) — Le parcours de confiance 45+ se rentabilise-t-il : LTV/CAC 45+ = 0,66 pour un garde-fou ≥3 ; un CAC assisté de €120 coûte environ 3× le parrainage et ne se rembourse pas (retour en 50 mois).
- [Faisabilité du sourcing FX](fx-sourcing/) — Le garde-fou de 0,55 % n’est atteignable qu’à l’échelle du SOM (environ €332M/mois, 122× le volume actuel) — un démarrage à froid, pas une impossibilité. Meilleur devis : Interbank Prime à 0,745 %.
- [Offres Premium par segment](premium-offers/) — A/B : une offre par segment relève les segments en écart (+3,3 pp 45+, +4,2 pp familles, +3,8 pp voyageurs) — significatif après Holm, mais l’ancre ne bouge presque pas.
- [CAC du lancement de l’ancre à l’échelle](anchor-cac/) — LTV/CAC ≥3 ne tient que jusqu’à environ 70K utilisateurs ; au SOM, le ratio tombe à 1,76× avec un retour en 17 mois. La contrainte est la capacité des canaux bon marché, pas le budget.
- [Win-back des Dormant 45+](dormant-winback/) — Win-back à trois bras : humain +5,34 pp et light-touch +2,77 pp contre contrôle. Le light-touch se rentabilise à 30–90 j (ROI 2,54 / 1,26), le ROI humain est de 0,40 — à arrêter comme canal de masse.

### Causal — validation causale

- [Validation causale du KYC (DiD)](causal-kyc/) — Un test DiD montre que le correctif KYC a relevé causalement la rétention M3 de +9,09 pp (IC 95 % [+6,21 ; +11,96]) — tendances préalables plates, placebo ≈ 0, |SMD| max 0,157 < 0,2.
<!-- volta-map:end -->

## Preuves n°1–4

### Preuve n°1 — Entonnoir : où fuit la conversion

La première pièce est l’entonnoir d’onboarding jusqu’à la première action productive. La fuite principale se trouvait dans le **KYC**, l’étape de vérification : le plus fort décrochage relatif (56,6 % de conversion par étape). L’inscription perd davantage en absolu (2 682 utilisateurs, 73,2 % de conversion par étape), mais le KYC coûte plus cher : l’utilisateur a déjà fait la moitié du chemin et part quand même.

Hypothèse : le formulaire est trop long et il n’y a pas de confirmation intermédiaire.

→ [Analyse de l’entonnoir — dossier](funnel/)

### Preuve n°2 — A/B : le correctif fonctionne-t-il

Un instantané n’est pas une preuve : nous avons validé la conclusion de l’entonnoir comme expérience, pas comme coupe transversale. Hypothèse : découper le KYC en étapes avec une barre de progression.

Plan du test :

- **CUPED** avec « sessions avant le test » comme covariable — une partie du bruit retirée, l’échantillon inchangé
- **Test AA** avant lancement : erreur de type I = 0,050 — la méthode n’invente pas de significativité
- **Bonferroni** sur plusieurs métriques — contrôle de la multiplicité
- **Porte de décision** : ne livrer que si significativité ∧ lift ≥ MDE ∧ pas de SRM

Verdict : contrôle 55,8 % → traitement 61,5 %, **+5,72 pp**, p < 0,0001, IC 95 % [+3,78 %, +7,66 %], au-delà du MDE de +5 pp → **livrer**. À une audience réaliste, cela vaut environ **€208,5K sur 12 mois** à 13,9× de ROI (retour en 5,6 mois).

→ [Test A/B — dossier](ab/)

### Preuve n°3 — Rétention : l’effet tient-il

Livrer n’est pas la fin : nous avons vérifié l’effet sur la rétention avec des triangles de cohortes (mois d’inscription × ancienneté) au lieu d’une « moyenne sur tout le monde ». Le long de la diagonale, les cohortes avec le nouvel onboarding tiennent une **rétention M3 à +9,2 pp** par rapport aux cohortes plus anciennes → **+€282K/an de LTV incrémental**.

Le nouvel onboarding améliore à la fois la première semaine (accès plus rapide à la valeur) et le troisième mois (moins de churn après la « lune de miel »). Sans les triangles, cette conclusion se cacherait derrière la moyenne.

Un **contrôle DiD** distinct a séparé l’effet causal des tendances de fond : rétention M3 **+9,09 pp** (IC 95 % [+6,21 ; +11,96]), tendances préalables plates (p = 0,29–0,70), placebo ≈ 0, |SMD| max 0,157.

→ [Rétention et cohortes — dossier](retention/) · [Validation causale (DiD) — dossier](causal-kyc/)

### Preuve n°4 — Segmentation : qui paie

L’effet a tenu — restait la question de savoir qui sont ces utilisateurs et comment les monétiser. StandardScaler + KMeans, K choisi sur les données : **4 segments** — Power 12 % / Growth 24 % / Casual 32 % / Dormant 32 %. Lorenz : 12 % des utilisateurs portent 41 % du revenu ; 68 % → 92 %. Scénarios de migration : jusqu’à **+€310K/an**.

→ [Segmentation des utilisateurs — dossier](segmentation/)

## La couche RAT v2 — valider l’audit lui-même

Après l’audit JTBD, le portefeuille teste **ses propres recommandations** : cinq risques de la v2 sont chiffrés en argent plutôt que laissés à l’opinion. Chaque projet rend une porte de décision : livrer / pilote / suspendre / arrêter.

| # | Risque v2 | Verdict | Preuve |
|---|-----------|---------|--------|
| 1 | L’onboarding assisté pour les 45+ coûte plus que la LTV des 45+ | confirmé | Projet 18 : LTV/CAC 45+ = 0,66 (garde-fou ≥3), retour en 50 mois |
| 2 | Le coût FX ne se négocie pas jusqu’à ≤0,55 % | confirmé (comme démarrage à froid) | Projet 19 : le garde-fou exige environ €332M/mois, 122× le volume actuel |
| 3 | Les offres Premium par segment ne relèveront pas les segments en écart | partiellement réfuté | Projet 20 : +3,3…+4,2 pp, significatif après Holm — resserre l’écart sans le fermer |
| 4 | Le CAC payant de l’ancre casse le compte de résultat du lancement | confirmé | Projet 21 : LTV/CAC 1,76 au SOM, le garde-fou ne tient que jusqu’à environ 70K |
| 5 | L’onboarding assisté ne ramène pas les Dormant 45+ | réfuté par le mécanisme | Projet 22 : humain +5,3 pp, light-touch +2,8 pp — la barrière était l’UX ; seul le light-touch à 30–90 j se rentabilise |

Conclusion : **3 risques confirmés, 1 réfuté, 1 affiné** — l’audit a survécu au contrôle et chaque décision a reçu un garde-fou mesurable. Le projet 16 (KYC 45+ en profondeur) fait le pont entre les couches : il a montré que la barrière des 45+ est la confiance, pas l’UX, et a déclenché toute la chaîne de validation v2. La couche causale (projet 23) est une vérification indépendante de l’affirmation centrale du projet phare.

## Recommandations et garde-fous

Une synthèse des décisions sur les 23 projets : quoi faire, sur quelle preuve, sous quel garde-fou, avec quelle réserve.

**1. Onboarding et KYC — retirer le principal goulot**

- Déployer la barre de progression KYC à 100 % (projet 2 : +5,72 pp, p < 0,0001, +€208,5K sur 12 mois à 13,9× de ROI).
- Simplifier l’inscription (projet 1 : −2 682 utilisateurs) — A/B sur la suppression du champ téléphone.
- Un parcours de confiance distinct pour les 45+, mais pas uniquement UX (projet 16 : 45+ +1,4 pp non significatif contre +11,0 pp pour les 35–44).

**2. Économie unitaire et passage à l’échelle — ne pas industrialiser ce qui perd de l’argent**

- Ne pas industrialiser le voyage tant que le coût FX n’est pas ≤0,55 % (projets 14/19 : marge −€0,45 ; le garde-fou exige environ €332M/mois — un démarrage à froid).
- L’ancre 25–34 est le point de croissance, mais ne planifier que jusqu’à environ 70K (projet 21 : LTV/CAC ≥3 seulement jusqu’à 70K ; 1,76 au SOM).
- Augmenter la capacité des canaux bon marché (parrainage, in-app) plutôt que le budget payant.

**3. Monétisation et segments — défendre le cœur, corriger l’écart**

- Défendre Power (12 % → 41 % du revenu) et faire monter Growth/Casual ; Dormant (32 % des utilisateurs, 7,8 % du revenu) est la cible du win-back.
- Lancer les offres Premium par segment (+3,3…+4,2 pp, projet 20), en planifiant l’écart résiduel.
- Le statut Premium est une marge à défendre (41,2 % de conversion chez les chercheurs de statut), pas un canal de croissance.

**4. Rétention et réactivation — l’économie avant la portée**

- Win-back light-touch seulement à 30–90 jours (projet 22 : ROI 2,54 / 1,26) ; l’humain est une escalade pour la forte valeur.
- Prévenir le churn par la fiabilité : le premier facteur est le taux d’erreur d’appareil (projet 5).
- La LTV Premium vaut 2,7× celle de Free (projet 3) — cibler les Free à forte intention dans les premiers mois.

**5. Confiance et canaux — ne pas copier le playbook de l’ancre**

- Ne pas industrialiser le parrainage au-delà de l’ancre (projet 17 : 29,6 % contre 4,8 %) — segmenter les incitations d’abord.
- L’onboarding assisté ne se rentabilise qu’en dessous du CAC actuel de €120 (projet 18 : LTV/CAC 45+ 0,66, retour en 50 mois).
- Le choix du fournisseur et une couverture longue forment la deuxième remise la plus forte après le volume (projet 19).

**6. Portes de décision (livrer / pilote / suspendre / arrêter)**

| Initiative | Preuve | Garde-fou | Décision |
|------------|--------|-----------|----------|
| Barre de progression KYC | Projet 2 : +5,72 pp, p < 0,0001 | p < 0,05, lift ≥ MDE, pas de SRM | **Livrer à 100 %** |
| Offres Premium par segment | Projet 20 : +3,3…+4,2 pp, Holm | lift > 0 après correction | **Livrer** (écart résiduel) |
| Win-back light-touch 30–90 j | Projet 22 : ROI 2,54 / 1,26 | ROI ≥ 1 | **Livrer** étroitement à 30–90 j |
| Parcours de confiance assisté 45+ | Projet 18 : LTV/CAC 0,66, retour en 50 mois | LTV/CAC ≥ 3, retour ≤ 12 mois | **Suspendre** — réduire le CAC |
| Industrialisation du voyage | Projets 14/19 : marge < 0, garde-fou €332M/mois | coût FX ≤ 0,55 % | **Suspendre** — pilote à 10 % |
| Lancement de l’ancre jusqu’au SOM | Projet 21 : LTV/CAC 1,76 au SOM | LTV/CAC ≥ 3 | **Suspendre** — jusqu’à 70K |
| Appels humains de win-back | Projet 22 : ROI 0,40 | ROI ≥ 1 | **Arrêter** comme canal de masse |

## Le verdict

Une boucle de quatre projets vaut mieux que des analyses isolées :

- le correctif KYC trouvé dans l’entonnoir a été validé par le test A/B, confirmé sur la rétention et traduit en argent par la segmentation ;
- le cœur est la **porte de décision à trois conditions** (significativité ∧ lift ≥ MDE ∧ pas de SRM) : elle protège du déploiement de changements statistiquement significatifs mais sans portée métier ;
- l’ordre compte plus que les chiffres : on calibre d’abord l’instrument (test AA, CUPED), on conclut ensuite ;
- la causalité est vérifiée séparément par DiD, pas laissée en corrélation.

## Limites

Volta est une banque fictive et toutes les données sont synthétiques et à graine : les chiffres (€208,5K sur 12 mois, 13,9× de ROI, +9,2 pp) montrent **la justesse de la méthodologie sur un produit modélisé**, pas le résultat d’un lancement réel.

Le ROI est calculé contre un coût de développement de €15K sans soustraire la marge : c’est donc une borne haute. La couche RAT v2 chiffre les recommandations du portefeuille lui-même, mais sur les mêmes hypothèses synthétiques.

## Tableau de bord interactif

Le même cas, construit autrement — comme un tableau déclaratif [dbt-charts](https://dbtcharts.com) : 20 graphiques sur 5 onglets (onboarding, A/B du KYC avec SRM et métriques de garde-fou, rétention, DiD causal, segmentation). Les filtres par appareil, âge et canal d’acquisition sont imprimés sous forme de tranche courante — ils ne commutent pas dans un export statique, alors que les onglets changent sur place. Le tableau est un seul fichier YAML (`charts/volta-core.yml`), et chaque graphique est du SQL simple sur les mêmes CSV.

<iframe src="/demos/volta-board/index.html" title="Volta — tableau déclaratif dbt-charts : 20 graphiques en 5 onglets, filtres par appareil, âge et canal" height="720" loading="lazy" data-demo-fit style="width:100%;border:0;border-radius:10px"></iframe>

[Ouvrir le tableau en plein écran →](/demos/volta-board/index.html)

## Les autres projets

Volta est le projet phare, pas le seul cas : chaque couche de la boucle repose sur une discipline distincte, développée dans les projets voisins du portefeuille.

- [Étude de cas d’analytique SQL](../sql/) — fonctions de fenêtre, cohortes et analytique de rétention en SQL.
- [Analyse de rétention par cohortes](../cohort/) — lire les triangles de cohortes, et pourquoi la moyenne ment.
- [Prévision du churn et uplift](../churn/) — prévision du churn et modélisation d’uplift.
- [Segmentation RFM](../rfm/) — segmentation par récence, fréquence et montant.
- [Inférence causale](../causal/) — DiD et estimation d’effets causaux sans randomisation.
- [Test A/B en banque](../ab/) — CUPED, test AA et porte de décision sur une expérience réelle.

## Documentation

- [GitHub → volta-banking](https://github.com/NikitaBoyarkin/volta-banking)
- [Démo interactive](/demos/volta/index.html) — le tableau de KPI du projet.
