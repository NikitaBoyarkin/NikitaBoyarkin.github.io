// Curated Q&A corpus for the "Ask me" widget. Pure data — no Astro imports,
// no `withBase` (hrefs are relative; the component applies the base path).
// Unit-testable in isolation (see tests/lib/qa-corpus.test.ts).
//
// Each pair answers a question a recruiter or visitor might ask. `keywords`
// are match tokens in all three languages (lowercase, no punctuation). The
// component scores a typed query against `keywords` and renders the best
// match's answer plus its links.

export interface QALink {
  label: string;
  /** Relative path (no base) — the component wraps it with `withBase`. */
  href: string;
}

export interface QALocale {
  question: string;
  answer: string;
  links?: QALink[];
}

export interface QAPair {
  id: string;
  keywords: string[];
  ru: QALocale;
  en: QALocale;
  fr: QALocale;
}

export const QA_CORPUS: QAPair[] = [
  {
    id: "who",
    keywords: ["кто", "ты", "who", "about", "никита", "boyarkin", "nikita", "имя", "name", "представься", "английск", "english", "qui", "etes", "nomme", "presentation"],
    ru: {
      question: "Кто ты?",
      answer:
        "Я Никита Бояркин — Data Analyst / Product Analyst. Портфолио воспроизводимых аналитических проектов — эксперименты, retention, сегментация — с полной методологией и кодом. Создано из проектной работы, а не из найма. Специализация — SQL, Python и воспроизводимая статистическая методология (CUPED, AA-тесты, ship-gates).",
      links: [{ label: "Обо мне", href: "about/" }],
    },
    en: {
      question: "Who are you?",
      answer:
        "I'm Nikita Boyarkin — a Data Analyst / Product Analyst. Portfolio of reproducible analytics projects — experimentation, retention, segmentation — with full methodology and code. Built from project work, not from employment. Specialized in SQL, Python and reproducible statistical methodology (CUPED, AA-tests, ship-gates).",
      links: [{ label: "About me", href: "en/about/" }],
    },
    fr: {
      question: "Qui êtes-vous\u00a0?",
      answer:
        "Je suis Nikita Boyarkin — Data Analyst / Product Analyst. Un portfolio de projets d’analytique reproductibles — expérimentation, rétention, segmentation — avec la méthodologie complète et le code. Construit à partir de travaux de projet, non d’un emploi. Spécialisation\u00a0: SQL, Python et méthodologie statistique reproductible (CUPED, tests A/A, ship-gates).",
      links: [{ label: "À propos", href: "fr/about/" }],
    },
  },
  {
    id: "role",
    keywords: ["роль", "role", "вакансия", "job", "позиция", "position", "целишься", "target", "ищу", "looking", "poste", "postuler", "candidature", "recruteur", "recrutement", "vise", "viser"],
    ru: {
      question: "На какую роль целишься?",
      answer:
        "Открыт к Data Analyst / Product Analyst ролям. Сейчас активно готовлюсь к интервью в BI / DA / Product Analytics: SQL, pandas, алгоритмы и мок-собеседования.",
      links: [{ label: "Контакты", href: "contact/" }],
    },
    en: {
      question: "What role are you looking for?",
      answer:
        "Open to Data Analyst / Product Analyst roles. Currently preparing for BI / DA / Product Analytics interviews: SQL, pandas, algorithms and mock interviews.",
      links: [{ label: "Contact", href: "en/contact/" }],
    },
    fr: {
      question: "Quel poste visez-vous\u00a0?",
      answer:
        "Ouvert aux postes de Data Analyst / Product Analyst. Je prépare activement les entretiens BI / DA / Product Analytics\u00a0: SQL, pandas, algorithmes et entretiens blancs.",
      links: [{ label: "Contact", href: "fr/contact/" }],
    },
  },
  {
    id: "experience",
    keywords: ["опыт", "experience", "лет", "years", "стаж", "сколько", "parcours", "anciennete", "annees", "annee"],
    ru: {
      question: "Сколько у тебя опыта?",
      answer:
        "Не измеряю опыт годами найма — портфолио собрано из проектной работы. По объёму: 26 end-to-end SQL-кейсов на DuckDB, Volta (23 мини-проекта: funnel → A/B → retention → сегментация), RFM на 1 983 клиентах, churn-модель без утечек и causal/uplift-кейс. Данные синтетические, методология боевая: каждый кейс воспроизводится одной командой.",
      links: [{ label: "Проекты", href: "projects/" }],
    },
    en: {
      question: "How much experience do you have?",
      answer:
        "I don't count experience in years of employment — the portfolio is built from project work. By volume: 26 end-to-end SQL cases on DuckDB, Volta (23 sub-projects: funnel → A/B → retention → segmentation), RFM on 1,983 clients, a leakage-free churn model and a causal/uplift case. The data is synthetic, the methodology is production-grade: every case reproduces with one command.",
      links: [{ label: "Projects", href: "en/projects/" }],
    },
    fr: {
      question: "Quelle est votre expérience\u00a0?",
      answer:
        "Je ne mesure pas l’expérience en années d’emploi — le portfolio vient de travaux de projet. En volume\u00a0: 26 cas SQL de bout en bout sur DuckDB, Volta (23 sous-projets\u00a0: funnel → A/B → rétention → segmentation), une analyse RFM sur 1 983 clients, un modèle de churn sans fuite de données et un cas causal/uplift. Les données sont synthétiques, la méthodologie est de niveau production\u00a0: chaque cas se reproduit en une seule commande.",
      links: [{ label: "Projets", href: "fr/projects/" }],
    },
  },
  {
    id: "stack",
    // "sql"/"duckdb" intentionally NOT here — they route to the SQL case study.
    keywords: ["стек", "stack", "технологии", "tech", "tools", "инструменты", "python", "питон", "tableau", "pandas", "навыки", "skills", "дашборд", "дашборды", "dashboard", "dashboards", "визуализ", "visualiz", "chart", "charts", "диаграмм", "excel", "dbt", "строю", "строишь", "строить", "technologies", "technologie", "outils", "outil", "competences", "competence", "tableaux", "bord", "visualisation", "graphiques"],
    ru: {
      question: "Какой у тебя стек?",
      answer:
        "SQL (DuckDB), Python (pandas, NumPy, SciPy, scikit-learn), A/B-тестирование, retention-анализ, сегментация (RFM), Tableau, автоматизация (Telegram-боты, cron). Визуализация — Matplotlib / Seaborn / Streamlit.",
      links: [{ label: "Темы", href: "topics/" }],
    },
    en: {
      question: "What's your stack?",
      answer:
        "SQL (DuckDB), Python (pandas, NumPy, SciPy, scikit-learn), A/B testing, retention analysis, segmentation (RFM), Tableau, automation (Telegram bots, cron). Visualization — Matplotlib / Seaborn / Streamlit.",
      // The EN About page carries the Stack tab, so it is the direct answer
      // without leaving the locale.
      links: [{ label: "About", href: "en/about/" }],
    },
    fr: {
      question: "Quel est votre stack\u00a0?",
      answer:
        "SQL (DuckDB), Python (pandas, NumPy, SciPy, scikit-learn), tests A/B, analyse de rétention, segmentation (RFM), Tableau, automatisation (bots Telegram, cron). Visualisation\u00a0: Matplotlib / Seaborn / Streamlit.",
      // The FR About page carries the Stack tab, so it is the direct answer
      // without leaving the locale.
      links: [{ label: "À propos", href: "fr/about/" }],
    },
  },
  {
    id: "ab-testing",
    keywords: ["ab", "a/b", "тест", "тестирование", "experiment", "cuped", "купед", "aa", "bonferroni", "ship", "gate", "p-value", "эксперимент", "testing", "test", "tests", "experimentation", "experimentations", "mesure", "mesurer"],
    ru: {
      question: "Что у тебя с A/B-тестами?",
      answer:
        "Полный toolkit: CUPED (сжатие SE), AA-тесты на Type I error, коррекция множественных сравнений (Bonferroni/BH), alpha-spending и always-valid p-values (mSPRT), delta-method для ratio-метрик. В кейсе Volta — ship-gate из 3 условий и +5,72 п.п. KYC-конверсии (p<0.0001).",
      links: [
        { label: "A/B Toolkit", href: "projects/ab/" },
        { label: "Volta", href: "projects/volta/" },
      ],
    },
    en: {
      question: "What about A/B testing?",
      answer:
        "A full toolkit: CUPED (SE reduction), AA-tests on Type I error, multiple-comparison correction (Bonferroni/BH), alpha-spending and always-valid p-values (mSPRT), delta-method for ratio metrics. In the Volta case — a 3-condition ship-gate and +5.72pp KYC conversion (p<0.0001).",
      links: [
        { label: "A/B Toolkit", href: "en/projects/ab/" },
        { label: "Volta", href: "en/projects/volta/" },
      ],
    },
    fr: {
      question: "Qu’en est-il des tests A/B\u00a0?",
      answer:
        "Une boîte à outils complète\u00a0: CUPED (réduction de l’erreur standard), tests A/A sur l’erreur de type I, correction des comparaisons multiples (Bonferroni/BH), alpha-spending et p-values toujours valides (mSPRT), delta-method pour les métriques ratios. Dans le cas Volta\u00a0: un ship-gate à 3 conditions et +5,72 point de pourcentage de conversion KYC (p\u00a0<\u00a00,0001).",
      links: [
        { label: "A/B Toolkit", href: "fr/projects/ab/" },
        { label: "Volta", href: "fr/projects/volta/" },
      ],
    },
  },
  {
    id: "retention",
    keywords: ["retention", "когорт", "cohort", "удержание", "ltv", "arpu", "отток", "churn", "метрик", "metric", "metrics", "cohorte", "cohortes", "fidelisation", "desabonnement", "metriques"],
    ru: {
      question: "Расскажи про retention-анализ.",
      answer:
        "Когортная матрица с треугольным затуханием, ARPU/LTV по когортам с честным caveat по возрасту наблюдения, кривые оттока. В Volta — +9.2pp M3-retention и +€282K/yr инкрементального LTV.",
      links: [{ label: "Cohort Dashboard", href: "projects/cohort/" }],
    },
    en: {
      question: "Tell me about retention analysis.",
      answer:
        "Cohort retention matrix with triangular decay, ARPU/LTV by cohort with an honest observation-age caveat, churn curves. In Volta — +9.2pp M3 retention and +€282K/yr incremental LTV.",
      links: [{ label: "Cohort Dashboard", href: "en/projects/cohort/" }],
    },
    fr: {
      question: "Parlez-moi de l’analyse de rétention.",
      answer:
        "Matrice de rétention par cohorte à décroissance triangulaire, ARPU/LTV par cohorte avec la réserve honnête sur l’ancienneté d’observation, courbes de churn. Dans Volta\u00a0: +9,2 points de rétention M3 et +282\u00a0k€/an de LTV incrémental.",
      links: [{ label: "Tableau de bord de cohorte", href: "fr/projects/cohort/" }],
    },
  },
  {
    id: "segmentation",
    keywords: ["сегмент", "segmentation", "rfm", "клиент", "сегментация", "segments", "segment", "clients", "client"],
    ru: {
      question: "Что с сегментацией клиентов?",
      answer:
        "RFM-анализ банковских клиентов: Recency / Frequency / Monetary, квартильный скоринг → 6 именованных сегментов, для каждого своя стратегия удержания. Концентрация измерена, а не заявлена: топ-20% клиентов держат 38,2% выручки (Gini 0,324), Champions — 6,4% базы и 12,1% дохода. В Volta — миграция сегментов до +€310K/yr.",
      links: [{ label: "RFM", href: "projects/rfm/" }],
    },
    en: {
      question: "What about customer segmentation?",
      answer:
        "RFM analysis of bank clients: Recency / Frequency / Monetary, quartile scoring → 6 named segments, each with its own retention strategy. Concentration is measured, not asserted: the top 20% of clients hold 38.2% of revenue (Gini 0.324), Champions are 6.4% of the base and 12.1% of revenue. In Volta — segment migration worth up to +€310K/yr.",
      links: [{ label: "RFM", href: "en/projects/rfm/" }],
    },
    fr: {
      question: "Qu’en est-il de la segmentation client\u00a0?",
      answer:
        "Analyse RFM de clients bancaires\u00a0: Récence / Fréquence / Montant, score par quartile → 6 segments nommés, chacun avec sa stratégie de fidélisation. La concentration est mesurée, non affirmée\u00a0: les 20\u00a0% premiers clients détiennent 38,2\u00a0% du chiffre d’affaires (Gini 0,324), les Champions représentent 6,4\u00a0% de la base et 12,1\u00a0% des revenus. Dans Volta\u00a0: migration de segments jusqu’à +310\u00a0k€/an.",
      links: [{ label: "RFM", href: "fr/projects/rfm/" }],
    },
  },
  {
    id: "sql",
    keywords: ["sql", "duckdb", "запрос", "query", "база", "database", "кейс", "case", "requete", "requetes", "interrogation"],
    ru: {
      question: "Насколько силён твой SQL?",
      answer:
        "26 end-to-end SQL-кейсов — 25 на синтетическом датасете (~183k событий, 20k signups) и один на реальных данных UCI Online Retail II, запускаются на DuckDB одной командой: funnel, N-day retention, stickiness, gaps-and-islands, A/B-конверсия, revenue attribution. Regression-тесты защищают каждый кейс.",
      links: [{ label: "SQL Case Study", href: "projects/sql/" }],
    },
    en: {
      question: "How strong is your SQL?",
      answer:
        "26 end-to-end SQL cases — 25 on a synthetic dataset (~183k events, 20k signups) and one on real UCI Online Retail II data, runnable on DuckDB with one command: funnel, N-day retention, stickiness, gaps-and-islands, A/B conversion, revenue attribution. Regression tests guard every case.",
      links: [{ label: "SQL Case Study", href: "en/projects/sql/" }],
    },
    fr: {
      question: "Quel est votre niveau en SQL\u00a0?",
      answer:
        "26 cas SQL de bout en bout — 25 sur un jeu de données synthétique (~183\u00a0k événements, 20\u00a0k inscriptions) et un sur les données réelles UCI Online Retail II, exécutables sur DuckDB en une commande\u00a0: funnel, rétention à N jours, stickiness, gaps-and-islands, conversion A/B, attribution des revenus. Des tests de non-régression protègent chaque cas.",
      links: [{ label: "Étude de cas SQL", href: "fr/projects/sql/" }],
    },
  },
  {
    id: "automation",
    // "telegram"/"телеграм" deliberately NOT here — a bare mention of the
    // messenger is a contact question; the bot is reached via "бот" / "bot".
    keywords: ["бот", "bot", "автоматизац", "automation", "отчет", "report", "cron", "пайплайн", "pipeline", "automatisation", "rapport", "rapports", "planificateur"],
    ru: {
      question: "Что с автоматизацией отчётности?",
      answer:
        "Telegram-бот, который собирает еженедельный отчёт: cron-планировщик, SQL-запросы к витрине, KPI-таблица со sparklines, дельта к прошлой неделе. Ручная сборка 1–2ч → 0, с fallback-уведомлениями при сбоях источников.",
      links: [{ label: "Telegram Bot", href: "projects/bot/" }],
    },
    en: {
      question: "What about reporting automation?",
      answer:
        "A Telegram bot that assembles the weekly report: cron scheduler, SQL queries to the mart, KPI table with sparklines, delta vs last week. Manual assembly 1–2h → 0, with fallback notifications on source failures.",
      links: [{ label: "Telegram Bot", href: "en/projects/bot/" }],
    },
    fr: {
      question: "Qu’en est-il de l’automatisation des rapports\u00a0?",
      answer:
        "Un bot Telegram qui assemble le rapport hebdomadaire\u00a0: planificateur cron, requêtes SQL vers le mart, tableau de KPI avec sparklines, écart par rapport à la semaine précédente. Assemblage manuel 1–2\u00a0h → 0, avec notifications de repli en cas de panne des sources.",
      links: [{ label: "Bot Telegram", href: "fr/projects/bot/" }],
    },
  },
  {
    id: "volta",
    keywords: ["volta", "необанк", "neobank", "главный", "featured", "kyc", "флагман", "проект", "project", "neobanque", "banque", "principal"],
    ru: {
      question: "Что за проект Volta?",
      answer:
        "End-to-end аналитика необанка на синтетических fintech-данных: 23 проекта — funnel, A/B-тест, retention и сегментация одной петлёй, слой Market & Jobs и валидация RAT v2. Ключевой результат — +5,72 п.п. KYC-конверсии (Z=5.82, p<0.0001), €208,5K за 12 месяцев при 13,9× ROI, с CUPED, AA-тестом и Bonferroni.",
      links: [{ label: "Volta", href: "projects/volta/" }],
    },
    en: {
      question: "What is the Volta project?",
      answer:
        "End-to-end neobank analytics on synthetic fintech data: 23 projects — funnel, A/B test, retention and segmentation in one loop, plus a Market & Jobs layer and RAT v2 validation. Key result — +5.72pp KYC conversion (Z=5.82, p<0.0001), €208.5K over 12 months at 13.9× ROI, with CUPED, AA-test and Bonferroni.",
      links: [{ label: "Volta", href: "en/projects/volta/" }],
    },
    fr: {
      question: "Qu’est-ce que le projet Volta\u00a0?",
      answer:
        "Analytique de bout en bout d’une néobanque sur des données fintech synthétiques\u00a0: 23 projets — funnel, test A/B, rétention et segmentation dans une seule boucle, couche Market & Jobs et validation RAT v2. Résultat clé\u00a0: +5,72 point de pourcentage de conversion KYC (Z\u00a0=\u00a05,82, p\u00a0<\u00a00,0001), 208,5\u00a0k€ sur 12\u00a0mois avec un ROI de 13,9×, avec CUPED, test A/A et Bonferroni.",
      links: [{ label: "Volta", href: "fr/projects/volta/" }],
    },
  },
  {
    id: "contact",
    keywords: ["контакт", "contact", "связаться", "telegram", "телеграм", "github", "linkedin", "почта", "email", "написать", "напиши", "reach", "связь", "телеф", "резюме", "resume", "cv", "contacter", "joindre", "coordonnees", "courriel"],
    ru: {
      question: "Как с тобой связаться?",
      answer:
        "Быстрее всего — Telegram @lofinibo. Также GitHub, LinkedIn и страница контактов. Резюме по запросу.",
      links: [{ label: "Контакты", href: "contact/" }],
    },
    en: {
      question: "How can I reach you?",
      answer:
        "Fastest — Telegram @lofinibo. Also GitHub, LinkedIn and the contact page. CV on request.",
      links: [{ label: "Contact", href: "en/contact/" }],
    },
    fr: {
      question: "Comment vous contacter\u00a0?",
      answer:
        "Le plus rapide\u00a0: Telegram @lofinibo. Aussi GitHub, LinkedIn et la page de contact. CV sur demande.",
      links: [{ label: "Contact", href: "fr/contact/" }],
    },
  },
  {
    id: "portfolio",
    keywords: ["портфолио", "portfolio", "навигац", "navigate", "начать", "структура", "устроен", "читать", "проект", "проекты", "project", "projects", "built", "build", "organise", "commence", "commencer", "sections", "projets"],
    ru: {
      question: "Как устроено портфолио?",
      answer:
        "Начни со страницы «Обо мне» — там вкладки с маршрутом по портфолио: Профиль, Сейчас, Ценность, Формат, Стек. Проекты сгруппированы по трекам (эксперименты / аналитика / продукт / инженерия), есть статьи, граф знаний и аркада мини-игр. Поиск открывается клавишей «/».",
      links: [
        { label: "Обо мне", href: "about/" },
        { label: "Проекты", href: "projects/" },
      ],
    },
    en: {
      question: "How is the portfolio organized?",
      answer:
        "Start with the «About» page — its sections are tabs (Profile, Now, Value, Format, Stack) that map a route through the portfolio. Projects are grouped by track (experiments / analytics / product / engineering), plus writing, a knowledge graph and a mini-game arcade. Search opens with «/».",
      links: [
        { label: "About", href: "en/about/" },
        { label: "Projects", href: "en/projects/" },
      ],
    },
    fr: {
      question: "Comment le portfolio est-il organisé\u00a0?",
      answer:
        "Commencez par la page «\u00a0À propos\u00a0» — ses onglets tracent un parcours dans le portfolio\u00a0: Profil, Actuel, Valeur, Format, Stack. Les projets sont regroupés par piste (expérimentations / analytique / produit / ingénierie), avec des articles, un graphe de connaissances et une arcade de mini-jeux. La recherche s’ouvre avec la touche «\u00a0/\u00a0».",
      links: [
        { label: "À propos", href: "fr/about/" },
        { label: "Projets", href: "fr/projects/" },
      ],
    },
  },
  {
    id: "interview",
    keywords: ["интервью", "interview", "подготовка", "prep", "middle", "bi", "собеседование", "чем", "занимаешься", "занят", "сейчас", "currently", "doing", "working", "now", "entretien", "entretiens", "preparation", "actuellement"],
    ru: {
      question: "Чем занимаешься сейчас?",
      answer:
        "Готовлюсь к BI / Data Analyst и Product Analyst middle-интервью: SQL, pandas, алгоритмы, мок-собеседования. Параллельно развиваю Obsidian knowledge base по product-аналитике и экспериментирую с AI-assisted аналитикой на Claude Code + MCP.",
    },
    en: {
      question: "What are you working on now?",
      answer:
        "Preparing for BI / Data Analyst and Product Analyst middle interviews: SQL, pandas, algorithms, mock interviews. In parallel, maintaining an Obsidian knowledge base on product analytics and experimenting with AI-assisted analytics on Claude Code + MCP.",
    },
    fr: {
      question: "Sur quoi travaillez-vous actuellement\u00a0?",
      answer:
        "Je prépare les entretiens middle BI / Data Analyst et Product Analyst\u00a0: SQL, pandas, algorithmes, entretiens blancs. En parallèle, je tiens une base de connaissances Obsidian sur l’analytique produit et j’expérimente l’analytique assistée par IA avec Claude Code + MCP.",
    },
  },
  {
    id: "ai",
    keywords: ["ai", "claude", "mcp", "llm", "искусственный", "интеллект", "автоматизац", "агент", "agent", "ia", "intelligence", "artificielle", "agents"],
    ru: {
      question: "Используешь AI в работе?",
      answer:
        "Да — экспериментирую с AI-assisted аналитическими workflow на Claude Code + MCP: автоматизация vault-операций, генерация кода, оркестрация агентов. Считаю, что аналитик будущего — это человек + агенты.",
    },
    en: {
      question: "Do you use AI in your work?",
      answer:
        "Yes — experimenting with AI-assisted analytics workflows on Claude Code + MCP: vault automation, code generation, agent orchestration. I believe the analyst of the future is a human + agents.",
    },
    fr: {
      question: "Utilisez-vous l’IA dans votre travail\u00a0?",
      answer:
        "Oui — j’expérimente des flux d’analytique assistés par IA avec Claude Code + MCP\u00a0: automatisation du vault, génération de code, orchestration d’agents. Je pense que l’analyste de demain, c’est un humain + des agents.",
    },
  },
  {
    id: "ml",
    keywords: ["ml", "машин", "machine", "learning", "обучение", "scikit", "модел", "нейро", "deep", "прогноз", "классификац", "apprentissage", "modele", "modeles", "prediction", "causal", "uplift"],
    ru: {
      question: "Есть ли ML в твоей работе?",
      answer:
        "Да, прикладной ML и causal inference: в портфолио — модель оттока без утечек (as-of признаки, хронологический сплит train/val/test, recall@top-10% 0,544, lift 5,44×) и CUPED/uplift для экспериментов (стандартная ошибка −26% при том же ATE). Я не позиционируюсь как ML-инженер: сильная сторона — SQL, статистика и продуктовая аналитика, а ML-инструменты подключаю там, где они решают задачу.",
      links: [
        { label: "Churn-модель", href: "projects/churn/" },
        { label: "Causal / Uplift", href: "projects/causal/" },
      ],
    },
    en: {
      question: "Do you do ML?",
      answer:
        "Yes — applied ML and causal inference: the portfolio has a leakage-free churn model (as-of features, chronological train/val/test split, recall@top-10% 0.544, lift 5.44x) and CUPED/uplift for experiments (standard error −26% at the same ATE). I don't position myself as an ML engineer — my strength is SQL, statistics and product analytics, and I bring ML tools in where they solve the problem.",
      links: [
        { label: "Churn model", href: "en/projects/churn/" },
        { label: "Causal / Uplift", href: "en/projects/causal/" },
      ],
    },
    fr: {
      question: "Faites-vous du ML\u00a0?",
      answer:
        "Oui — ML appliqué et inférence causale\u00a0: le portfolio contient un modèle de churn sans fuite de données (caractéristiques as-of, découpage chronologique train/val/test, recall@top-10\u00a0% 0,544, lift ×5,44) et CUPED/uplift pour les expérimentations (erreur standard −26\u00a0% à ATE égal). Je ne me présente pas comme ingénieur ML\u00a0: mon point fort est SQL, les statistiques et l’analytique produit, et j’utilise les outils ML là où ils résolvent le problème.",
      links: [
        { label: "Modèle de churn", href: "fr/projects/churn/" },
        { label: "Causal / Uplift", href: "fr/projects/causal/" },
      ],
    },
  },
  {
    id: "games",
    keywords: ["игра", "игр", "game", "аркада", "arcade", "snake", "pong", "2048", "развлечение", "fun", "jeux", "jeu"],
    ru: {
      question: "Что за игры на сайте?",
      answer:
        "Мини-игры в браузере — и про аналитику тоже: A/B Test (догони p < 0.05), Funnel Drop (лови пользователей в воронке), плюс классические Snake / 2048 / Pong. Работают на телефоне.",
      links: [{ label: "Аркада", href: "games/" }],
    },
    en: {
      question: "What are the games on the site?",
      answer:
        "Browser mini-games — including analytics ones: A/B Test (chase p < 0.05), Funnel Drop (catch users through the funnel), plus classic Snake / 2048 / Pong. They work on mobile too.",
      links: [{ label: "Arcade", href: "games/" }],
    },
    fr: {
      question: "Quels jeux y a-t-il sur le site\u00a0?",
      answer:
        "Des mini-jeux dans le navigateur, dont certains sur l’analytique\u00a0: A/B Test (atteindre p\u00a0<\u00a00,05), Funnel Drop (attraper les utilisateurs dans le funnel), ainsi que Snake / 2048 / Pong. Ils fonctionnent sur mobile. L’arcade est actuellement en russe.",
    },
  },
  {
    id: "graph",
    // `knowledge` deliberately absent: it prefix-matched the token `know`, so
    // "do you know dbt" answered with the graph. `graph`/`граф`/`знания` carry
    // the topic on their own.
    keywords: ["граф", "graph", "знания", "карта", "домен", "domain", "graphe", "connaissances", "carte"],
    ru: {
      question: "Что такое граф знаний?",
      answer:
        "Интерактивная карта домена product-аналитики: темы, проекты и статьи как узлы графа. Показывает, как связаны SQL, A/B-тесты, retention и сегментация — и где в этой карте я.",
      links: [{ label: "Граф", href: "graph/" }],
    },
    en: {
      question: "What is the knowledge graph?",
      answer:
        "An interactive map of the product-analytics domain: topics, projects and posts as graph nodes. It shows how SQL, A/B testing, retention and segmentation connect — and where I sit in that map.",
      links: [{ label: "Graph", href: "en/graph/" }],
    },
    fr: {
      question: "Qu’est-ce que le graphe de connaissances\u00a0?",
      answer:
        "Une carte interactive du domaine de l’analytique produit\u00a0: thèmes, projets et articles comme nœuds du graphe. Elle montre comment SQL, les tests A/B, la rétention et la segmentation se relient — et où je me situe dans cette carte.",
      links: [{ label: "Graphe", href: "fr/graph/" }],
    },
  },
  {
    id: "conditions",
    keywords: ["зарплат", "salary", "услов", "conditions", "график", "режим", "день", "when", "начинаешь", "срок", "remote", "удален", "office", "офис", "часы", "pay", "компенсац", "вилк", "бюджет", "договор", "заработ", "старт", "start", "notice", "period", "relocation", "релокац", "salaire", "remuneration", "horaires", "teletravail", "bureau", "hybride", "demarrage", "disponibilite", "negociable"],
    ru: {
      question: "Условия: зарплата, график, старт?",
      answer:
        "Условия обсуждаю индивидуально на интервью — публично не озвучиваю. Открыт к data / product analyst ролям; формат (офис/гибрид/удалёнка) и сроки выхода — по договорённости.",
    },
    en: {
      question: "Salary, schedule, start date?",
      answer:
        "I discuss terms individually at the interview stage — I don't publish them. Open to data / product analyst roles; format (office/hybrid/remote) and start date are negotiable.",
    },
    fr: {
      question: "Salaire, horaires, date de début\u00a0?",
      answer:
        "Je discute des conditions individuellement lors de l’entretien — je ne les publie pas. Ouvert aux postes de data / product analyst\u00a0; le format (bureau / hybride / télétravail) et la date de début sont négociables.",
    },
  },
  {
    id: "differentiate",
    // «чем» deliberately NOT here — it routes to the interview pair; the
    // longer «отличаешься»/«different» tokens win the tie via matchedLen.
    keywords: ["отличаешься", "отличие", "отличает", "уникальн", "уникален", "выделяешься", "выделяешь", "преимуществ", "сильные", "стороны", "плюсы", "конкурентн", "different", "unique", "strengths", "advantage", "competitive", "distinguish", "standout", "stand", "других", "другие", "остальных", "нанять", "hire", "hiring", "differenciez", "differencier", "differente", "atouts", "forces", "avantages", "concurrence", "autres", "candidats", "embaucher", "recruter"],
    ru: {
      question: "Чем ты отличаешься от других кандидатов?",
      answer:
        "Три вещи. (1) Методология, а не дашборды: каждый кейс воспроизводим — CUPED, AA-тесты, ship-gates, калибровка симуляцией. (2) Полный цикл в одном проекте: Volta — funnel → A/B → retention → сегментация одной петлёй. (3) Сайт сам — кейс product analytics: PostHog, события, дашборд под рекрутера. Плюс экспериментирую с AI-assisted аналитикой (Claude Code + MCP).",
      links: [
        { label: "Volta", href: "projects/volta/" },
        { label: "Граф знаний", href: "graph/" },
      ],
    },
    en: {
      question: "What makes you different from other candidates?",
      answer:
        "Three things. (1) Methodology, not dashboards: every case is reproducible — CUPED, AA-tests, ship-gates, simulation calibration. (2) A full loop in one project: Volta — funnel → A/B → retention → segmentation in a single pass. (3) The site itself is a product-analytics case: PostHog, events, a recruiter-facing dashboard. Plus I experiment with AI-assisted analytics (Claude Code + MCP).",
      links: [
        { label: "Volta", href: "en/projects/volta/" },
        { label: "Knowledge graph", href: "en/graph/" },
      ],
    },
    fr: {
      question: "Qu’est-ce qui vous distingue des autres candidats\u00a0?",
      answer:
        "Trois choses. (1) La méthodologie, pas les tableaux de bord\u00a0: chaque cas est reproductible — CUPED, tests A/A, ship-gates, calibration par simulation. (2) Une boucle complète dans un seul projet\u00a0: Volta — funnel → A/B → rétention → segmentation en un passage. (3) Le site lui-même est un cas d’analytique produit\u00a0: PostHog, événements, tableau de bord pour les recruteurs. En plus, j’expérimente l’analytique assistée par IA (Claude Code + MCP).",
      links: [
        { label: "Volta", href: "fr/projects/volta/" },
        { label: "Graphe de connaissances", href: "fr/graph/" },
      ],
    },
  },
];

