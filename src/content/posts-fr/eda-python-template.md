---
title: "Modèle d'EDA avec code : une analyse exploratoire orientée produit"
date: 2026-08-27
category: guide
image: /images/og/eda-python-template.png
tags:
  - python
  - pandas
  - eda
excerpt: "Un modèle reproductible d'analyse exploratoire avec pandas, numpy et seaborn : du schéma des données aux hypothèses produit. Le code que je recopie dans chaque nouveau projet pour ne pas oublier les vérifications clés."
related:
  - /posts/reproducible-data-pipelines/
  - /projects/streamlit/
  - /projects/sql/
keywords:
  - eda python
  - pandas
  - analyse exploratoire
  - modèle eda
  - analyste produit
draft: false
---

## Version courte

L'EDA n'est pas un prétraitement avant un modèle, c'est le premier dialogue avec les données. Tant que vous ne connaissez pas la forme des distributions, le mécanisme des valeurs manquantes ni les segments au comportement anormal, toute métrique que vous calculez reste une supposition.

Voici le modèle que je lance dans chaque nouveau projet : chargement, nettoyage, distributions, relations, temps, hypothèses. Le code est reproductible, avec une graine fixée, et relié à des questions produit à chaque étape.

## Chargement et schéma des données

La première étape n'est pas un graphique, mais la compréhension de la dimension et des types. Je charge les données, je fixe la graine pour la reproductibilité et je décris aussitôt les variables dans un dictionnaire séparé. Ce dictionnaire fait gagner une heure quand on revient au jeu de données une semaine plus tard.

```python
import warnings
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
from scipy import stats

warnings.filterwarnings("ignore")
sns.set(style="whitegrid")
plt.rcParams["figure.figsize"] = (10, 6)

RNG = np.random.default_rng(42)  # déterminisme pour la synthétique et le bootstrap

# Chargement. Pour vos données : pd.read_csv("data/events.csv", sep="\t", parse_dates=["ts"])
df = sns.load_dataset("titanic").copy()
print("Dimensions :", df.shape)
df.head(10)
```

Juste après le chargement : `info()` et `describe(include="all")`. Le premier montre les types et les valeurs manquantes, le second un résumé statistique de toutes les colonnes, y compris catégorielles.

```python
df.info()
df.describe(include="all").T
```

En parallèle, je compose un dictionnaire des variables. Ce peut être un bloc markdown dans le notebook ou un fichier YAML séparé à côté des données :

```markdown
| Variable     | Type     | Description                                   |
|--------------|----------|-----------------------------------------------|
| user_id      | int      | Identifiant unique de l'utilisateur            |
| event        | str      | Nom de l'événement                             |
| ts           | datetime | Horodatage de l'événement (UTC)                |
| session_id   | str      | Identifiant de session                         |
| revenue      | float    | Revenu en USD, 0 pour les événements gratuits  |
| platform     | str      | Plateforme : web / ios / android               |
```

La question produit de cette étape : quels événements attendons-nous de voir, et la liste réelle des événements correspond-elle à ce qui est envoyé en production ? Si l'export contient des événements absents du catalogue, c'est soit un bug d'import, soit un nouvel événement dont la documentation a été oubliée.

Dans les [pipelines de données reproductibles](/posts/reproducible-data-pipelines/), j'ai déjà expliqué pourquoi le catalogue d'événements constitue la source unique de vérité.

## Nettoyage : valeurs manquantes, doublons, types

La qualité des données détermine directement la justesse des conclusions. D'abord les doublons, puis les valeurs manquantes, puis la conversion des types. Je compte les doublons complets, et non sur un sous-ensemble de colonnes : les doublons complets de lignes signalent souvent un double envoi d'événement, c'est un signal utile, pas simplement du bruit.

```python
print(f"Doublons complets : {df.duplicated().sum()}")
df = df.drop_duplicates().reset_index(drop=True)
```

