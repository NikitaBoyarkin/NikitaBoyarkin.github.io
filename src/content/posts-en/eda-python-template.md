---
title: "EDA template with code: exploratory analysis the product way"
date: 2026-08-27
category: guide
image: /images/og/eda-python-template.png
tags:
  - python
  - pandas
  - eda
excerpt: "A repeatable exploratory analysis template in pandas, numpy and seaborn: from data schema to product hypotheses. The code I copy into every new project so I don't forget the essential checks."
related:
  - /posts/reproducible-data-pipelines/
  - /projects/streamlit/
  - /projects/sql/
keywords:
  - EDA python
  - pandas
  - exploratory data analysis
  - EDA template
  - product analyst
draft: false
---

## Short version

EDA isn't preprocessing before a model — it's the first conversation with the data. Until you know the shape of the distribution, the mechanism behind missing values, and the segments with anomalous behavior, any metric you compute is a guess.

Below is the template I run in every new project: loading, cleaning, distributions, relationships, time, hypotheses. The code is reproducible, with a fixed seed, and tied to product questions at every step.

## Loading and data schema

The first step isn't a chart — it's understanding dimensionality and types. I load the data, fix the seed for reproducibility, and immediately describe the variables in a separate dictionary. That dictionary saves an hour when you come back to the dataset a week later.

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

RNG = np.random.default_rng(42)  # determinism for synthetic data and bootstrap

# Loading. For your own data: pd.read_csv("data/events.csv", sep="\t", parse_dates=["ts"])
df = sns.load_dataset("titanic").copy()
print("Shape:", df.shape)
df.head(10)
```

Right after loading — `info()` and `describe(include="all")`. The first shows types and missing values, the second gives summary statistics for all columns, including categorical ones.

```python
df.info()
df.describe(include="all").T
```

In parallel I put together a variable dictionary. It can be a markdown block in the notebook or a separate YAML file next to the data:

```markdown
| Variable   | Type     | Description                                |
|------------|----------|--------------------------------------------|
| user_id    | int      | Unique user ID                             |
| event      | str      | Event name                                 |
| ts         | datetime | Event timestamp (UTC)                      |
| session_id | str      | Session ID                                 |
| revenue    | float    | Revenue in USD, 0 for free events          |
| platform   | str      | Platform: web / ios / android              |
```

The product question at this stage: which events do we expect to see at all, and does the actual event list match what production sends? If the export contains events missing from the catalog, that's either an import bug or a new event nobody documented.

In [reproducible data pipelines](/posts/reproducible-data-pipelines/) I already wrote about why the event catalog is the single source of truth.

## Cleaning: missing values, duplicates, types

Data quality directly determines whether conclusions are correct. First duplicates, then missing values, then type conversion. I count full duplicates rather than a subset of columns: fully duplicated rows often mean an event was sent twice, which is a useful signal, not just garbage.

```python
print(f"Full duplicates: {df.duplicated().sum()}")
df = df.drop_duplicates().reset_index(drop=True)
```

I assess missing values as a percentage of the total and sort in descending order. The goal isn't just to find them, but to understand the mechanism: MCAR (completely at random), MAR (depends on other variables), or MNAR (depends on the missing value itself). This determines the strategy.

```python
missing = df.isnull().sum().sort_values(ascending=False)
missing_pct = 100 * missing / len(df)
missing_df = pd.DataFrame({"count": missing, "pct": missing_pct})
print(missing_df[missing_df["count"] > 0])
```

For numeric variables I impute with the median — it's robust to outliers. For categorical ones, with the mode. But I only impute when the gap genuinely needs filling: sometimes a missing value is a meaningful category of its own ("the user didn't reach this funnel step"), and it's better to leave it as is or pull it into a separate class.

```python
numeric_cols = df.select_dtypes(include=[np.number]).columns
categorical_cols = df.select_dtypes(include=["object", "category"]).columns

# Numeric — median
df[numeric_cols] = df[numeric_cols].fillna(df[numeric_cols].median())

# Categorical — mode, if there are missing values
for col in categorical_cols:
    if df[col].isnull().any():
        df[col] = df[col].fillna(df[col].mode()[0])
