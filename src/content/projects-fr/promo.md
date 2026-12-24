---
title: Promo Margin Lab — ce que rapporte vraiment un rouble de promo
description: "La promo rapporte +68,5 M ₽ de chiffre d’affaires mais −24,4 M ₽ de profit : 97,9 % des vagues perdent, et l’optimiseur gagne +231 496 ₽ contre +136 648 ₽ au top 15 %."
star:
  situation: "Le commerce physique mesure la promo contre une moyenne de période antérieure et choisit la profondeur de remise sans chiffrer la cannibalisation ni la marge"
  task: "Mesurer la promo en roubles de marge et choisir profondeur et ensemble de magasins sous contrainte de budget, avec des chiffres revérifiables"
  action: "Panneau synthétique à vérité connue, contrefactuel, registre d’effet en quatre seaux, compte de résultat, seuil de rentabilité, plan de test validé par simulation, Qini contre valeur de politique, allocation budgétaire"
  result: "La promo rapporte +68,5 M ₽ de chiffre d’affaires et −24,4 M ₽ de profit ; 97,9 % des vagues perdent de l’argent avec un seuil de rentabilité de 1,0 à 19,5 % contre 25,4 % pratiqués et, sur un budget, l’optimiseur gagne +231 496 ₽ contre +136 648 ₽ au top 15 %"
track: analytics
hero: images/promo.svg
ogImage: /images/og/promo.png
impact:
  - "La référence naïve sous-estime l’incrément de −19,9 %, la prévision de −3,7 % : un facteur 5,3 dans le biais, avec un WAPE passant de 24,5 % à 7,6 %."
  - "La promo rapporte +68,5 M ₽ de chiffre d’affaires et −24,4 M ₽ de profit incrémental : 97,9 % des vagues perdent, médiane −2 051 ₽."
  - "Le seuil de rentabilité va de 1,0 à 19,5 % selon la catégorie contre 25,4 % en moyenne : le plafond est franchi dans les six catégories, non-alimentaire compris, à 30,0 % pratiqués contre 19,5 %."
  - "Le Qini vaut 0,963, mais classer par score perd −55 396 ₽ ; un seuil calibré gagne +54 361 ₽ à capacité égale — un écart de +109 757 ₽."
  - "Sous budget serré, l’optimiseur gagne +231 496 ₽ contre +136 648 ₽ au top 15 % et +21 888 ₽ en tirage aléatoire ; le glouton égale la force brute."
github: https://github.com/NikitaBoyarkin/promo-margin-lab
tools:
  - Python
  - pandas
  - scikit-learn
  - PySpark
  - Apache Superset
  - SQL
  - pytest
  - uv
date: 2026-10-20
updated: 2026-11-06
bet: "Classer par effet attendu n’est pas décider : l’argent apparaît là où le modèle répond non pas « qui est mieux classé » mais « combien cela vaut »."
rejected:
  - option: "Publier le retour sur investissement comme « lift × marge »"
    why: "Les unités qui se seraient vendues de toute façon perdent aussi de la marge à cause de la remise. La formule sans ce terme donnait +11,0 M ₽ au lieu de −24,4 M ₽."
    cost: "Le compte de résultat a dû être réécrit après l’inversion du signe du résultat."
  - option: "Laisser le Qini prendre la décision"
    why: "Le Qini mesure un ordre, pas un niveau : une politique de top-k par score perd de l’argent à classement quasi parfait."
    cost: "Renoncer à la métrique familière au profit de la calibration et de la valeur de politique."
demo: demos/promo/index.html
related:
  - /projects/ab/
  - /projects/causal/
  - /projects/sql/
  - /posts/churn-uplift-discount/
  - /projects/serp-rank/
faq:
  - question: "Pourquoi la promo perd-elle de l’argent si le chiffre d’affaires monte ?"
    answer: "La remise est payée aussi sur les unités qui se seraient vendues au plein tarif. À une profondeur moyenne de 25,4 % et des marges de 12 à 35 %, le profit incrémental est négatif dans 97,9 % des vagues alors que le chiffre d’affaires gagne 68,5 M ₽."
  - question: "Pourquoi des données synthétiques ?"
    answer: "Le générateur stocke la vérité : base, lift, cannibalisation, halo et effet de garde-manger. L’estimateur se note donc contre un oracle plutôt que contre un récit ; l’effet net se réconcilie à −1,1 % de l’oracle."
  - question: "Pourquoi un seuil vaut-il mieux que le Qini ?"
    answer: "À 20 % de capacité, classer par score perd −55 396 ₽, tandis qu’un seuil de marge attendue positive gagne +54 361 ₽ en dépensant sur 3,7 % des cellules."
---

## Situation

La promo en commerce physique se mesure d’habitude avec un seul nombre : de combien les ventes ont monté contre une moyenne de période antérieure. Ce nombre ne peut pas porter une décision, parce qu’une remise est un coût, qu’une partie de l’effet est tirée des semaines suivantes, qu’une autre est prise sur les références voisines, et que la marge peut évoluer à l’opposé du chiffre d’affaires.

## Tâche