J'évalue les valeurs manquantes en pourcentage du volume total et je les trie par ordre décroissant. L'objectif n'est pas seulement de les repérer, mais d'en comprendre le mécanisme : MCAR (totalement aléatoires), MAR (dépendantes d'autres variables) ou MNAR (dépendantes de la valeur manquante elle-même). Cela oriente le choix de la stratégie.

```python
missing = df.isnull().sum().sort_values(ascending=False)
missing_pct = 100 * missing / len(df)
missing_df = pd.DataFrame({"count": missing, "pct": missing_pct})
print(missing_df[missing_df["count"] > 0])
```

Pour les variables numériques, j'impute par la médiane — elle est résistante aux valeurs aberrantes. Pour les variables catégorielles, par le mode. Mais je n'impute que si la valeur manquante doit réellement être comblée : parfois, l'absence est une catégorie à part entière porteuse de sens (« l'utilisateur n'est pas allé jusqu'à cette étape du tunnel »), et il vaut mieux la laisser telle quelle ou en faire une classe distincte.

```python
numeric_cols = df.select_dtypes(include=[np.number]).columns
categorical_cols = df.select_dtypes(include=["object", "category"]).columns

# Numériques — par la médiane
df[numeric_cols] = df[numeric_cols].fillna(df[numeric_cols].median())

# Catégorielles — par le mode, s'il y a des manquants
for col in categorical_cols:
    if df[col].isnull().any():
        df[col] = df[col].fillna(df[col].mode()[0])
```

Je convertis les types explicitement : les dates via `parse_dates` au chargement, les catégorielles à faible cardinalité via `astype("category")` (économie de mémoire et `groupby` plus rapide), les numériques via `pd.to_numeric(..., errors="coerce")` pour que les valeurs invalides deviennent NaN au lieu de casser toute la colonne.

```python
df["embarked"] = df["embarked"].astype("category")
df["age"] = pd.to_numeric(df["age"], errors="coerce")
```

Question produit : les valeurs manquantes dans un champ clé (par exemple `revenue` pour les utilisateurs payants) ne sont-elles pas le symptôme d'un bug de tracking ? Une valeur manquante dans `age` sur Titanic relève de MAR, alors qu'une valeur manquante dans `revenue` pour l'événement `purchase` est presque toujours un bug.

## Univarié : distributions et valeurs aberrantes

Les distributions montrent la forme des données : asymétrie, multimodalité, queues lourdes. Je construis les histogrammes de toutes les variables numériques d'un coup — un seul appel, vue rapide.

```python
df[numeric_cols].hist(bins=30, figsize=(12, 8))
plt.suptitle("Distribution des variables numériques")
plt.tight_layout()
plt.show()
```

Pour une métrique clé isolée : un histogramme avec KDE et un boxplot côte à côte. L'histogramme montre la forme, le boxplot les valeurs aberrantes et les quartiles.

```python
fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(14, 5))

sns.histplot(df["fare"], bins=30, kde=True, ax=ax1, color="steelblue")
ax1.set_title("Distribution du prix du billet")
ax1.set_xlabel("Fare")
ax1.set_ylabel("Fréquence")

sns.boxplot(x=df["fare"], ax=ax2, color="steelblue")
ax2.set_title("Boxplot : valeurs aberrantes dans fare")

plt.tight_layout()
plt.show()
```

Pour les variables catégorielles : `value_counts(normalize=True)`. Cela révèle immédiatement le déséquilibre des classes et les catégories rares qu'il faudrait regrouper dans « other ».

```python
for col in categorical_cols:
    print(f"\n{col} ({df[col].nunique()} valeurs uniques)")
    print(df[col].value_counts(normalize=True).head(10))
```

Je repère les valeurs aberrantes via l'IQR. Mais je ne les supprime pas automatiquement : je vérifie d'abord qu'il ne s'agit pas d'événements rares mais importants. Une valeur `fare > 500` sur Titanic correspond à un vrai prix de suite de luxe, pas à une erreur de saisie. En revanche, une valeur `session_duration > 3600` secondes est presque toujours un artefact technique (onglet laissé ouvert la nuit).

```python
def iqr_bounds(data, column, k=1.5):
    q1, q3 = data[column].quantile([0.25, 0.75])
    iqr = q3 - q1
    return q1 - k * iqr, q3 + k * iqr

lower, upper = iqr_bounds(df, "fare")
outliers = df[(df["fare"] < lower) | (df["fare"] > upper)]
print(f"Valeurs aberrantes dans fare : {len(outliers)} ({100 * len(outliers) / len(df):.1f} %)")
print(f"Bornes : [{lower:.2f}, {upper:.2f}]")
```