// RU/EN/FR function words that carry no topical signal. Deliberately small: a
// keyword must never be dropped («сколько» stays — it's an experience keyword).
const STOPWORDS = new Set([
  // RU
  "а", "о", "у", "ты", "вы", "он", "она", "мы", "мне", "меня", "тебя", "тобой",
  "что", "как", "за", "на", "по", "из", "в", "с", "для", "ли", "об", "же",
  "бы", "то", "это", "так", "все", "или", "где", "когда", "свой", "свои",
  // `про` is a preposition, but at 3 chars it prefix-matched the `прогноз`
  // keyword, so "расскажи про проекты" answered with the ML pair.
  "про", "обо",
  // EN
  "a", "an", "the", "is", "are", "do", "does", "you", "your", "my", "me",
  "what", "with", "how", "and", "or", "of", "to", "in", "on", "at",
  // FR — `que` in particular prefix-matched the `query` keyword, and `qui`
  // carried no topical signal. `ai` is deliberately NOT a stopword (it is the
  // AI pair's keyword).
  "que", "qui", "dont", "ou", "et", "en", "de", "du", "des", "au", "aux",
  "le", "la", "les", "un", "une", "ce", "cet", "cette", "ces", "je", "tu",
  "il", "elle", "ils", "elles", "on", "nous", "vous", "me", "te", "se", "y",
  "ne", "pas", "mais", "donc", "car", "si", "est", "sont", "pour", "avec",
  "dans", "sur", "par", "son", "sa", "ses", "mon", "ma", "mes", "ton", "ta",
  "tes", "votre", "vos", "notre", "nos", "leur", "leurs", "quel", "quelle",
  "quels", "quelles", "comment", "pourquoi", "combien", "quand",
]);

