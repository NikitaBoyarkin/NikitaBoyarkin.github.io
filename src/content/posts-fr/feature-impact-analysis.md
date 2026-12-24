---
title: "Feature Impact : mesurer l'effet d'une fonctionnalité quand le A/B est impossible"
date: 2026-08-27
category: guide
image: /images/og/feature-impact-analysis.png
tags:
  - causal-inference
  - feature-impact
  - ab-testing
  - statistics
excerpt: "Quand la fonctionnalité est déjà lancée ou que la randomisation est impossible, le test A/B ne peut rien dire. Le cadre causal — CUPED, DiD, synthetic control, propensity matching — permet d'isoler l'effet pur de la fonctionnalité dans des données observationnelles et de ne pas prendre l'auto-sélection pour un bénéfice."
related:
  - /posts/ab-calibration-simulation/
  - /posts/bayesian-ab-testing/
  - /projects/volta/
keywords:
  - analyse d'impact d'une fonctionnalité
  - inférence causale produit
  - difference in differences
  - contrôle synthétique
  - CUPED
draft: false
---

## Version courte

Une fonctionnalité est livrée à 100 % des utilisateurs, aucun test A/B n'a été mené, et le product manager demande : « a-t-elle apporté quelque chose ? » La réponse habituelle consiste à regarder l'adoption rate et la rétention de ceux qui ont utilisé la fonctionnalité.

C'est précisément le self-selection bias : les utilisateurs qui ont trouvé et activé la fonctionnalité eux-mêmes sont presque toujours plus engagés que ceux qui ne l'ont pas activée.

L'écart de rétention n'est pas l'effet de la fonctionnalité, c'est l'écart entre deux types d'utilisateurs.

Feature Impact Analysis est un cadre méthodologique qui sépare l'effet causal de la fonctionnalité du biais de sélection.

Quand un A/B propre est impossible (fonctionnalité déjà en production, network effects, contraintes éthiques ou juridiques sur la randomisation), les méthodes de causal inference entrent en jeu.

La boîte à outils : CUPED pour accroître la sensibilité des métriques, propensity matching pour équilibrer les groupes, difference-in-differences pour un déploiement échelonné, synthetic control pour les expériences géographiques, uplift modeling pour les effets hétérogènes. Ci-dessous : comment choisir la méthode selon le cas et quels pièges attendent à chaque étape.

## Pourquoi un cadre causal

Quatre risques qui rendent un pre/post naïf ou une « comparaison des adoptants » inutilisables pour décider :

- **Self-selection bias.** Les utilisateurs qui trouvent la fonctionnalité d'eux-mêmes diffèrent systématiquement par leur motivation, leur engagement et leur LTV. L'écart observé sur les métriques est un mélange de l'effet de la fonctionnalité et de la différence entre types d'utilisateurs.
- **Winner's curse.** Si les décisions ne se prennent qu'à partir des « gagnants » des tests A/B, l'estimation agrégée de l'effet est gonflée : seuls les grands résultats positifs sont publiés, les résultats nuls ou négatifs restent dans le tiroir.
- **Proxy metric trap.** Optimiser une métrique intermédiaire (CTR, session depth) nuit à la North Star — cas classique de la loi de Goodhart. Spotify prévient explicitement : un gain à court terme sur un proxy ne garantit pas la croissance de la North Star.
- **Préjudice involontaire.** Une victoire locale sur la métrique cible peut casser les guardrails : revenue, latency, NPS, error rate. Sans guardrails, vous apprenez le dégât après coup.

## Hiérarchie des métriques et gain de sensibilité

Avant de choisir une méthode d'estimation, il faut savoir quelle métrique on estime. La North Star (Time Spent Listening chez Spotify, Nights Booked chez Airbnb) se mesure par trimestres — elle est inutile pour un sprint. L'Experiment metric (OEC) doit être sensible, valide comme proxy et rapide : l'effet se voit en une semaine, pas en un trimestre.

| Niveau | Exemple | Délai de détection | Responsable |
|--------|---------|--------------------|-------------|
| North Star | Weekly Active Pinners, Nights Booked | Trimestre/année | CPO |
| Input metrics | Onboarding completion, invites sent | Mois | Équipe produit |
| Experiment metric (OEC) | Streaming hours, active days per user | Semaine/sprint | Data Analyst |
| Guardrail metrics | Revenue, latency, SRM, NPS | Semaine | Platform/Trust |
| Counter metrics | Support tickets, chargebacks | Mois | Ops/Finance |

