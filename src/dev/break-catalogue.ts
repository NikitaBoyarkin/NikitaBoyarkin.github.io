/**
 * Worst-case fixture for the catalogue card (`ProjectCard.astro`), consumed by
 * the dev-only harness at `src/pages/dev/break-catalogue.astro`.
 *
 * Every value here is one a real project could actually carry, not filler:
 *
 * · `description` is held inside the schema's own 120–200 character band
 *   (`src/content.config.ts:25`) — the long ones sit at the ceiling, because
 *   that is the longest value the build will ever accept.
 * · `star.*` is `z.string().min(1)` with **no maximum** — so the long Result
 *   below is "no limit found", not an exaggeration of one.
 * · `tools` is `z.array(z.string())` with no bound on item length or count; the
 *   compound label mirrors the repo's own convention (`pandas / NumPy`,
 *   `SciPy / Statsmodels`) taken to the length a real stack reaches.
 * · `hero` is `z.string()`, so a renamed asset is a plausible 404, not a
 *   contrived one.
 * · `demo` is `z.string()`, and the card branches on `startsWith('http')`, so a
 *   URL typed without a scheme is a plausible authoring slip.
 *
 * Keep this file: it is the regression fixture the next change to the card gets
 * measured against.
 */

export interface BreakCard {
  slug: string;
  title: string;
  description: string;
  image?: string;
  star?: { situation: string; task: string; action: string; result: string };
  impact?: string[];
  tools?: string[];
  github?: string;
  demo?: string;
  private?: boolean;
  track?: string;
  trackLabel?: string;
  dataset?: 'synthetic' | 'real' | 'mixed';
}

/** Kind data — what the card was designed against, and what `/projects/` ships. */
export const DEMO_CARDS: BreakCard[] = [
  {
    slug: 'volta',
    title: 'Volta Neobank — Product Analytics',
    description:
      'Закрыл узкое место онбординга необанка A/B-тестом: +5,72 пп конверсии KYC и €208,5K выручки за 12 месяцев при ROI 13,9×; 23 подпроекта от воронки до causal-проверки.',
    image: 'images/volta.svg',
    star: {
      situation: 'Необанк терял пользователей на онбординге: у каждого отдела своя цифра',
      task: 'Найти критический шаг онбординга и доказать вывод так, чтобы его нельзя было списать на выборку',
      action: 'Одна петля discover → validate → measure: воронка, A/B KYC, когорты, DiD-проверка',
      result: 'KYC-фикс: +5,72 пп конверсии (p<0,0001) → €208,5K за 12 мес при ROI 13,9×',
    },
    tools: ['Python', 'pandas / NumPy', 'ClickHouse', 'dbt'],
    demo: 'demos/volta-board/',
    github: 'https://github.com/NikitaBoyarkin/volta-banking',
    track: 'experiments',
    trackLabel: 'Эксперименты',
    dataset: 'synthetic',
  },
  {
    slug: 'ab',
    title: 'A/B-тест: калибровка и мощность',
    description:
      'Собрал симулятор A/B-тестов: 10 000 прогонов на конфигурацию, type-I error 0,050 ± 0,003, кривые мощности и CUPED; нашёл, какие настройки теста дают ложные срабатывания.',
    image: 'images/ab.svg',
    star: {
      situation: 'Команда запускала тесты на глаз и верила p-value без проверки мощности',
      task: 'Показать, какие настройки теста дают ложные срабатывания',
      action: 'Monte-Carlo симулятор на 10 000 прогонов, AA-тесты, CUPED',
      result: 'Type-I error на уровне 0,050 ± 0,003; MDE снижен на 27% за счёт CUPED',
    },
    tools: ['Python', 'NumPy / SciPy', 'pytest'],
    github: 'https://github.com/NikitaBoyarkin/ab-testing',
    track: 'experiments',
    trackLabel: 'Эксперименты',
  },
  {
    slug: 'sql',
    title: 'SQL: 26 кейсов на реальных данных',
    description:
      'Решил 26 аналитических кейсов на 1,07 млн строк UCI Online Retail II: окна, когорты, воронки и RFM; каждое решение проверено на fan-out и NULL-логику.',
    image: 'images/sql.svg',
    star: {
      situation: 'Банк задач по SQL проверял синтаксис, но не аналитическое мышление',
      task: 'Собрать кейсы, где ответ зависит от выбора зерна таблицы',
      action: '26 задач на реальном датасете с проверкой fan-out и NULL-логики',
      result: '26/26 кейсов на 1,07 млн строк, 0 расхождений с эталоном',
    },
    tools: ['SQL', 'dbt', 'DuckDB'],
    demo: 'demos/trino-federation/',
    github: 'https://github.com/NikitaBoyarkin/sql-product-analytics',
    track: 'analytics',
    trackLabel: 'Аналитика',
    dataset: 'real',
  },
  {
    slug: 'rfm',
    title: 'RFM-сегментация клиентов',
    description:
      'Разложил 5 878 клиентов на 11 RFM-сегментов: 4,5% дают 31% выручки, отток в зоне риска — €84K в год; на каждый сегмент предложено действие с оценкой эффекта.',
    image: 'images/rfm.svg',
    star: {
      situation: 'Маркетинг обращался ко всей базе одинаково и жёг бюджет',
      task: 'Разделить клиентов по ценности и предложить действие на каждый сегмент',
      action: 'RFM по квинтилям, проверка устойчивости границ, расчёт выручки по сегментам',
      result: '4,5% клиентов дают 31% выручки; €84K в год под риском оттока',
    },
    tools: ['Python', 'SQL', 'Tableau'],
    track: 'analytics',
    trackLabel: 'Аналитика',
  },
];

