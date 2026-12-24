---
title: Boîte à outils de méthodologie A/B
description: "18 modules A/B, chacun calibré : CUPED réduit la variance de 17,7 % (ET 0,00360 → 0,00327), la méthode delta détecte un lift de CTR de +0,51 pp à p < 0,0001, et SRM p = 0,8376."
star:
  situation: "Une méthode A/B ne vaut que par son erreur de type I sous l’hypothèse nulle et par sa puissance sous un effet réel"
  task: "Rendre les garanties de la méthode vérifiables, adossées à une exécution de simulation plutôt qu’à une citation"
  action: "Des modules issus de la littérature primaire — SRM, CUPED, méthode delta, mSPRT, HTE, BH — chacun calibré par simulation"
  result: "CUPED réduit la variance de 17,7 % (ET 0,00360 → 0,00327) et la méthode delta détecte un lift de CTR de +0,51 pp à p < 0,0001 avec SRM p = 0,8376 — les 18 modules sont calibrés par simulation"
track: experiments
hero: images/ab.svg
ogImage: /images/og/ab.png
impact:
  - "18 modules, chacun calibré par simulation : erreur de type I ≈ α, courbes de puissance"
  - "CUPED retire ρ² de la variance, donc environ ρ de l’erreur type"
  - "Le « peeking » naïf gonfle l’erreur de type I — Pocock/OBF et mSPRT la gardent sous contrôle"
  - "La méthode delta donne l’erreur type correcte pour les métriques de ratio (CTR, RPC) — le t-test naïf par unité est biaisé"
  - "Pipeline de bout en bout : SRM → CUPED → CTR par méthode delta → effet moyen par segment + BH → contrôle de nouveauté"
  - "CUPED sur l’exécution du pipeline : variance −17,7 %, ET 0,00360 → 0,00327"
  - "CTR par méthode delta : lift de +0,51 pp à p < 0,0001 ; SRM p = 0,8376 — répartition propre"
proof:
  - value: "17.7%"
    label: de variance retirée par CUPED
    kind: measured
  - value: "+0.51 pp"
    label: lift de CTR (méthode delta)
    kind: measured
  - value: "18"
    label: modules, chacun calibré
    kind: measured
tools:
  - Python
  - NumPy / SciPy
  - pytest
  - uv
github: https://github.com/NikitaBoyarkin/ab_test
date: 2026-08-22
updated: 2026-11-01
demo: demos/ab/index.html
diagram: "diagrams/ab-test.html"
diagramLabel: "Schéma d’architecture"
related:
  - /projects/volta/
  - /projects/crm-experiment-lab/
  - /projects/linkedin/
  - /projects/product-ab-funnel/
  - /projects/serp-rank/
  - /glossary/confidence-interval/
  - /glossary/sample-size/
faq:
  - question: "Comment la validité d’une méthode est-elle vérifiée ?"
    answer: "Par calibration par simulation : une exécution A/A maintient l’erreur de type I à α et la couverture de l’intervalle bootstrap autour de 95 % — la propriété est adossée à une exécution, pas à une citation."
  - question: "Combien de variance CUPED retire-t-il ?"
    answer: "ρ² de la variance, soit environ un facteur ρ sur l’erreur type."
  - question: "Pourquoi le « peeking » naïf est-il dangereux ?"
    answer: "Il gonfle l’erreur de type I ; les bornes de Pocock/OBF et le mSPRT la maintiennent sous contrôle."
  - question: "Comment tester les métriques de ratio comme le CTR ?"
    answer: "La méthode delta donne l’erreur type correcte pour le CTR et le RPC — le t-test naïf par unité est biaisé sur une métrique de ratio."
  - question: "Que contient le pipeline de bout en bout ?"
    answer: "SRM → CUPED → CTR par méthode delta → effet moyen par segment avec correction BH → contrôle de nouveauté."
sources:
  - trustworthy-online-controlled-experiments
---

## Situation

Une méthode de test A/B ne vaut que par son erreur de type I sous l’hypothèse nulle et par sa puissance sous un effet réel. En pratique, ces promesses sont rarement vérifiées : le peeking naïf, une erreur type erronée sur les métriques de ratio et les tests multiples cassent silencieusement les décisions. La boîte à outils implémente 18 méthodes issues de la littérature primaire et calibre chacune par simulation au lieu de faire confiance aux résultats asymptotiques.

## Tâche

Il me fallait une boîte à outils dont les méthodes tiennent sous l’hypothèse nulle comme sous un effet réel ; j’ai donc pris en charge la couche de calibration et vérifié chaque méthode par simulation plutôt que par les asymptotiques.

## Actions

### Modules