```

I convert types explicitly: dates via `parse_dates` on load, low-cardinality categoricals via `astype("category")` (saves memory and speeds up groupby), numerics via `pd.to_numeric(..., errors="coerce")` so invalid values become NaN instead of breaking the whole column.

```python
df["embarked"] = df["embarked"].astype("category")
df["age"] = pd.to_numeric(df["age"], errors="coerce")
```

Product question: are missing values in a key field (say `revenue` for paying users) a symptom of a tracking bug? Missing `age` on Titanic is MAR, while missing `revenue` on a `purchase` event is almost always a bug.

## Univariate: distributions and outliers

Distributions show the shape of the data: skew, multimodality, heavy tails. I build histograms for all numeric variables at once — one call, quick overview.

```python
df[numeric_cols].hist(bins=30, figsize=(12, 8))
plt.suptitle("Distribution of numeric variables")
plt.tight_layout()
plt.show()
```

For a single key metric — a histogram with KDE plus a boxplot side by side. The histogram shows the shape, the boxplot shows outliers and quartiles.

```python
fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(14, 5))

sns.histplot(df["fare"], bins=30, kde=True, ax=ax1, color="steelblue")
ax1.set_title("Distribution of ticket fare")
ax1.set_xlabel("Fare")
ax1.set_ylabel("Frequency")

sns.boxplot(x=df["fare"], ax=ax2, color="steelblue")
ax2.set_title("Boxplot: outliers in fare")

plt.tight_layout()
plt.show()
```

Categorical variables — via `value_counts(normalize=True)`. That immediately reveals class imbalance and rare categories worth grouping into "other".

```python
for col in categorical_cols:
    print(f"\n{col} ({df[col].nunique()} unique)")
    print(df[col].value_counts(normalize=True).head(10))
```

I look for outliers via IQR. But I don't delete them automatically — first I check whether they're rare but important events. An outlier at `fare > 500` on Titanic is a real luxury ticket price, not a typo. An outlier at `session_duration > 3600` seconds is almost always a technical artifact (a tab left open overnight).

```python
def iqr_bounds(data, column, k=1.5):
    q1, q3 = data[column].quantile([0.25, 0.75])
    iqr = q3 - q1
    return q1 - k * iqr, q3 + k * iqr

lower, upper = iqr_bounds(df, "fare")
outliers = df[(df["fare"] < lower) | (df["fare"] > upper)]
print(f"Outliers in fare: {len(outliers)} ({100 * len(outliers) / len(df):.1f}%)")
print(f"Bounds: [{lower:.2f}, {upper:.2f}]")
```

Product question: what's the healthy share of power users? In retention analysis the tail of the distribution is often the most loyal customers, and dropping them as outliers means losing the most valuable segment.

## Bivariate: correlations and segments

The correlation matrix is the first look at relationships. I use numeric columns only, `annot=True`, `center=0` so the colors read intuitively.

```python
corr = df[numeric_cols].corr()
plt.figure(figsize=(10, 8))
sns.heatmap(corr, annot=True, fmt=".2f", cmap="coolwarm", center=0, linewidths=0.5)
plt.title("Correlation matrix")
plt.tight_layout()
plt.show()
```

Pearson correlation catches only linear relationships. For nonlinear and rank relationships it's worth looking at Spearman or Kendall. If correlation > 0.8 between two features, one of them is likely redundant for a model.

```python
# Spearman for rank relationships (robust to outliers)
spearman = df[["age", "fare", "pclass"]].corr(method="spearman")
print(spearman)
```

For categorical ↔ numeric relationships — a boxplot by group. It immediately shows whether the metric's distribution differs between segments.

```python
plt.figure(figsize=(10, 5))
sns.boxplot(x="class", y="fare", data=df, palette="viridis")
plt.title("Ticket fare by class")
plt.tight_layout()
plt.show()
```

For pairwise analysis of several variables — `pairplot`, but carefully: it's slow on large datasets. I pick 4–5 key variables and color by the target.

```python
sns.pairplot(df[["survived", "age", "fare", "pclass"]].dropna(),
             hue="survived", palette="Set1", diag_kind="kde")
plt.suptitle("Pairwise relationships", y=1.02)
plt.show()
```

Product question: which segments show an anomalous metric? Mobile conversion 40% lower than desktop isn't a correlation — it's a hypothesis for a separate investigation and possibly an A/B test.

## Time and trends

If the data has a timestamp, I always look at time series. I aggregate by day, week, or month depending on the data horizon. I check seasonality (day of week, hour), trends, and anomalous days.

```python
# Assuming there is a ts column of datetime type
# df["ts"] = pd.to_datetime(df["ts"])
# df["date"] = df["ts"].dt.date
# daily = df.groupby("date").size().rename("events").reset_index()

