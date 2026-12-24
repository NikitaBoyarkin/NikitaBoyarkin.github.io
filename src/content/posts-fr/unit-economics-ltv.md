---
title: "Unit economics : CAC, LTV, payback et cohortes"
date: 2026-08-27
category: guide
image: /images/og/unit-economics-ltv.png
tags:
  - unit-economics
  - ltv
  - cac
  - monetization
excerpt: "L'unit economics ramène le produit à une seule question : le business gagne-t-il plus sur chaque client qu'il ne dépense pour l'acquérir ? Nous décomposons CAC, LTV, CM1/CM2, payback et pourquoi l'agrégat ment sur les cohortes."
related:
  - /posts/cohort-retention-guide/
  - /posts/rfm-segmentation-practical/
  - /projects/volta/
  - /projects/product-ab-funnel/
  - /glossary/ltv/
  - /glossary/cac/
keywords:
  - unit economics
  - LTV
  - CAC
  - durée de payback
draft: false
---

## Version courte

L'unit economics consiste à calculer les revenus et les coûts par unité qui rapporte de l'argent au business : client, commande, abonnement, trajet. Tout tient dans un seul rapport : l'entreprise gagne-t-elle plus sur une unité qu'elle ne dépense pour l'acquérir et la servir ? Si oui, le produit est scalable ; si non, la croissance accélère les pertes, non le profit.

Deux métriques pivot : **CAC** — coût d'acquisition d'un client, et **LTV** — profit tiré de ce client sur toute sa durée de vie dans le produit. Un ratio sain : LTV pour CAC d'au moins 3:1. En dessous, le business gagne moins qu'il n'investit en marketing. Au-dessus de 5:1, il sous-investit dans la croissance et perd des parts de marché.

Pour un analyste produit, l'unit economics n'est pas un modèle financier pour investisseurs, mais un outil de travail : elle montre quels canaux sont rentables, quelles cohortes « portent » le produit et lesquelles brûlent de l'argent. Ce guide présente les formules, quand utiliser chaque métrique, l'analyse par cohortes et les pièges classiques.

## La formule de base et son domaine de validité

La formule canonique de l'unit economics se ramène au rapport entre LTV et CAC :

```
LTV : CAC ≥ 3 : 1
```

- **CAC** (Customer Acquisition Cost) — dépenses marketing divisées par le nombre de clients acquis sur la même période. Si 25 000 ₽ ont été dépensés en ciblage en un mois et que 50 acheteurs sont arrivés, CAC = 500 ₽.
- **LTV** (Lifetime Value) — profit tiré d'un client sur tout son cycle avec le produit. Formule classique : `LTV = (AVp − VC × AVp) × RPR`, où `AVp` est le panier moyen, `VC` les coûts variables par unité (en proportion), `RPR` le coefficient d'achats répétés sur la période.

Ce modèle fonctionne bien quand le produit présente un achat répété stable et un cycle de vie connu : e-commerce, abonnement à panier fixe, livraison. Quand le cycle est long et que les comportements des clients diffèrent fortement, il n'existe pas de LTV unique, et une approche par cohortes est nécessaire (voir plus bas).

## CM1 et CM2 : marge avant et après marketing

LTV/CAC est le coupe final. À l'intérieur du produit, deux métriques intermédiaires sont plus utiles :

- **CM1** (Contribution Margin 1) = Revenu par unité − Coûts variables par unité. Indique ce qui reste après le coût de production du produit (matières premières, livraison, commission du prestataire de paiement, support), mais avant marketing.
- **CM2** (Contribution Margin 2) = CM1 − CAC. Indique s'il reste quelque chose après l'acquisition du client — autrement dit, si l'unité s'autofinance.

CM1 répond à « vendons-nous à profit sur le produit », CM2 à « vendons-nous à profit sur le business ». La différence entre les deux, c'est le marketing. Si CM1 est positive et CM2 négative, le produit est rentable mais les canaux d'acquisition brûlent la marge : on peut réduire le CAC, changer de canaux ou augmenter le LTV. Si CM1 est négative, le produit n'est pas rentable au niveau du coût de revient, et aucun marketing ne pourra y remédier.

Une forme alternative, pratique pour un calcul descendant :

```
CM = (ARPU − CPA) × UA
```