/**
 * Normalize a query into match tokens: lowercase, fold accents (NFKD), fold
 * `a/b`/`а/б` → `ab` (the placeholder's example form), fold `ё` → `е` so
 * "отчет" reaches the `отчет` keyword, strip punctuation, drop stop words and
 * single-character tokens (they substring-match everything and add noise).
 * Accent folding is what makes «Qui êtes-vous ?» reach `etes` instead of `tes`.
 * This is the shared tokenizer used by both the server-side corpus API and
 * the client-side widget script.
 */
// Fold accents ONLY on Latin letters. A blanket NFKD would also decompose
// Cyrillic `й` → `и` + breve and break existing keywords like `английск` and
// `нейро` (caught by tests/lib/qa-corpus.test.ts).
const foldLatinAccents = (q: string): string =>
  q.replace(/[\u00c0-\u00ff]/g, (ch) =>
    ch.normalize("NFD").replace(/[\u0300-\u036f]/g, ""),
  );

export function normalizeTokens(q: string): string[] {
  return foldLatinAccents(q)
    .toLowerCase()
    .replace(/a\/b|а\/б/gi, "ab")
    .replace(/ё/g, "е")
    .replace(/[^a-zа-яё0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));
}

export interface TokenMatch {
  score: number;
  /** Number of exact full-keyword hits — the primary tie-breaker. */
  exact: number;
  /** Total length of matched tokens — secondary tie-breaker. */
  matchedLen: number;
}

