---
title: "Streamlit en un week-end : un prototype de tableau de bord sans système BI"
date: 2026-08-27
category: guide
image: /images/og/streamlit-dashboard-prototype.png
tags:
  - streamlit
  - dashboard
  - python
excerpt: "Le client veut voir les métriques après-demain, mais il n'existe aucun système BI — ou bien il est trop lourd. Streamlit comble exactement cet écart : un prototype de tableau de bord en un week-end, que l'on peut présenter via un lien vivant."
related:
  - /projects/streamlit/
  - /posts/dashboards-that-dont-lie/
  - /posts/reproducible-data-pipelines/
  - /projects/sales-calls/
keywords:
  - tableau de bord Streamlit
  - prototype de tableau de bord
  - tableau de bord Python
draft: false
---

## Version courte

Il arrive toujours la même situation à tout analyste produit : une partie prenante demande de « montrer les métriques » dès mercredi, alors qu'il n'existe pas de système BI complet, ou bien qu'il est configuré pour d'autres rapports, ou encore qu'il impose une semaine de validations.

Les options habituelles sont alors les suivantes : bricoler un notebook avec des graphiques (impossible à montrer à distance), exporter un Excel (pas de filtrage interactif) ou attendre le BI (trop tard). Streamlit couvre une quatrième voie : un tableau de bord interactif et fonctionnel en un week-end, accessible par un lien et ne demandant rien d'autre que Python.

Il s'agit ici précisément d'un prototype, et non d'un remplacement du BI. Streamlit ne surpassera pas Tableau ou Power BI pour la production de rapports à des centaines d'utilisateurs.

Mais il gagne là où il faut aller vite : montrer un entonnoir sur des données synthétiques au client, tester une hypothèse de segmentation en interactif, animer une revue des métriques en équipe.

Voici les patrons que j'utilise pour éviter que le prototype ne se transforme en dette technique, ainsi que les limites qu'il vaut mieux connaître avant de commencer.

## Quand choisir un prototype plutôt qu'un système BI

Un système BI, c'est de l'infrastructure : sources, couches d'agrégation, droits d'accès, calendriers de rafraîchissement. Il convient lorsque les métriques sont stabilisées et doivent être diffusées régulièrement à un large public. Le prototype répond à une autre question : vérifier quelles métriques sont réellement nécessaires et les valider avec le commanditaire avant qu'elles n'entrent dans le pipeline de production.

Scénarios typiques où un prototype Streamlit est plus pertinent qu'un BI :

- **Pre-sales et démo.** Le client veut « toucher » le tableau de bord avant de signer le contrat. Un lien vers une application vivante est plus convaincant que des captures d'écran Figma.
- **Hypothèse de segmentation.** Une segmentation RFM ou une analyse de cohortes demande plusieurs itérations avec des filtres. Dans un BI, chaque itération passe par une demande de modification de vue ; dans Streamlit, on modifie le code et on recharge la page.
- **Validation des définitions.** « Utilisateur actif = ≥ 1 session ou ≥ 1 événement ? » Le débat se règle non pas dans Jira, mais avec deux boutons dans la barre latérale du prototype.
- **Revue interne des métriques.** L'équipe d'analystes regarde le même entonnoir dans la même interface et débat des chiffres, plutôt que de savoir qui a quel Excel ouvert.

Critère principal : si la métrique est encore en cours de définition, le prototype est pertinent. Si la métrique est déjà calculée dans le pipeline et consultée chaque jour par une centaine de personnes, il faut un BI et Streamlit est superflu.

## Une application minimale en une soirée

Une application Streamlit minimale et fonctionnelle tient en un fichier, avec pandas et plotly. Aucun framework, aucun bundler, aucun front-end. Voici le modèle à partir duquel je commence : chargement des données, filtres latéraux, ligne de KPI et un graphique.