/**
 * The worst realistic case, spread across cards rather than stacked into one —
 * a real catalogue has all of these at once, in different rows.
 */
export const WORST_CARDS: BreakCard[] = [
  {
    // 1. Long title, description at the schema's 200-character ceiling, the
    //    longer of the two provenance badges, and more tools than the board
    //    card shows (`TOOL_LIMIT = 2` → a `+10` counter).
    slug: 'gmv-drop-rca',
    title: 'Почему GMV маркетплейса упал на 18% за квартал: RCA по 47 сегментам и 1,2 млн заказов',
    description:
      'Нашёл причину падения GMV на 18% за квартал: не сезонность и не цена, а деградация выдачи в двух категориях на мобильном трафике; фикс вернул €412K за 6 недель и +0,9 пп конверсии в корзину (p<0,01).',
    image: 'images/gmv-drop-rca.svg',
    star: {
      situation: 'GMV маркетплейса просел на 18% за квартал, и три отдела называли три разные причины',
      task: 'Найти настоящий драйвер падения и отделить его от сезонности',
      action: 'Разложил GMV на трафик × конверсию × чек, 47 сегментов, DiD по когортам',
      result:
        'Деградация выдачи в двух категориях на мобильном трафике объясняла 14,2 из 18 пп падения; фикс вернул €412K за 6 недель, повторный замер — +0,9 пп конверсии в корзину при p<0,01 и 95% ДИ [+0,4; +1,4]',
    },
    tools: [
      'Python',
      'pandas / NumPy / SciPy / statsmodels',
      'ClickHouse',
      'dbt',
      'DuckDB',
      'Airflow',
      'Superset',
      'SQL',
      'pytest',
      'ruff',
      'pre-commit',
      'GitHub Actions',
    ],
    demo: 'demos/volta-board/',
    github: 'https://github.com/NikitaBoyarkin/gmv-drop-rca',
    track: 'analytics',
    trackLabel: 'Аналитика',
    dataset: 'mixed',
  },
  {
    // 2. Two letters of title, a single tool, a private repo, and a demo URL
    //    typed without a scheme — the card will treat it as an internal path.
    slug: 'ab',
    title: 'A/B',
    description:
      'Тест одной гипотезы на проде: кнопка выше на 40 пикселей, 2 недели, 41 000 сессий, SRM не обнаружен, эффект +1,8 пп на мобильных при 95% ДИ [+0,6; +3,0] — раскатано на 100%.',
    image: 'images/ab.svg',
    tools: ['Python'],
    demo: 'example.org/demos/ab/',
    private: true,
    track: 'experiments',
    trackLabel: 'Эксперименты',
  },
  {
    // 3. No STAR at all — the legacy branch (`impact`) the schema still allows
    //    and `ProjectCard` still renders: eight bullets joined into one
    //    sentence, clamped to three lines.
    slug: 'legacy-impact',
    title: 'Когортный анализ удержания по 14 когортам и 5 тарифам',
    description:
      'Построил треугольники удержания по 14 когортам и 5 тарифам: нашёл, что M3 падает после второго списания, и предложил триггер на 46-й день; +9,2 пп удержания и €282K в год.',
    image: 'images/cohort.svg',
    impact: [
      '+9,2 пп M3-удержания после триггерного письма на 46-й день',
      '14 когорт × 5 тарифов, 1,07 млн событий',
      '€282K в год дополнительной выручки',
      'Проверка на 3 контрольных когортах',
      'Диагностика: падение начинается после второго списания',
      'Дашборд на 6 панелей с фильтром по тарифу',
      'Рекомендация принята продуктом, раскатана на 100%',
      'Код и данные воспроизводимы одной командой',
    ],
    tools: ['Python', 'SQL'],
    track: 'analytics',
    trackLabel: 'Аналитика',
  },
  {
    // 4. A cover that no longer exists (renamed asset).
    slug: 'missing-hero',
    title: 'Воронка онбординга: 6 шагов, 3 источника трафика',
    description:
      'Собрал воронку из 6 шагов и трёх источников трафика и нашёл два разрыва: −31% на верификации телефона и −18% на выборе тарифа; после фикса конверсия выросла на 5,7 пп.',
    image: 'images/missing-cover-v2.svg',
    star: {
      situation: 'Онбординг считали одной цифрой на всех',
      task: 'Разложить шаги и найти место, где теряются деньги',
      action: 'Воронка по 6 шагам, срез по источникам',
      result: 'Найдены два разрыва: −31% на телефоне и −18% на выборе тарифа; +5,7 пп после фикса',
    },
    tools: ['SQL', 'Python'],
    track: 'analytics',
    trackLabel: 'Аналитика',
  },
  {
    // 5. A portrait photo used as a 2:1 cover, to check the crop.
    slug: 'portrait-hero',
    title: 'Онбординг по когортам: 3 источника, 11 400 пользователей',
    description:
      'Разрезал онбординг по трём источникам и 11 400 пользователям: платный трафик конвертирует в 2,4 раза хуже органики, что меняет всю оценку CAC.',
    image: 'images/00_profile.jpg',
    star: {
      situation: 'CAC считался по средней конверсии всей воронки',
      task: 'Проверить, одинаково ли ведут себя источники трафика',
      action: 'Срез воронки по трём источникам и 11 400 пользователям',
      result: 'Платный трафик конвертирует в 2,4 раза хуже органики; CAC пересчитан, бюджет перераспределён',
    },
    tools: ['SQL', 'Python'],
    track: 'analytics',
    trackLabel: 'Аналитика',
  },
  {
    // 6. Copy with an ampersand and angle brackets: the escaping layer's test.
    slug: 'escape',
    title: 'A/B-тест «Купить & сэкономить» <beta> — 8 филиалов',
    description:
      'Проверил баннер «Купить & сэкономить» на 8 филиалах: конверсия выросла только там, где скидка была реальной, — +6,1 пп против +0,3 пп в контрольной группе.',
    image: 'images/promo.svg',
    star: {
      situation: 'Баннер «Купить & сэкономить» показывали всей базе',
      task: 'Проверить, работает ли он на самом деле',
      action: 'Тест на 8 филиалах, сравнение с контрольной группой',
      result: 'Рост только там, где скидка реальная: +6,1 пп против +0,3 пп в контроле',
    },
    tools: ['Python', 'SQL'],
    track: 'experiments',
    trackLabel: 'Эксперименты',
  },
  {
    // 7. A single unbreakable token inside a sentence — an export file name,
    //    the shape a real Result takes when it cites its artifact.
    slug: 'token',
    title: 'Репроизводимый пайплайн отчёта: 4 шага, 1 команда',
    description:
      'Свёл отчёт к одной команде: 4 шага пайплайна, фиксированные зависимости, проверка на дрейф чисел в CI; пересчёт даёт те же значения за 42 секунды на любом раннере.',
    image: 'images/airflow.svg',
    star: {
      situation: 'Отчёт собирался руками и расходился с прошлой версией на каждом запуске',
      task: 'Сделать так, чтобы пересчёт давал те же числа',
      action: 'Пайплайн на 4 шага, фиксация зависимостей, гейт на дрейф в CI',
      result:
        'Выгрузка gmv_by_segment_and_acquisition_channel_v12_final_approved_2026-11-30.csv собирается одной командой за 42 с, дрейф 0 значений за 6 прогонов',
    },
    tools: ['Python', 'dbt', 'GitHub Actions'],
    github: 'https://github.com/NikitaBoyarkin/reproducible-pipelines',
    track: 'engineering',
    trackLabel: 'Инженерия',
  },
  {
    // 8. Partial data: every optional field absent at once.
    slug: 'sparse',
    title: 'BI',
    description:
      'Перевёл три отчёта с ручных выгрузок на витрину в dbt: 12 дашбордов, 40 минут экономии на каждом срезе, 0 расхождений с прежней версией за два квартала подряд.',
    track: 'product',
    trackLabel: 'Продукт',
  },
];

/** The one-item state: a single card in a grid built for two. */
export const ONE_CARD: BreakCard[] = [DEMO_CARDS[0]];

/**
 * The realistic upper bound for an unpaginated grid. `/projects/` renders every
 * card into one document, so 1 000 is the volume at which rendering and
 * scrolling become the finding rather than the content.
 */
export function manyCards(count: number): BreakCard[] {
  return Array.from({ length: count }, (_, i) => ({
    ...WORST_CARDS[0],
    slug: `bulk-${i + 1}`,
    title: `Кейс №${i + 1}: ${WORST_CARDS[0].title}`,
    image: 'images/volta.svg',
    tools: WORST_CARDS[0].tools?.slice(0, 2 + (i % 6)),
  }));
}