/**
 * Score a pair's keywords against pre-normalized tokens. An exact keyword hit
 * scores 2; a prefix overlap scores 1, but only when the token is ≥ 3 chars
 * (a 2-char keyword must match exactly — this kills the `бот` inside
 * `работу` false positive and single-letter noise). Returns -1 when nothing
 * matched. Prefix rules: `kw.startsWith(tk)` covers user typing a stem
 * (`тест` → `тестирование`); `tk.startsWith(kw)` covers inflections of a
 * keyword (`тесты` ← `тест`).
 */
export function matchPair(keywords: string[], tokens: string[]): TokenMatch {
  let score = 0;
  let exact = 0;
  let matchedLen = 0;
  for (const tk of tokens) {
    let best = 0;
    for (const kw of keywords) {
      let s = 0;
      if (kw === tk) {
        s = 2;
      } else if (tk.length >= 3 && kw.startsWith(tk)) {
        s = 1;
      } else if (kw.length >= 3 && tk.startsWith(kw)) {
        s = 1;
      }
      if (s > best) best = s;
    }
    if (best > 0) {
      score += best;
      if (best === 2) exact++;
      matchedLen += tk.length;
    }
  }
  return { score: score === 0 ? -1 : score, exact, matchedLen };
}

/** Normalize a query for matching: lowercase, strip punctuation, collapse spaces. */
export function normalizeQuery(q: string): string {
  return normalizeTokens(q).join(" ");
}