```python
# app.py — prototype minimal de tableau de bord
import pandas as pd
import plotly.express as px
import streamlit as st

st.set_page_config(page_title="Prototype RFM", layout="wide",
                   initial_sidebar_state="expanded")


@st.cache_data
def load_data():
    return pd.read_csv("data/rfm.csv")


df = load_data()

# Filtres dans la barre latérale
st.sidebar.title("Filtres")
segments = st.sidebar.multiselect(
    "Segments :", df["segment"].unique(), default=df["segment"].unique()
)
monetary_range = st.sidebar.slider(
    "Revenu :", int(df["monetary"].min()),
    int(df["monetary"].max()),
    (int(df["monetary"].min()), int(df["monetary"].max())),
)

df_filt = df[
    df["segment"].isin(segments)
    & df["monetary"].between(*monetary_range)
]

# KPI et graphique
st.title("Analyse RFM des clients")
k1, k2, k3 = st.columns(3)
k1.metric("Clients", f"{len(df_filt):,}")
k2.metric("Revenu moy.", f"{df_filt['monetary'].mean():,.0f} ₽")
k3.metric("Fréquence moy.", f"{df_filt['frequency'].mean():.1f}")

seg_counts = df_filt["segment"].value_counts().reset_index()
seg_counts.columns = ["segment", "count"]
fig = px.bar(seg_counts, x="segment", y="count", color="segment")
st.plotly_chart(fig, use_container_width=True)
```

Le lancement tient en une commande, le navigateur s'ouvre tout seul :

```bash
pip install streamlit pandas plotly
streamlit run app.py
```

Cela peut déjà être montré au client : les filtres fonctionnent, le graphique se reconstruit, le lien `localhost:8501` se capture en image pour une présentation. Ensuite viennent les précisions : structure de l'application, mise en cache, déploiement.

## Multipage : une navigation sans douleur

Quand le prototype grossit jusqu'à réunir entonnoir, rétention et revenu dans un seul fichier, le code devient une interminable toile illisible. Depuis la version 1.30, Streamlit prend en charge la navigation multipage native via `st.navigation` — sans routage, sans Flask, sans dossier bricolé. Dans le projet réel [Product Analytics Dashboard](/projects/streamlit/), j'utilise précisément ce patron : un fichier d'entrée et cinq pages-modules.

```python
# app.py — point d'entrée du tableau de bord multipage
import streamlit as st

st.set_page_config(
    page_title="Product Analytics", page_icon="📊",
    layout="wide", initial_sidebar_state="expanded",
)

overview = st.Page("pages/overview.py", title="Overview", icon="🏠")
funnel = st.Page("pages/funnel.py", title="Funnel", icon="🪣")
retention = st.Page("pages/retention.py", title="Retention", icon="🔁")
revenue = st.Page("pages/revenue.py", title="Revenue", icon="💰")

pg = st.navigation(
    [overview, funnel, retention, revenue],
    position="sidebar",
)
st.sidebar.divider()
st.sidebar.caption("SaaS dataset • 8 000 users • 2024–2025")
pg.run()
```

Chaque page est un `.py` distinct dans le dossier `pages/`, avec son titre et ses widgets. Avantages : des fichiers courts, chaque modification ne recharge que la page courante, et la navigation arrive automatiquement dans la barre latérale. Pour un prototype, cela signifie qu'on peut ajouter des sections au fil des validations avec le client sans casser le reste.

## @st.cache_data : calculer une fois, afficher plusieurs fois

Le piège classique du débutant : charger et recalculer les données à chaque moindre action sur un widget. Un filtre bouge — tout le pipeline redémarre et la page se fige pendant 10 secondes. `@st.cache_data` résout ce problème : la fonction décorée s'exécute une seule fois pour un jeu d'arguments donné, et le résultat est mis en cache puis réutilisé.

```python
# data.py — génération et mise en cache du jeu de données
import numpy as np
import pandas as pd
import streamlit as st


@st.cache_data(show_spinner="Préparation des données…")
def get_data() -> dict[str, pd.DataFrame]:
    rng = np.random.default_rng(42)
    n = 8000
    users = pd.DataFrame({
        "user_id": [f"u{i:05d}" for i in range(n)],
        "signup_date": pd.date_range("2024-01-01", periods=n, freq="h"),
        "channel": rng.choice(
            ["organic", "paid_search", "social"], size=n, p=[0.5, 0.3, 0.2]
        ),
    })
    # ... événements, abonnements
    return {"users": users}  # и т.д.
```