Construire la boucle mesure-décision : un contrefactuel qui ne ment pas, un registre d’effet en roubles, un compte de résultat de promo, un plafond de profondeur par catégorie, un plan d’expérience, une métrique de qualité de modèle et une allocation budgétaire — en montrant à chaque étape où l’estimation peut se tromper.

## Actions

- **Panneau à vérité connue.** 561 600 cellules : 120 magasins × 60 références × 78 semaines, trois formats, six catégories à marge de 12 à 35 %. L’affectation des promos n’est pas aléatoire : la probabilité monte quand les trois dernières semaines ont été faibles. Huit composantes de vérité sont stockées, et une colonne `truth_*` ne peut pas atteindre les variables.
- **Contrefactuel.** Trois estimateurs sur les mêmes promos : moyenne de période antérieure, prévision log-linéaire avec effets magasin et référence, saisonnalité et historique hors promo, puis différence de différences contre des pairs non promus. La référence naïve sous-estime l’effet de −19,9 %, la prévision de −3,7 % avec un WAPE qui tombe de 24,5 % à 7,6 % ; la différence de différences ne sauve rien, le facteur de confusion étant idiosyncratique.
- **Registre d’effet.** Calculé par vague (magasin × semaine × catégorie) pour qu’une cellule hors promo ne soit comptée qu’une fois. Contre l’oracle : effet propre −3,7 %, cannibalisation +9,3 %, halo −9,0 %, net −1,1 %.
- **Marge et profondeur.** Chiffre d’affaires +68,5 M ₽, remise 60,0 M ₽, financement fournisseur +15,6 M ₽, profit incrémental −24,4 M ₽ ; 97,9 % des vagues perdent, médiane −2 051 ₽. La courbe de réponse `m(d) = A·(1 − e^(−k·d))` donne le seuil de rentabilité : non-alimentaire 19,5 %, boulangerie 8,5 %, épicerie 9,0 %, boissons 3,0 %, produits laitiers 2,0 %, surgelés 1,0 %.
- **Modèle et politique.** R² 0,925, Qini 0,963 [0,958 ; 0,967], pente de calibration 1,10. À 20 % de capacité, classer par score perd −55 396 ₽, un seuil de score positif gagne +54 361 ₽ sur 285 cellules, l’oracle +98 280 ₽.
- **Allocation.** Une semaine de planification, 4 756 candidats après une règle d’espacement de six semaines. Sur un budget de 444,8 k ₽ : optimiseur +231 496 ₽, top 15 % +136 648 ₽, aléatoire +21 888 ₽ ; une remise uniforme de 15 % perd −851 508 ₽.

## Résultat

La mesure renverse la décision. La référence naïve sous-estime l’effet de −19,9 % et la prévision de −3,7 % : un facteur 5,3 dans le biais, qui explique pourquoi « la promo a marché » et « la promo a rapporté » sont deux affirmations différentes.

En argent, la promo rend +68,5 M ₽ de chiffre d’affaires et −24,4 M ₽ de profit incrémental, 97,9 % des vagues perdant à une médiane de −2 051 ₽. La cause n’est pas le lift seul : le halo ne dépasse plus la cannibalisation et le garde-manger pèse réellement, l’effet net étant 20,55 % sous l’effet propre, tandis que la remise est payée sur des unités qui se seraient vendues au plein tarif. Le plafond de profondeur va de 1,0 à 19,5 % contre 25,4 % pratiqués : il est franchi dans les six catégories.

Un Qini de 0,963 ne sauve pas la décision : classer perd −55 396 ₽, un seuil calibré gagne +54 361 ₽, soit +109 757 ₽ d’écart d’intervalle [97 505 ; 121 569]. **Recommandation :** ne pas poursuivre dans la configuration actuelle — tenir la profondeur au plafond de catégorie et ne financer que les cellules à marge attendue positive, 3,7 % des candidates. La raison n’est pas le modèle mais l’économie : à 25,4 % de profondeur contre un plafond de 1,0 à 19,5 %, la remise mange la marge plus vite que l’effet ne la rend.

## Limites

Les données sont synthétiques et c’est une qualité, pas un rabais — la vérité est connue, donc l’estimateur se note contre un oracle — mais une vraie décision de promo demande de vraies données, et la validation externe sur un jeu public n’est pas faite. Les paliers fournisseurs ne sont pas modélisés (le générateur a un taux uniforme), et une semaine de planification n’est pas une saison. Docker Hub étant injoignable depuis la machine de build, Superset tourne sans Docker ; l’instance vive est vérifiée, SQL Lab rendant le même −24,4 M ₽ et les mêmes 9 053 vagues que le registre.

## Documentation

Version française courte : l’étude complète (mesures, code, limites) est dans la [version anglaise](https://nikitaboyarkin.github.io/en/projects/promo/).

- [GitHub → promo-margin-lab](https://github.com/NikitaBoyarkin/promo-margin-lab)
- [Rendu statique du tableau de bord](https://nikitaboyarkin.github.io/demos/promo/) — construit depuis les mêmes marts SQL que Superset, le pied de page le signale.
- `docs/experiment-design.md` — préenregistrement : unité, MDE, plan d’analyse, menaces.
- `docs/decision-memo.md` — la décision de profondeur et son prix.
