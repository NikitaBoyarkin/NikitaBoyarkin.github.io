---
title: "Volta — CAC du lancement ancre à l’échelle"
description: "Le seuil LTV/CAC ≥ 3 ne tient que jusqu’à environ 70 000 utilisateurs ; au SOM il tombe à 1,76× avec 17 mois de retour. La contrainte est la capacité des canaux bon marché, pas le budget."
star:
  situation: "Le segment ancre est le point de croissance, mais son lancement reste-t-il économiquement viable une fois porté au marché servi"
  task: "Assumer la décision sur la viabilité économique du segment ancre quand le lancement passe à l’échelle du marché servi"
  action: "Courbes de CAC marginal par canal, allocation gloutonne du moins cher d’abord, LTV/CAC mixte et retour selon l’échelle, capacité des canaux"
  result: "Le seuil LTV/CAC ≥ 3 ne tient que jusqu’à environ 70 000 utilisateurs (31 % du SOM) ; au SOM de 225 000 il vaut 1,76× avec 17 mois de retour"
part: anchor-cac
order: 21
layer: rat-v2
impact:
  - "Le seuil LTV/CAC ≥ 3 tient jusqu’à environ 70 000"
  - "Au SOM : 1,76× et retour en 17 mois"
  - "Parrainage de 18 à 61 €, capacité 40 000"
tools:
  - "Python"
  - "pandas / NumPy"
  - "SciPy / Statsmodels"
  - "scikit-learn"
  - "Matplotlib / Seaborn"
  - "uv + ruff"
charts:
  - "anchor-ltv-cac-vs-scale"
  - "anchor-marginal-cac"
github: https://github.com/NikitaBoyarkin/case-anchor-cac
---

# Volta — CAC du lancement ancre à l’échelle

## Situation

L’ancre 25-34 est le point de croissance, mais le lancement tient-il économiquement quand on le porte au SOM.

## Tâche

J’ai assumé la décision sur le passage à l’échelle de l’ancre : son lancement reste-t-il rentable en grandissant, et pas seulement la croissance est-elle possible. Le résultat devait dire à quel volume l’économie tient et où elle casse.

## Actions

J’ai mesuré comment le coût d’acquisition monte avec l’échelle au lieu de le moyenner : les canaux bon marché s’épuisent, et cela change la réponse. J’ai donc construit des courbes de coût par canal et alloué le volume de façon gloutonne, du moins cher au plus cher.

**Préparation des données.** J’ai collecté le coût d’acquisition et la capacité par canal — combien d’utilisateurs un canal peut livrer avant que son prix ne grimpe. J’ai estimé la capacité sur l’historique pour que le modèle ne suppose pas un trafic bon marché infini.

**Courbes de coût.** Pour chaque canal, j’ai construit une courbe de coût marginal : le prix monte à mesure qu’on approche de la capacité. C’est la correction clé d’un chiffre mixte, qui moyenne le bon marché et le cher ensemble.

**Allocation du volume.** J’ai ajouté des utilisateurs de façon gloutonne, en prenant chaque fois le canal disponible le moins cher, et assemblé un coût mixte à toute échelle. Sur cette courbe, on voit où le coût moyen cesse de tenir le seuil.

**Recalcul du seuil.** J’ai réduit coût et valeur à un LTV/CAC et à un délai de retour en fonction de l’échelle, et marqué le point où les deux seuils cessent de tenir. J’ai aussi calculé le coût de l’utilisateur marginal au volume cible.

**Validation.** J’ai comparé le modèle au coût réel à l’échelle actuelle et vérifié que l’ordre des canaux par prix est stable face à l’hypothèse de capacité.

## Résultat

- Le seuil LTV/CAC ≥ 3 ne tient que jusqu’à ≈ **70 000** utilisateurs (31 % du SOM).
- Au SOM (225 000) : **LTV/CAC 1,76×**, retour en **17,0 mois** — les deux seuils échouent ; l’utilisateur marginal du SOM coûte **80 €**.
- La contrainte est la capacité des canaux bon marché : parrainage de 18 à 61 € (capacité 40 000), paid social de 58 à 368 € (200 000).

## Recommandations

- Ne pas planifier l’ancre jusqu’au SOM sur un budget payant (attente).
- Relever le parrainage et la conversion in-app (capacité et CAC), plafonner le payant à l’échelle.
- Replanifier le SOM autour de ce que les canaux bon marché peuvent porter.

## Documentation

- [GitHub → case-anchor-cac](https://github.com/NikitaBoyarkin/case-anchor-cac)