Règles que je garde en tête :

- **Le chargement et les agrégations lourdes sont mis en cache.** `load_data()`, `cohort_retention_matrix()`, `funnel_counts()` — tout passe sous le décorateur.
- **Le filtrage n'est pas mis en cache.** Il est léger et dépend de l'état des widgets — le mettre en cache n'a aucun sens.
- **Les arguments de la fonction = clé du cache.** Modifier un argument déclenche un recalcul. C'est pourquoi on passe aux fonctions lourdes des paramètres simples (période, segment), et non le DataFrame entier.
- **`show_spinner` relève de l'expérience utilisateur.** Le client voit « Préparation des données… » au lieu d'un blocage silencieux.

Si le prototype dépasse quelques milliers de lignes dans le cache, il vaut la peine de passer à `@st.cache_resource` pour les objets qui n'ont pas besoin d'être sérialisés (connexions à une base de données, modèles).

## Widgets de filtrage et réagencement des données

Dans Streamlit, les widgets servent à la fois de filtres et de moyen de valider rapidement des définitions. Une barre latérale avec `multiselect`, `slider`, `date_input` transforme un rapport statique en une interface interactive où la partie prenante répond elle-même à ses questions.

Mais il y a une limite à ne pas franchir : un tableau de bord ne doit pas recalculer les agrégats, il doit seulement les réagencer. Plus sur ce principe dans [« Les tableaux de bord qui ne mentent pas »](/posts/dashboards-that-dont-lie/).

Mauvais patron : le tableau de bord recalcule la rétention à partir des événements bruts à chaque clic. Bon patron : le pipeline a calculé les agrégats une fois, le tableau de bord lit un parquet et filtre selon les axes. Dans un prototype, cela se simplifie : l'agrégation lourde vit dans une fonction mise en cache, et les widgets ne font que découper un DataFrame déjà prêt.

```python
# pages/funnel.py — page de l'entonnoir avec filtres
import pandas as pd
import plotly.express as px
import streamlit as st
from data import get_data

d = get_data()
users, events = d["users"], d["events"]

st.sidebar.title("Coupes")
channel = st.sidebar.multiselect(
    "Canal :", users["channel"].unique(), default=users["channel"].unique()
)

uids = users[users["channel"].isin(channel)]["user_id"]
ev = events[events["user_id"].isin(uids)]

steps = ["app_open", "signup", "activate", "start_trial", "subscribe"]
counts = {s: int(ev.loc[ev["event_name"] == s, "user_id"].nunique())
          for s in steps}

st.title("Entonnoir d'activation")
c1, c2, c3 = st.columns(3)
c1.metric("Inscriptions", f"{counts['signup']:,}")
c2.metric("Activations", f"{counts['activate']:,}")
c3.metric("Paiements", f"{counts['subscribe']:,}")

fig = px.bar(
    x=list(counts.keys()), y=list(counts.values()),
    labels={"x": "Étape", "y": "Utilisateurs"},
)
st.plotly_chart(fig, use_container_width=True)
```

Ici, `get_data()` de `data.py` est mis en cache, le filtrage par canal est une opération légère sur un DataFrame déjà chargé, et l'agrégation de l'entonnoir se réduit à un simple `groupby`. Le tableau de bord ne recalcule pas les métriques depuis zéro, il réagence les données prêtes selon les découpes. Cela garde le prototype rapide et honnête : les mêmes chiffres sur chaque page.

## Déployer en 5 minutes

Un prototype qui ne vit que sur `localhost` ne fait que la moitié du travail. Streamlit Community Cloud rend le déploiement gratuit et rapide : dépôt GitHub → `share.streamlit.io` → choix de `app.py` → URL vivante en une minute.

Check-list de déploiement que j'utilise :

