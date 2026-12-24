---
title: "CUPED"
description: "CUPED réduit la variance d'une métrique avec une covariable pré-expérience, pour la même estimation d'effet à erreur standard plus faible."
aka: ["CUPED", "variance reduction"]
category: experiment
tags: ["ab-testing", "statistics"]
related: ["/glossary/srm/", "/glossary/p-value/", "/glossary/statistical-power/", "/glossary/mde/", "/projects/causal/"]
keywords: ["CUPED", "variance", "covariate"]
updated: 2026-10-01
---

## Définition

CUPED (Controlled-experiment Using Pre-Experiment Data) réduit la variance d'une métrique à l'aide d'une covariable mesurée avant l'expérience. Une partie de la dispersion d'une métrique s'explique par le comportement antérieur de l'utilisateur ; soustraire la composante prédite à partir de lui donne la même estimation d'effet non biaisée, avec une erreur standard plus faible.

## Comment calculer

La métrique ajustée est $\tilde{Y} = Y - \theta (X - \bar X)$, où $X$ est la même métrique ou un proxy mesuré avant le lancement et $\theta = \operatorname{Cov}(Y, X)/\operatorname{Var}(X)$. Le $\theta$ optimal retire $\rho^2$ de la variance, donc l'erreur standard se réduit d'environ $\sqrt{1-\rho^2}$. À $\rho = 0.7$, cela fait environ 30 % d'échantillon économisé.

## Pièges

$X$ doit être pré-expérience et indépendant du traitement, sinon l'estimation est biaisée. La corrélation doit être stable entre les bras ; si la pré-période ne ressemble pas à la fenêtre de test, $\theta$ ajuste du bruit. Pour les métriques de ratio, la covariance se calcule via la méthode delta, pas directement.