# Demo: synthetic time series
dates = pd.date_range("2026-01-01", periods=90, freq="D")
events = RNG.poisson(200, 90) + np.arange(90) * 1.5  # trend + daily noise
daily = pd.DataFrame({"date": dates, "events": events})

plt.figure(figsize=(12, 5))
plt.plot(daily["date"], daily["events"], color="steelblue")
plt.title("Events by day")
plt.xlabel("Date")
plt.ylabel("Number of events")
plt.tight_layout()
plt.show()
```

To spot anomalous days — a rolling mean and deviation from it.

```python
window = 7
daily["ma"] = daily["events"].rolling(window=window, center=True).mean()
daily["resid"] = daily["events"] - daily["ma"]
threshold = daily["resid"].std() * 3
anomalies = daily[daily["resid"].abs() > threshold]
print(f"Anomalous days: {len(anomalies)}")
print(anomalies)
```

Product question: is a spike or a dip the result of a release, a marketing campaign, or a bug? One unexplained anomalous day can completely skew a monthly metric.

## Product hypotheses

I formulate hypotheses before looking at all the charts — otherwise it's data dredging. At least 2–3 testable hypotheses, each with a null and an alternative formulation.

```python
# H1: the age of survivors differs from the age of those who died
# H0: mean age in the groups is equal
survived = df.loc[df["survived"] == 1, "age"].dropna()
died = df.loc[df["survived"] == 0, "age"].dropna()
t_stat, p_value = stats.ttest_ind(survived, died, equal_var=False)
print(f"t={t_stat:.3f}, p={p_value:.4f}")
if p_value < 0.05:
    print("Differences are significant at the 0.05 level")
else:
    print("No grounds to reject H0")
```

For categorical ↔ categorical — chi-square. I check whether the survival share depends on class or port of embarkation.

```python
from scipy.stats import chi2_contingency

table = pd.crosstab(df["pclass"], df["survived"])
chi2, p, dof, expected = chi2_contingency(table)
print(f"chi2={chi2:.3f}, p={p:.6f}")
```

For product hypotheses, the p-value isn't the only thing that matters — effect size does too. A 0.1 pp difference in conversion can be statistically significant on a million users and practically meaningless. So next to the p-value I always compute the difference in means or the relative effect.

```python
diff = survived.mean() - died.mean()
rel_effect = diff / died.mean()
print(f"Difference in means: {diff:.2f} years")
print(f"Relative effect: {rel_effect:+.1%}")
```

Product question: which of the differences found are large enough to justify launching an A/B test or changing the product? Statistical significance without practical significance is academic window-dressing.

## Checklist before wrapping up

Before I close the notebook and go write the report, I run through a checklist. Every item is a concrete check, not a mood:

- Data loaded, dimensionality recorded, variable dictionary written.
- Types converted: dates → datetime, categoricals → category, numbers → numeric.
- Duplicates counted and handled (removed or explained).
- Missing values found, mechanism assessed (MCAR / MAR / MNAR), strategy chosen deliberately.
- Distributions plotted, shape assessed, outliers found and explained (not simply removed).
- Categorical variables examined, rare categories merged or flagged.
- Correlations computed, multicollinearity flagged.
- Time series checked, anomalous days explained.
- Segments with anomalous behavior recorded.
- 2–3 hypotheses formulated and tested, effect size computed alongside the p-value.
- Conclusions and next steps written into a table: observation → action → owner.

## Takeaways

- EDA starts with a question, not a chart. Without a business task or hypothesis, exploration turns into data dredging — pretty pictures with no conclusions.
- Missing values aren't noise, they're a signal. Understanding the mechanism (MCAR / MAR / MNAR) matters more than simply filling with the median; `dropna()` without checking distorts conclusions.
- Outliers aren't garbage. First check whether it's a rare but important event (power user, premium customer), and only then decide whether to remove it or keep it.
- Correlation ≠ causation. A heatmap shows a relationship, not its direction. Causality is tested with an experiment, not a Pearson matrix.
- Segmentation is half the value of EDA. Aggregates hide anomalies: mobile conversion 40% lower than desktop is only visible when split by platform.
- A p-value without effect size is half a result. Statistical significance on a large dataset is almost always there; the real question is whether it's worth changing the product for.