où `ARPU` est le revenu moyen par utilisateur (y compris ceux qui n'ont pas acheté), `CPA` le coût de l'action cible, `UA` le nombre d'utilisateurs acquis. `ARPU = ARPPU × CR`, où `ARPPU` est le revenu par payeur, `CR` le taux de conversion en achat. Cette forme est commode quand les données sont disponibles au niveau du trafic plutôt que client par client.

## Payback period et LTV:CAC — deux métriques distinctes

Confusion fréquente : LTV:CAC et payback period mesureraient la même chose. Ce n'est pas le cas.

- **LTV:CAC** — rapport entre le profit à vie et le coût d'acquisition. Combien de roubles de profit chaque rouble de marketing rapporte sur toute la durée de vie du client.
- **Payback period** — nombre de mois nécessaires pour que le profit tiré du client couvre le CAC. Si CAC = 500 ₽ et CM2 mensuel = 125 ₽, payback = 4 mois.

LTV:CAC indique si le client est rentable en principe. Payback indique à quelle vitesse. À LTV:CAC égal de 3:1, un produit avec un payback de 2 mois est nettement plus solide qu'avec un payback de 18 mois : le cycle de retour d'argent est plus court, le risque de changement du marché moindre et le besoin en fonds de roulement plus faible.

Aux stades précoces, payback compte plus que LTV:CAC : tant que le produit est jeune, l'horizon de prévision du LTV est court, et la seule chose réellement mesurable est de savoir si le client s'amortit avant que les données ne deviennent obsolètes. Pour un produit mature avec un long historique, LTV:CAC devient une métrique plus fiable.

## L'unit economics par cohortes : pourquoi l'agrégat ment

L'erreur principale avec le LTV est de calculer une métrique unique pour tout le produit. Le LTV réel dépend de la date d'arrivée du client et du canal par lequel il est venu. Une cohorte arrivée en janvier via la publicité contextuelle et une cohorte arrivée en juin via le programme de parrainage ont un CAC, une conversion, un taux d'attrition différents — et donc un LTV différent. L'agrégat les moyenne et masque le signal.

L'analyse par cohortes résout ce problème : les clients sont regroupés par mois de première achat, et pour chaque cohorte on calcule séparément CAC, LTV et payback. On obtient une matrice triangulaire, où les lignes sont les cohortes, les colonnes les mois depuis le premier achat, et chaque cellule le profit cumulé de la cohorte à ce mois.

Pourquoi l'agrégat ment, précisément :

- **Les cohortes récentes affichent un LTV bas** — elles n'ont tout simplement pas eu le temps d'accumuler des achats. Les comparer à des cohortes matures à égalité donne l'impression que le produit se dégrade. En réalité, c'est un artefact d'observation courte.
- **Les canaux se mélangent.** Le trafic payant à CAC élevé et l'organique à CAC nul, fondus dans un seul LTV:CAC, donnent une « température moyenne à l'hôpital ». Le canal payant peut être déficitaire, masqué par l'organique.
- **La saisonnalité dilue le signal.** Les cohortes lancées en saison se comportent autrement que celles hors saison — même sans changement produit.

## Python : calcul et interprétation par cohortes

Calcul concret sous Pandas. En entrée, la table clients `users` avec le canal et le coût d'acquisition, et la table commandes `orders` avec le revenu, la marge et la date :

```python
import pandas as pd

users = pd.DataFrame({
    'user_id': [1, 2, 3, 4, 5],
    'channel': ['organic', 'organic', 'paid', 'paid', 'paid'],
    'cac': [0, 0, 500, 500, 500],
    'registered_at': pd.to_datetime([
        '2024-01-05', '2024-01-10',
        '2024-01-08', '2024-01-12', '2024-01-15',
    ]),
})

orders = pd.DataFrame({
    'user_id': [1, 1, 2, 3, 3, 4, 5],
    'profit': [1500, 900, 1200, 2400, 1800, 600, 300],
    'order_date': pd.to_datetime([
        '2024-01-15', '2024-02-10', '2024-01-20',
        '2024-01-20', '2024-02-15', '2024-01-25', '2024-02-01',
    ]),
})

# Cohorte — mois du premier achat
orders['order_month'] = orders['order_date'].dt.to_period('M')
first = (
    orders.groupby('user_id')['order_date'].min()
    .dt.to_period('M')
    .rename('cohort')
)
orders = orders.join(first, on='user_id')
orders['period'] = (
    orders['order_month'].astype('int64')
    - orders['cohort'].astype('int64')
)

# Profit cumulé par cohorte et période
cohort_profit = (
    orders.groupby(['cohort', 'period'])['profit']
    .sum()
    .groupby(level=0)
    .cumsum()
    .reset_index()
)

# Taille de la cohorte et matrice LTV
size = orders.groupby('cohort')['user_id'].nunique()
ltv_matrix = cohort_profit.pivot(
    index='cohort', columns='period', values='profit'
).divide(size, axis=0)

# CAC par canal
cac_by_channel = users.groupby('channel')['cac'].mean()
print('CAC par canal :')
print(cac_by_channel)
print('\nLTV cumulé par client et par cohorte :')
print(ltv_matrix.round(1))
```

On obtient deux choses. D'abord, le CAC par canal, pour voir ce que coûte un client selon chaque source. Ensuite, une matrice triangulaire de LTV cumulé, où `ltv_matrix.loc['2024-01', 1]` est le profit de la cohorte de janvier au premier mois d'existence.

Prenons les chiffres hypothétiques du calcul ci-dessus. Le canal `paid` a un CAC = 500 ₽, `organic` — 0 ₽. Le LTV cumulé au premier mois de la cohorte de janvier est de 600 ₽. On pourrait croire que le canal `paid` est déjà rentable : 600 > 500. Mais au M2, le LTV cumulé diverge selon les utilisateurs : certains ont repassé commande, d'autres sont partis. Au M3, le LTV cumulé est de 1 250 ₽ dans une cohorte et de 400 ₽ dans une autre.

Interprétation :

- Le canal `paid` s'amortit sur un horizon de 1 à 2 mois pour les cohortes « fortes » et ne s'amortit pas pour les « faibles ». Ce n'est pas un problème du canal — c'est un problème de sélection de l'audience. Hypothèse : affiner le ciblage.
- Le canal `organic` s'amortit toujours, car CAC = 0. Mais son volume est limité, et ne compter que sur lui revient à brider la croissance.
- Payback period pour le canal `paid` sur une cohorte « forte » : 1 mois. Sur une « faible » : il n'arrive jamais. Cela signifie qu'un LTV:CAC = 3:1 en moyenne sur le canal `paid` est une fausse sécurité : la moyenne masque les cohortes déficitaires.

Conclusion qui n'apparaît pas dans l'agrégat : le canal `paid` ne fonctionne que pour une partie des cohortes. Sans analyse par cohortes, cela serait resté caché derrière un LTV:CAC « moyen » de 2:1, et la décision aurait été « augmenter le budget du canal `paid` ». La bonne décision est de segmenter l'audience avant de passer à l'échelle.

## Pièges classiques

Le LTV n'est pas un chiffre « vrai », c'est une prévision. Il dépend de l'horizon, de la manière dont vous calculez l'attrition et de la marge que vous retenez. Plusieurs erreurs reviennent plus souvent que d'autres :

- **Le LTV « ment » sur les jeunes cohortes.** Le LTV cumulé d'une cohorte récente est toujours bas — simplement parce que peu de temps s'est écoulé. L'extrapoler sur le cycle de vie complet est une erreur : vous projetez linéairement ce qui décrit en réalité une courbe décroissante. Pour estimer le LTV d'une cohorte qui a vécu 2 mois, attendez ou utilisez un modèle de décroissance (courbe de rétention → intégrale), mais ne calculez pas « LTV mensuel × 12 ».
- **Confondre payback et LTV:CAC.** « LTV:CAC = 3:1, donc tout va bien » — non. Si le payback est de 18 mois, le business immobilise des fonds pendant un an et demi, et tout changement de marché durant cette période transforme 3:1 en 1:1. Payback et LTV:CAC mesurent deux choses différentes : le premier la vitesse de retour, le second la rentabilité complète. Calculez les deux.
- **Ne pas segmenter les unités par canal et par période.** Les conversions diffèrent selon les canaux. Additionner Yandex Direct et le programme de parrainage en un seul CAC donne une moyenne qui ne décrit aucun des deux canaux. Calculez CAC et LTV séparément pour chaque source de trafic.
- **Ne pas inclure la publicité dans les coûts.** Si l'on calcule le LTV comme un revenu sans déduire le CAC, on obtient « le client a rapporté 1 000 ₽ ». Mais si 1 200 ₽ ont été dépensés pour l'acquérir, l'unité est déficitaire. Le LTV est un profit, non un revenu.
- **Inclure tout le stock, et non les produits vendus.** Si 200 unités ont été achetées et 120 vendues, les coûts variables doivent être calculés sur les 120 vendues. Sinon, le coût de revient unitaire est sous-estimé et le LTV surestimé.
- **ARPU ≠ ARPPU.** ARPU se divise par tous les utilisateurs, ARPPU uniquement par les payeurs. Les mélanger produit une erreur égale au multiple du taux de conversion en achat. Si la conversion est de 6 %, ARPU = ARPPU × 0.06 — un écart d'un facteur 16.

## Conclusions

L'unit economics n'est pas un rapport final pour l'investisseur, mais un outil de travail de l'analyste. Sa valeur ne tient pas à un seul chiffre LTV:CAC, mais au fait qu'elle oblige à distinguer par canal, par cohorte et par période — et à voir où le produit gagne de l'argent et où il en brûle.

Le set minimal pour démarrer : calculez le CAC par canal, construisez la matrice de profit cumulé par cohorte, évaluez le payback séparément pour chaque cohorte. Si le payback survient sur un horizon de 2 à 3 mois pour la majorité des cohortes, le produit est scalable. Si le payback ne survient jamais pour un tiers des cohortes, la mise à l'échelle accélérera les pertes, et ce qu'il faut réparer, ce n'est pas le marketing, mais le produit ou la sélection de l'audience.

Le LTV est une prévision, non un fait. Tout chiffre de LTV comporte un intervalle de confiance, et plus l'horizon d'observation est court, plus cet intervalle est large. Pour les jeunes cohortes, travaillez avec le payback, pour les matures avec LTV:CAC. Et ne les fusionnez jamais en une seule métrique : elles répondent à des questions différentes.