On peut accroître la sensibilité d'une métrique avant même de choisir la méthode. CUPED (Controlled-experiment Using Pre-Experiment Data) réduit la variance grâce aux covariables de la pre-period : si ρ est la corrélation entre la covariable et la métrique, la variance de l'effet chute d'un facteur `(1 − ρ²)`. À ρ = 0.7, l'ER se réduit d'environ 29 % — équivalent à doubler la taille de l'échantillon sans l'augmenter.

MLRATE (Meta) fait la même chose par ajustement régressif basé sur le ML, et les learned composite metrics (ShareChat/Moj, KDD 2024) donnent jusqu'à 78 % de gain de power par rapport à une North Star différée. La triggered analysis (LinkedIn XLNT) restreint l'analyse aux utilisateurs réellement exposés, éliminant le bruit de ceux que la fonctionnalité n'a jamais atteints.

## Arbre de choix de la méthode

La méthode d'estimation dépend de la structure des données, pas des préférences. Question primaire : peut-on randomiser proprement ?

```
Peut-on faire un test A/B ?
├── OUI → A/B standard (t-test / CUPED / MLRATE)
│   ├── Besoin d'hétérogénéité ? → Causal Forest (EconML), Uplift (CausalML)
│   └── Network effects ? → Expérience randomisée par cluster
│
└── NON (fonctionnalité déjà lancée, randomisation impossible)
    ├── Déploiement échelonné ? → Difference-in-Differences (Callaway & Sant'Anna)
    ├── Un geo traité + donneurs ? → Synthetic Control
    ├── Seuil net ? → Regression Discontinuity Design
    ├── Encouragement aléatoire possible ? → Encouragement Design + IV
    └── Covariables pré-traitement riches ? → Propensity Score Matching / Weighting
```

Chaque méthode repose sur une hypothèse clé, qui est soit vérifiée, soit ne l'est pas — il n'y a pas de troisième cas. PSM exige l'unconfoundedness (tous les confondants mesurés) et l'overlap. DiD exige parallel trends et no anticipation. Synthetic Control exige que les donneurs soient dans le convex hull et non exposés à des spillover.

IV exige relevance, exclusion restriction, independence et monotonicity — les instruments valides sont rares, et la méthode estime le LATE (sur les compliers), pas l'ATE.

## Propensity Score Matching : équilibrer des données observationnelles

Quand la fonctionnalité est opt-in et que l'on dispose de covariables pré-traitement riches, PSM construit un contrôle synthétique : à chaque utilisateur ayant activé la fonctionnalité, on associe un utilisateur similaire du groupe témoin selon le propensity score — probabilité d'être traité étant donné les covariables.

```python
import pandas as pd
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.neighbors import NearestNeighbors

covariates = ['age', 'income', 'tenure_days', 'engagement_score']
ps_model = LogisticRegression(max_iter=1000)
ps_model.fit(df[covariates], df['treatment'])
df['propensity_score'] = ps_model.predict_proba(df[covariates])[:, 1]

# Caliper = 0.2 * SD(logit propensity) — heuristique standard
logit_ps = np.log(df['propensity_score'] / (1 - df['propensity_score']))
caliper = 0.2 * np.std(logit_ps)

treated = df[df['treatment'] == 1].copy()
control = df[df['treatment'] == 0].copy()
nn = NearestNeighbors(n_neighbors=1)
nn.fit(control[['propensity_score']])
distances, indices = nn.kneighbors(treated[['propensity_score']])
mask = distances.flatten() <= caliper

matched_df = pd.concat([treated[mask], control.iloc[indices.flatten()][mask]])
att = (
    matched_df[matched_df['treatment'] == 1]['outcome'].mean()
    - matched_df[matched_df['treatment'] == 0]['outcome'].mean()
)
print(f"ATT = {att:.4f}")
```

Règles clés : aucune variable post-treatment dans le modèle de propensity — cela casse immédiatement l'identification. Vérification obligatoire du common support : si le propensity des treated est de 0.7–0.9 et celui des control de 0.1–0.3, il n'y a pas d'overlap, il faut trimer. Et diagnostics d'équilibre avant et après matching : la standardized mean difference sur chaque covariable doit tomber sous 0.1.

Version pondérée (IPW) au lieu du matching :