/**
 * Score a pair against query tokens. Returns -1 if NO token matches any
 * keyword; otherwise the sum of per-token overlap scores (2 for a full
 * keyword match, 1 for a prefix/stem match).
 */
export function scorePair(pair: QAPair, tokens: string[]): number {
  return matchPair(pair.keywords, tokens).score;
}

/**
 * Best-scoring item for pre-normalized tokens, or null when nothing scores ≥ 1.
 * Ties are broken by exact-hit count, then by total matched-token length, then
 * by array order — so short/noisy queries do not drift to the first item.
 *
 * Generic over `{ keywords }` on purpose: the widget ships only the current
 * locale's pairs, so it must rank a filtered array with the SAME rules as the
 * corpus API. Before this existed the island carried a private copy of the
 * loop and could drift from the lib unseen.
 */
export function bestPair<T extends { keywords: string[] }>(
  pairs: readonly T[],
  tokens: string[],
): T | null {
  if (!tokens.length) return null;
  let best: T | null = null;
  let bestScore = 0;
  let bestExact = 0;
  let bestLen = 0;
  for (const pair of pairs) {
    const m = matchPair(pair.keywords, tokens);
    if (m.score < 1) continue;
    const better =
      m.score > bestScore ||
      (m.score === bestScore && m.exact > bestExact) ||
      (m.score === bestScore && m.exact === bestExact && m.matchedLen > bestLen);
    if (better) {
      best = pair;
      bestScore = m.score;
      bestExact = m.exact;
      bestLen = m.matchedLen;
    }
  }
  return bestScore >= 1 ? best : null;
}

/** Best matching pair for a query, or null if nothing scores ≥ 1. */
export function bestMatch(q: string): QAPair | null {
  return bestPair(QA_CORPUS, normalizeTokens(q));
}