Question produit : quelle est la part saine d'utilisateurs intensifs (power users) ? Dans l'analyse de rétention, la queue de distribution correspond souvent aux clients les plus fidèles, et les supprimer comme valeurs aberrantes revient à perdre le segment le plus précieux.

## Bivarié : corrélations et segments

La matrice de corrélation donne un premier regard sur les relations. J'utilise uniquement les colonnes numériques, avec `annot=True` et `center=0` pour que les couleurs se lisent intuitivement.

```python
corr = df[numeric_cols].corr()
plt.figure(figsize=(10, 8))
sns.heatmap(corr, annot=True, fmt=".2f", cmap="coolwarm", center=0, linewidths=0.5)
plt.title("Matrice de corrélation")
plt.tight_layout()
plt.show()
```

La corrélation de Pearson ne capte que les relations linéaires. Pour les relations non linéaires et les relations de rang, il est utile de regarder du côté de Spearman ou de Kendall. Si la corrélation dépasse 0,8 entre deux variables, l'une des deux est probablement redondante pour le modèle.

```python
# Spearman pour les relations de rang (robuste aux valeurs aberrantes)
spearman = df[["age", "fare", "pclass"]].corr(method="spearman")
print(spearman)
```

Pour une relation catégorielle ↔ numérique : un boxplot par groupe. Il montre aussitôt si la distribution de la métrique diffère entre segments.

```python
plt.figure(figsize=(10, 5))
sns.boxplot(x="class", y="fare", data=df, palette="viridis")
plt.title("Prix du billet par classe")
plt.tight_layout()
plt.show()
```

Pour l'analyse par paires de plusieurs variables : `pairplot`, mais avec prudence, car c'est lent sur de grands jeux de données. Je choisis 4 à 5 variables clés et je colore selon la cible.

```python
sns.pairplot(df[["survived", "age", "fare", "pclass"]].dropna(),
             hue="survived", palette="Set1", diag_kind="kde")
plt.suptitle("Relations par paires", y=1.02)
plt.show()
```

Question produit : quels segments affichent une métrique anormale ? Une conversion mobile inférieure de 40 % à celle du desktop n'est pas une corrélation, c'est une hypothèse à investiguer séparément, et peut-être à tester par A/B.

## Temps et tendances

Si les données comportent un timestamp, je regarde systématiquement les séries temporelles. J'agrège par jour, semaine ou mois selon l'horizon des données. Je vérifie la saisonnalité (jour de la semaine, heure), les tendances et les jours anormaux.

```python
# On suppose une colonne ts de type datetime
# df["ts"] = pd.to_datetime(df["ts"])
# df["date"] = df["ts"].dt.date
# daily = df.groupby("date").size().rename("events").reset_index()

# Démo : série temporelle synthétique
dates = pd.date_range("2026-01-01", periods=90, freq="D")
events = RNG.poisson(200, 90) + np.arange(90) * 1.5  # tendance + bruit quotidien
daily = pd.DataFrame({"date": dates, "events": events})

plt.figure(figsize=(12, 5))
plt.plot(daily["date"], daily["events"], color="steelblue")
plt.title("Événements par jour")
plt.xlabel("Date")
plt.ylabel("Nombre d'événements")
plt.tight_layout()
plt.show()
```

Pour repérer les jours anormaux : une moyenne mobile et l'écart à celle-ci.

```python
window = 7
daily["ma"] = daily["events"].rolling(window=window, center=True).mean()
daily["resid"] = daily["events"] - daily["ma"]
threshold = daily["resid"].std() * 3
anomalies = daily[daily["resid"].abs() > threshold]
print(f"Jours anormaux : {len(anomalies)}")
print(anomalies)
```

Question produit : un pic ou une chute n'est-il pas la conséquence d'une release, d'une campagne marketing ou d'un bug ? Un seul jour anormal sans explication peut fausser complètement une métrique mensuelle.

## Hypothèses produit