```python
df['ipw'] = np.where(
    df['treatment'] == 1,
    1 / df['propensity_score'],
    1 / (1 - df['propensity_score']),
)
ate_ipw = (
    (df['outcome'] * df['ipw'] * df['treatment']).sum() / (df['ipw'] * df['treatment']).sum()
    - (df['outcome'] * df['ipw'] * (1 - df['treatment'])).sum()
      / (df['ipw'] * (1 - df['treatment'])).sum()
)
```

PSM estime l'ATT (effet moyen sur les treated), pas l'ATE. Il faut le dire explicitement dans le rapport : la question était « la fonctionnalité a-t-elle aidé ceux qui l'ont utilisée ? », et non « aurait-elle aidé un utilisateur aléatoire ? ».

## Difference-in-Differences pour un déploiement échelonné

Si la fonctionnalité a été déployée par cohortes à des moments différents (pays, segments, plateformes), DiD s'applique : on compare l'évolution de la métrique avant/après entre cohortes treated et control.

La régression TWFE classique (`outcome ~ treated + post + treated*post`) donne, en cas d'adoption échelonnée, des estimations biaisées à cause des « forbidden comparisons » (Goodman-Bacon 2021) — les cohortes déjà traitées servent de contrôle aux cohortes nouvellement traitées.

La solution : des estimateurs modernes — Callaway & Sant'Anna (2021) ou Borusyak-Jaravel-Spiess (2024).

```python
import statsmodels.formula.api as smf

df['did_term'] = df['treated'] * df['post']
model = smf.ols('outcome ~ treated + post + did_term', data=df).fit(
    cov_type='cluster',
    cov_kwds={'groups': df['user_id']},  # SE clusterisés au niveau assignment
)
# Le coefficient did_term est l'ATT
```

Pour un déploiement échelonné — `diff-diff` avec l'estimateur de Callaway & Sant'Anna :

```python
from diff_diff import CallawaySantAnna

cs = CallawaySantAnna()
results = cs.fit(
    panel_data,
    outcome='revenue',
    unit='user_id',
    time='week',
    first_treat='first_exposure_week',  # 0 = never treated
    aggregate='event_study',
)
results.print_summary()
```

Vérification obligatoire — pre-trend placebo : les coefficients DiD sur les périodes antérieures au traitement doivent être proches de zéro. Si un « effet » apparaît avant le lancement de la fonctionnalité, parallel trends est violée et toute l'estimation est invalide.

## Synthetic Control pour les expériences géographiques

Un seul geo traité (pays, région, ville) et plusieurs geo donneurs non exposés — tel est le scénario du synthetic control. La méthode construit une combinaison pondérée de donneurs qui reproduit au mieux la métrique du traité avant le traitement, puis la compare au résultat observé après.

Discord a appliqué SCM à Voice Messages (Brésil vs Synthetic Brazil), Glovo à l'algorithme de classement des coursiers à Constanța, PayPal à Delta CV.

Limites clés : les donneurs ne doivent pas être exposés à des spillover (si la fonctionnalité au Brésil déborde en Argentine via des utilisateurs communs, synthetic Brazil est contaminé), la pre-period doit être suffisamment longue, et le résultat est local — on ne peut pas l'extrapoler à d'autres marchés.

Placebo-test : faire successivement semblant que chaque donneur est le traité, et vérifier que le véritable traité se distingue bien de la distribution des effets placebo.

## Hétérogénéité : à qui la fonctionnalité aide, et à qui elle nuit

L'effet moyen ne donne que la moitié de la réponse. L'autre moitié : pour qui la fonctionnalité fonctionne. Uplift modeling (CausalML) et Causal Forest (EconML) estiment le CATE — effet moyen conditionnel par segment — et répondent à la question métier « à qui montrer la fonctionnalité ? ».

```python
from econml.dml import CausalForestDML
from sklearn.ensemble import GradientBoostingRegressor, GradientBoostingClassifier

est = CausalForestDML(
    model_y=GradientBoostingRegressor(),
    model_t=GradientBoostingClassifier(),
    discrete_treatment=True,
    cv=5,
)
est.fit(df[y_name], df[t_name], X=df[x_names])
treatment_effects = est.effect(df[x_names])
lb, ub = est.effect_interval(df[x_names])
```