- `requirements.txt` avec versions figées : `streamlit==1.45.*`, `pandas==2.*`, `plotly==5.*`. Sans épinglage, l'API de Streamlit casse parfois entre deux versions mineures.
- `app.py` à la racine, ou chemin indiqué explicitement dans l'interface de déploiement.
- Données soit dans le dépôt (pour les données synthétiques), soit connectées via `st.secrets` (pour les sources réelles). Aucun jeton codé en dur dans le code.
- `.streamlit/config.toml` pour le thème et le titre, si l'on veut du branding.

Alternative pour les prototypes privés : Docker sur un serveur interne ou Render. Streamlit Community Cloud est public, on ne peut donc pas y déposer de vraies données clients ; il convient pour une démo interne. Pour les données sensibles, mieux vaut lancer un conteneur à l'intérieur du réseau de l'entreprise.

## Où Streamlit montre ses limites

Le prototype est bon tant qu'il reste un prototype. Voici les seuils au-delà desquels Streamlit passe de l'accélérateur au frein :

- **Performance sur de grands volumes.** Tout ce qui entre dans `@st.cache_data` vit en mémoire dans le processus. Un jeu de données de plusieurs centaines de mégaoctets pose déjà problème, des gigaoctets — certainement pas. Solution : agréger au niveau SQL/parquet avant Streamlit, ne pas traîner les événements bruts.
- **Interface complexe.** Composants personnalisés, glisser-déposer, tableaux complexes avec mise en forme conditionnelle — tout cela passe soit par des bibliothèques tierces (`streamlit-aggrid`), soit par `st.components.v1.html` avec du JS maison. Si l'UI commence à dominer les données, ce n'est déjà plus un prototype.
- **Multi-utilisateurs et droits.** Streamlit n'a pas d'authentification ni de modèle de rôles intégré. Acceptable pour un prototype interne ; non pour un tableau de bord à 50 utilisateurs avec des accès différenciés.
- **Mises à jour en temps réel.** L'auto-rafraîchissement existe (`st_autorefresh`), mais ce n'est pas du streaming. Si l'on a besoin de données fraîches à la seconde, mieux vaut regarder vers des outils spécialisés.
- **Versionnage et retours arrière.** Pas d'historique intégré des modifications du tableau de bord. Chaque déploiement est un commit git, mais le retour arrière se fait manuellement.

Principal signal qu'il faut remplacer le prototype : il est devenu un rapport quotidien pour l'équipe. Dès que l'on ouvre le tableau de bord par habitude, et non pour vérifier une hypothèse, c'est le signe qu'il faut déplacer les agrégats dans le pipeline et l'UI dans le BI.

## Conclusions

Streamlit est un outil pour un scénario étroit mais fréquent : montrer au client ou à l'équipe des métriques interactives en un week-end, tant que le système BI n'est pas configuré ou n'est pas pertinent. Il ne remplace ni le pipeline ni le BI — il comble l'écart entre « le notebook que personne n'ouvrira » et « le tableau de bord BI validé dans un mois ».

Les patrons qui gardent le prototype sain :

- **Multipage via `st.navigation`** — fichiers courts, pages indépendantes.
- **`@st.cache_data` sur le chargement et les agrégations lourdes** — aucun recalcul à chaque clic.
- **Réagencement, et non agrégation** — le tableau de bord filtre les données prêtes, ne recalcule pas les métriques. Plus de détails dans [« Les tableaux de bord qui ne mentent pas »](/posts/dashboards-that-dont-lie/).
- **Déploiement via Streamlit Community Cloud** pour les prototypes publics, Docker pour les prototypes internes.
- **Frontière honnête avec le BI** — le prototype devient un problème dès qu'il se transforme en rapport quotidien.

Un exemple fonctionnel de tableau de bord multipage avec entonnoir AARRR, cohortes et MRR se trouve dans [Product Analytics Dashboard](/projects/streamlit/). Et le pipeline de données reproductible sous le capot du prototype est un sujet à part dans [« Pipelines de données reproductibles »](/posts/reproducible-data-pipelines/).

Si la métrique est encore en formation et que le client veut la « toucher » — Streamlit. Si la métrique est stabilisée et consultée chaque jour — BI. La différence ne tient pas aux outils, mais au stade de maturité de la métrique.
