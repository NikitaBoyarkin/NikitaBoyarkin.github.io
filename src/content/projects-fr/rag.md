---
title: Banc d’évaluation RAG — métriques de recherche et de génération
description: "Pipeline RAG avec banc d’évaluation hors ligne : rappel@5 et MRR à 1,00 sur 20 questions, exactitude 0,37, et 0,00 sur un jeu témoin de ratés. TF-IDF, aucune clé d’API."
star:
  situation: "Une démonstration RAG se montre facilement et se mesure mal : on ne sait pas si c’est la recherche ou la génération qui échoue, ni si le résultat se reproduit"
  task: "Construire un pipeline doté d’un banc d’évaluation hors ligne qui sépare les métriques de recherche de celles de génération et tourne sans clé d’API"
  action: "Un index TF-IDF sur le corpus de concepts, un top-k en cosinus, un répondeur extractif déterministe ; un modèle de langue se branche derrière un drapeau et le banc reste le même"
  result: "Rappel@5 et MRR à 1,00 sur 20 questions et 0,00 sur un jeu témoin de 11 ratés de recherche (MRR@all 0,12) — la métrique peut donc chuter ; exactitude 0,37 pour la base hors ligne, fidélité à 1,00 par construction extractif"
track: analytics
hero: images/rag.svg
ogImage: /images/og/rag.png
impact:
  - "Rappel@5 et MRR à 1,00, précision@5 à 0,20 sur 20 questions étiquetées"
  - "Un témoin négatif de 11 questions : le document attendu est vérifié hors du top 5 (rangs 6 à 12), où les mêmes métriques lisent 0,00 et MRR@all 0,12 — la profondeur du raté survit"
  - "Fidélité à 1,00 pour la base hors ligne — un invariant extractif (la réponse est prise dans le contexte), pas une mesure ; noter une vraie génération demande le drapeau LLM"
  - "Exactitude 0,37 par recouvrement de Jaccard avec la réponse attendue ; le modèle de langue améliore la génération tandis que la recherche reste fixe"
  - "Tourne de bout en bout sans aucune clé : TF-IDF et repli extractif, reproductible"
  - "10 tests pytest : index, recherche, ancrage, résumé d’évaluation, et quatre qui tiennent le pouvoir discriminant du jeu témoin"
tools:
  - Python
  - scikit-learn
  - pandas / NumPy
  - TF-IDF
  - pytest
  - uv
github: https://github.com/NikitaBoyarkin/rag-eval-harness
updated: 2026-11-01
date: 2026-10-10
demo: demos/rag/index.html
diagram: "diagrams/rag-eval-harness.html"
diagramLabel: "Schéma de flux de données"
related:
  - /projects/causal/
  - /projects/ml/
  - /projects/python/
---

## Situation

Un pipeline RAG se démontre sur une question chanceuse et se mesure très mal. On ne sait pas où la qualité se perd — dans la recherche documentaire ou dans la génération de la réponse — ni si le résultat se reproduit sans services externes. Sans banc d’évaluation hors ligne, tout « ça s’est amélioré » reste une impression.

## Tâche

Construire un système RAG de bout en bout, chaque couche mesurée séparément : métriques de recherche (rappel@k, MRR, précision@k) sur un jeu de questions étiquetées, et métriques de génération (fidélité, exactitude de la réponse). Le banc doit tourner sans aucune clé d’API et rester inchangé quand un modèle de langue est branché.

## Actions

Le corpus compte 12 fiches de concepts analytiques (test A/B, CUPED, uplift, rétention, churn, RFM, entonnoir, LTV, attribution, cohorte, DAU/MAU, fonctions de fenêtre SQL), découpées et indexées en TF-IDF avec des n-grammes de 1 à 2.

- **Recherche.** Top-k en cosinus sur la matrice TF-IDF, sans dépendance lourde, entièrement hors ligne ; un moteur d’embeddings peut être substitué sans toucher au code d’évaluation.
- **Génération.** Un modèle de langue ancré dans le contexte retrouvé si une clé existe, sinon un repli extractif déterministe qui renvoie la phrase la plus pertinente du document de tête. Les deux chemins produisent le même enregistrement, donc l’évaluation reste reproductible hors ligne.
- **Évaluation.** 20 questions étiquetées avec document et réponse attendus, plus un témoin négatif de 11 questions dont le document attendu tombe hors du top 5.

| Métrique | Jeu facile (20 questions) | Témoin (11 questions) |
|---|---|---|
| rappel@5 | 1,00 | 0,00 |
| MRR | 1,00 | 0,00 |
| MRR@all (classement complet) | 1,00 | 0,12 |
| précision@5 | 0,20 | 0,00 |
| fidélité (invariant extractif) | 1,00 | 1,00 |
| exactitude | 0,37 | 0,07 |

Les deux blocs exécutent le même code de métrique au même k ; seules les questions changent.

## Résultat

La recherche est parfaite sur ce corpus : rappel@5 et MRR à 1,00, le document attendu est premier sur les 20 questions — TF-IDF suffit à cette échelle et avec cette séparation thématique. La base extractive est ancrée par construction et atteint 0,37 d’exactitude par recouvrement de jetons.

Mais 1,00 seul ne prouve rien : sur un jeu saturé, la métrique ne peut pas chuter. D’où le jeu témoin, 11 questions reformulées sans le vocabulaire de leur document attendu. Chaque candidat a été passé dans le moteur réel et conservé seulement si le document attendu tombait effectivement hors du top 5, aux rangs 6 à 12. Là, le rappel@5 lit 0,00, tandis que le MRR@all — rang réciproque sur le classement complet — lit 0,12 contre 1,00 : la métrique distingue un quasi-raté au rang 6 d’un raté au rang 12.

La fidélité ne voit pas un échec de recherche : elle reste à 1,00 sur le témoin aussi, parce que la réponse extractive est toujours une sous-chaîne littérale — d’un mauvais document. Seule l’exactitude réagit : 0,37 → 0,07.

## Limites

La fidélité est ici un indicateur d’ancrage (jetons de la réponse présents dans le contexte), pas un contrôle de vérité : une réponse peut être ancrée et fausse. L’exactitude par Jaccard est sensible à la formulation, donc un score bas n’est pas toujours une erreur. Le corpus est petit (12 fiches), donc le rappel@5 de 1,00 est une propriété de ce jeu et non une promesse sur des données réelles ; le témoin montre que la métrique peut chuter mais ne remplace pas une mesure sur un vrai corpus. Avec 12 fiches et un seul document attendu par question, rappel@5 et précision@5 sont binaires dans la fenêtre, la profondeur d’un raté ne se lisant que dans le MRR@all.

## Documentation

Version française courte : l’étude complète (mesures, code, limites) est dans la [version anglaise](https://nikitaboyarkin.github.io/en/projects/rag/).

- [GitHub → rag-eval-harness](https://github.com/NikitaBoyarkin/rag-eval-harness)