| Module | Méthode | Ce que la démonstration montre |
|--------|---------|-------------------------------|
| `srm_test.py` | Déséquilibre de ratio d’échantillonnage (χ²) | attrape les bugs de répartition ou de trafic avant tout test en aval |
| `sample_size.py` | Dimensionnement à horizon fixe | n par bras pour des proportions et des moyennes |
| `delta_method_ratio.py` | Métriques de ratio (CTR, RPC) | erreur type correcte pour ΣY/ΣX ; le t-test naïf par unité est biaisé |
| `ratio_cuped.py` | CUPED sur une métrique de ratio | linéarisation Z = Y − R·X : les données de la période précédente réduisent l’erreur type sans nouvel échantillon |
| `cuped.py` | Réduction de variance | variance ↓ de ρ², erreur type d’environ ρ, à partir des données de la période précédente |
| `cupac.py` | CUPAC | une régression OLS sur toutes les colonnes de la période précédente retire plus de variance qu’une seule covariable |
| `post_stratification.py` | Post-stratification | répare une répartition dérivée grâce à des strates pré-enregistrées |
| `group_sequential.py` | Bornes d’alpha-spending | Pocock/OBF contrôlent le type I là où le peeking naïf le gonfle |
| `msprt_always_valid.py` | Valeurs p toujours valides | le mSPRT permet de regarder et de s’arrêter à tout moment, sans invalider le test |
| `sequential_ratio.py` | Métriques de ratio séquentielles | méthode delta + mSPRT pour le CTR sous surveillance continue |
| `sequential_ab_testing.py` | Règle séquentielle d’Evan Miller | reproduit la table de tailles, valide type I et puissance, économie d’échantillon |
| `bayesian_ab_test.py` | A/B bayésien analytique | Beta-Binomial / Normal-Normal, P(B>A), perte attendue, ROPE |
| `bootstrap_ci.py` | Intervalles bootstrap | percentile et BCa pour des métriques asymétriques |
| `heterogeneous_treatment_effects.py` | Effets hétérogènes par segment | le modèle avec interaction révèle des annulations de type paradoxe de Simpson |
| `multiple_comparisons.py` | Correction des tests multiples | Bonferroni (FWER) contre Benjamini-Hochberg (FDR) |
| `novelty_primacy.py` | Effets variables dans le temps | l’interaction traitement × jour détecte l’usure de nouveauté et la croissance de primauté |
| `switchback.py` | Plans par grappes et switchback | erreur type robuste aux grappes ; le naïf sur- ou sous-rejette ; biais de report |
| `test_simulator.py` | Calibration générique d’un test | brancher n’importe quel générateur et n’importe quel test → type I empirique et courbe de puissance |

### Pipeline de bout en bout

`scripts/run_full_pipeline.py` relie les modules en un flux réaliste sur données synthétiques : contrôle SRM → CUPED → test de CTR par méthode delta → effet moyen par segment avec correction BH → contrôle de nouveauté → rapport markdown dans `outputs/report.md`.

### Exécution

```bash
uv sync --all-groups
uv run pytest                 # calibration test suite
uv run python scripts/run_full_pipeline.py   # end-to-end demo → outputs/report.md
uv run python scripts/cli.py --help          # run any method from the terminal
```

## Résultat

La suite `tests/` rejoue chaque calibration avec des assertions :

- erreur de type I ≈ α (± tolérance) pour chaque méthode sous son hypothèse nulle ;
- couverture de l’intervalle ≈ 95 % pour le bootstrap ;
- le peeking naïf gonfle le type I, les bornes toujours valides et l’alpha-spending le contrôlent ;
- l’erreur type naïve d’un ratio par unité est inexacte, celle de la méthode delta est exacte ;
- exactitude sur des jeux de référence à réponse connue (répartitions SRM, lifts par segment, etc.) ;
- CUPED sur l’exécution du pipeline : variance −17,7 %, ET 0,00360 → 0,00327 ;
- CTR par méthode delta : lift de +0,51 pp à p < 0,0001, SRM p = 0,8376.

## Ce que j’ai compris

Une méthode est correcte non parce que la littérature l’affirme, mais parce qu’une exécution aurait pu échouer. L’affirmation « l’erreur de type I tient à alpha » ne devient une propriété que lorsqu’elle se manifeste sous l’hypothèse nulle sur une exécution réelle, et la puissance n’apparaît que sur la courbe, sous un effet réel. La boîte à outils collectionne donc des démonstrations plutôt que des formules : chacune montre l’hypothèse dont la violation casse la méthode.

Le second point est que toute correction se paie d’une hypothèse, et que cette hypothèse voyage avec le résultat. CUPED exige une covariable de période précédente corrélée au résultat et intacte face à l’affectation ; l’inférence toujours valide échange la liberté de regarder contre des bornes plus larges ; une correction de tests multiples contrôle exactement la famille déclarée à l’avance. Le dispositif autorise une affirmation sur un taux d’erreur contrôlé à l’intérieur d’une règle d’arrêt déclarée et d’une famille de métriques déclarée — et interdit de l’étendre à une métrique ajoutée après avoir regardé les données.

## Points de discussion

- **Pourquoi calibrer par simulation plutôt que citer.** Les asymptotiques supposent ce que les données ne fournissent pas forcément ; seule une exécution sous un générateur connu montre le taux d’erreur réel.
- **Pourquoi CUPED plutôt qu’acheter du trafic supplémentaire.** La période précédente est déjà collectée et indépendante de l’affectation : la variance baisse sans nouveaux utilisateurs.
- **Pourquoi des bornes d’alpha-spending plutôt qu’une promesse de ne pas regarder.** L’observateur choisit l’instant d’arrêt, et une valeur p à horizon fixe ne veut plus dire ce qu’on lui prête à ce moment-là.
- **Où s’arrête la validité.** Un générateur, une famille de métriques, un schéma de randomisation : une calibration propre est une propriété de l’implémentation, pas une garantie pour le trafic de production.

## Limites

Les chiffres viennent de simulations à générateur connu, pas de trafic de production : la calibration confirme que l’implémentation est correcte, elle ne garantit pas que les données réelles satisfont les hypothèses. C’est un ensemble d’outils, pas un substitut à un plan d’expérience solide.

## Documentation

- [GitHub → ab_test](https://github.com/NikitaBoyarkin/ab_test)