Je formule les hypothèses avant d'avoir regardé tous les graphiques — sinon c'est du data dredging. Au minimum 2 à 3 hypothèses vérifiables, chacune avec une formulation nulle et une formulation alternative.

```python
# H1 : l'âge des survivants diffère de celui des non-survivants
# H0 : l'âge moyen est égal dans les deux groupes
survived = df.loc[df["survived"] == 1, "age"].dropna()
died = df.loc[df["survived"] == 0, "age"].dropna()
t_stat, p_value = stats.ttest_ind(survived, died, equal_var=False)
print(f"t={t_stat:.3f}, p={p_value:.4f}")
if p_value < 0.05:
    print("Différence significative au seuil de 0.05")
else:
    print("Aucune raison de rejeter H0")
```

Pour une relation catégorielle ↔ catégorielle : le khi-deux. Je vérifie si la part de survivants dépend de la classe ou du port d'embarquement.

```python
from scipy.stats import chi2_contingency

table = pd.crosstab(df["pclass"], df["survived"])
chi2, p, dof, expected = chi2_contingency(table)
print(f"chi2={chi2:.3f}, p={p:.6f}")
```

Pour les hypothèses produit, la p-value ne suffit pas : compte aussi la taille de l'effet. Un écart de 0,1 point de pourcentage de conversion peut être statistiquement significatif sur un million d'utilisateurs et pratiquement sans intérêt. C'est pourquoi je calcule toujours l'écart des moyennes ou l'effet relatif à côté de la p-value.

```python
diff = survived.mean() - died.mean()
rel_effect = diff / died.mean()
print(f"Différence des moyennes : {diff:.2f} ans")
print(f"Effet relatif : {rel_effect:+.1%}")
```

Question produit : les écarts trouvés sont-ils assez grands pour justifier un test A/B ou une modification du produit ? Une significativité statistique sans pertinence pratique relève du vernis académique.

## Liste de contrôle avant de conclure

Avant de fermer le notebook et de passer à la rédaction du rapport, je parcours une liste de contrôle. Chaque point est une vérification concrète, non une question d'humeur :

- Données chargées, dimension relevée, dictionnaire des variables rédigé.
- Types convertis : dates en `datetime`, catégorielles en `category`, nombres en `numeric`.
- Doublons comptés et traités (supprimés ou expliqués).
- Valeurs manquantes repérées, mécanisme évalué (MCAR / MAR / MNAR), stratégie choisie en connaissance de cause.
- Distributions tracées, forme évaluée, valeurs aberrantes repérées et expliquées (pas simplement supprimées).
- Variables catégorielles étudiées, catégories rares regroupées ou signalées.
- Corrélations calculées, multicolinéarité signalée.
- Série temporelle vérifiée, jours anormaux expliqués.
- Segments au comportement anormal consignés.
- 2 à 3 hypothèses formulées et testées, taille de l'effet calculée à côté de la p-value.
- Conclusions et prochaines étapes consignées dans un tableau : observation → action → responsable.

## Conclusions

- L'EDA commence par une question, pas par un graphique. Sans objectif métier ni hypothèse, l'exploration devient du data dredging — de belles images sans conclusions.
- Les valeurs manquantes ne sont pas du bruit, c'est un signal. Comprendre le mécanisme (MCAR / MAR / MNAR) importe plus que simplement remplir par la médiane ; un `dropna()` sans vérification fausse les conclusions.
- Les valeurs aberrantes ne sont pas des déchets. Vérifiez d'abord s'il ne s'agit pas d'un événement rare mais important (power user, client premium), puis décidez seulement de les retirer ou de les conserver.
- Corrélation ≠ causalité. La heatmap montre un lien, pas son sens. La causalité se vérifie par expérimentation, non par la matrice de Pearson.
- La segmentation fait la moitié de la valeur de l'EDA. Les agrégats masquent les anomalies : une conversion mobile inférieure de 40 % à celle du desktop n'apparaît que dans la coupe par plateforme.
- Une p-value sans taille d'effet ne donne que la moitié du résultat. Sur un grand jeu de données, la significativité statistique est presque toujours au rendez-vous ; la question est de savoir si le produit mérite d'être changé.