Uplift Random Forest de CausalML produit une courbe Qini : dans quelle mesure le modèle d'uplift surpasse le ciblage aléatoire. Si le Qini score est positif et stable sur le holdout, il est pertinent de montrer la fonctionnalité uniquement au segment au uplift prédit positif, et de la masquer au segment négatif. Cela transforme une conclusion analytique en politique produit.

## Métriques guardrail et validation

Toute analyse causale sans guardrails est une optimisation à l'aveugle. Airbnb rapporte : ~25 expériences par mois signalées par les guardrails, ~20 % arrêtées.

Meta utilise SRM (Sample Ratio Mismatch) comme trust guardrail — si le ratio réel des groupes diffère du ratio attendu, l'expérience est invalide jusqu'à éclaircissement.

Pour une estimation observationnelle, guardrails équivalents : vérifiez qu'il n'y a pas de régression sur revenue, latency, error rate, NPS.

La robustesse de l'estimation se vérifie de trois façons :

- **Placebo / falsification tests.** Pre-trend placebo pour DiD, donneur placebo pour SCM, faux seuil pour RDD, A/A pour le counterfactual ML. Si la méthode trouve un « effet » là où il ne peut pas y en avoir, la méthode est cassée.
- **Sensitivity analysis.** Bornes de Rosenbaum : combien un confondant non mesuré doit-il être puissant pour inverser le résultat. Bornes d'Oster : degré de selection on unobservables par rapport aux observables.
- **DoWhy refutation.** Remplacement du treatment par une variable aléatoire, suppression d'un sous-échantillon aléatoire, placebo common cause — si l'estimation « saute » à ces manipulations, elle n'est pas fiable.

Une étude sur Twitter/X (2021) a montré que les méthodes observationnelles standard (matching, regression adjustment, IPTW) se trompent le plus souvent sur le simple signe de l'effet par rapport au ground-truth RCT. Conclusion : les estimations observationnelles sont toujours validées par placebo tests et sensitivity analysis, et la décision se prend en tenant compte de la fragilité de l'estimation.

## Cadre de décision

Une fois l'estimation obtenue, la décision ne se réduit pas à « effet positif → lancer ». Matrice de décision :

| Scénario | Action |
|----------|--------|
| Expérience : effet positif + guardrails propres | Déployer à 100 % |
| Expérience : effet positif + guardrails en négatif | Escalade ; sévérité revenue/latency = stop |
| Expérience : effet nul, mais CATE positif pour un segment | Déploiement ciblé (uplift modeling) |
| Observationnel : positif, mais analyse de sensibilité fragile | Ne pas déployer à 100 % ; collecter plus de données ou A/B de validation |
| Observationnel : positif + robuste + cohérent avec la logique métier | Déploiement avec holdback de 5–10 % sur 30–90 jours |

Le holdback est le seul moyen honnête de confirmer une estimation observationnelle : on garde 5–10 % des utilisateurs sans la fonctionnalité pendant 30–90 jours et on compare. Si l'effet observé correspond à l'effet prédit, la fonctionnalité reste ; sinon, on rollback.

## Conclusions

- Le test A/B reste le standard d'or. Si l'on peut randomiser proprement, aucune méthode causale n'offrira plus de validité. Causal inference est un outil pour le cas où l'A/B est impossible, pas un substitut.
- Le self-selection bias est le principal ennemi de l'analyse observationnelle. L'écart entre ceux qui ont activé la fonctionnalité d'eux-mêmes et ceux qui ne l'ont pas fait est presque jamais égal à l'effet de la fonctionnalité. L'ignorer revient à surestimer systématiquement la valeur des fonctionnalités.
- Modern DiD est obligatoire en cas de déploiement échelonné. La régression TWFE classique avec adoption échelonnée donne des estimations biaisées à cause des forbidden comparisons. Utilisez Callaway & Sant'Anna ou Borusyak-Jaravel-Spiess.
- Synthetic Control est le choix au niveau geo, mais avec des contraintes strictes : les donneurs ne doivent pas subir de spillover, la pre-period doit être longue, et le résultat est local.
- Uplift modeling répond à la question métier « à qui montrer ? ». CausalML et EconML permettent de construire une politique ciblée — montrer la fonctionnalité uniquement au segment au CATE positif.
- Les métriques guardrail protègent contre l'optimisation locale. Sans elles, on découvre le dégât sur le revenue ou la rétention après coup. SRM, latency, error rate, NPS font partie obligatoire du rapport, pas d'un appendice.
