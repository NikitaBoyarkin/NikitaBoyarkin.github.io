// The shelf's concept vocabulary: what the 154 books are *about*, in words a
// reader can read. A `library` note carries no tags, so a theme is derived from
// the two things every catalogue entry has — its title and its blurb — by the
// hand-authored matcher table below.
//
// Why a lexicon and not text similarity: the blurbs are 36–61 words, and TF-IDF
// cosine over them tops out at 0.175 with only four pairs above 0.12 — and the
// shared "terms" it produces are stems, not words («поощря», «служат»). A
// relation a page cannot name is a recommendation; the talk board in the owner's
// programme page had already learned this (`talks-related.ts`), where a naive
// shared-tag count made one talk the neighbour of 61 of 91.
//
// Why the matchers are regexes and not keywords: Russian inflection needs a
// prefix match (`систем` → «системное», «система»), while a Latin prefix would
// read `lean` inside «clean». One regex per theme states the rule once, and a
// false positive is fixed by editing one alternation instead of guessing a
// minimum needle length.
//
// Two guards keep the vocabulary honest, both enforced by
// `tests/lib/library-themes.test.ts`:
//   - no theme may sit on more than `THEME_MAX_SHARE` of the shelf — a theme on
//     40 % of the books relates half the library to the other half;
//   - no book may end up with zero themes — it would print an empty "related"
//     block, the one thing a note page must not do.
// `THEME_MIN_DF` is the opposite edge: a matcher that fires on a single book
// names a shelf of one, and is a typo or a dead rule.

import type { Locale } from './i18n';

export interface LibraryTheme {
  id: string;
  /** Russian label, the shelf's own language. */
  label: string;
  /** EN label for `/en/library/`. */
  labelEn: string;
  /** FR label for `/fr/library/`. */
  labelFr: string;
  /** One regex, RU and EN alternations together. The haystack is folded
   *  (`foldLibraryText`), so every Cyrillic needle is written with `е`. */
  match: RegExp;
}

export const LIBRARY_THEMES: LibraryTheme[] = [
  {
    id: 'systems',
    label: 'системное мышление',
    labelEn: 'systems thinking',
    labelFr: 'pensée systémique',
    match: /систем|кибернет|обратн\S* связ|\bпетл|подсистем|\bsystem|cybernetic|feedback loop|holistic/,
  },
  {
    id: 'complexity',
    label: 'сложность и хаос',
    labelEn: 'complexity and chaos',
    labelFr: 'complexité et chaos',
    match: /сложност|хаос|антихрупк|нелинейн|эмерджент|самоорганиз|турбулент|\bcomplexit|\bchaos|antifragil|non-?linear|emergent|self-organi/,
  },
  {
    id: 'lean-agile',
    label: 'agile и lean',
    labelEn: 'agile and lean',
    labelFr: 'agile et lean',
    match: /agile|аджайл|скрам|scrum|kanban|канбан|\blean\b|спринт|итерац|бережлив|sprint/,
  },
  {
    id: 'product',
    label: 'продукт',
    labelEn: 'product',
    labelFr: 'produit',
    match: /продукт|roadmap|дорожн\w* карт|дискавери|discovery|\bфич|пользовател|клиент|потребност|\bproduct|user need|\bfeature/,
  },
  {
    id: 'strategy',
    label: 'стратегия и конкуренция',
    labelEn: 'strategy and competition',
    labelFr: 'stratégie et concurrence',
    match: /стратег|конкурент|преимущест|позиционир|\bрын|бизнес-модел|\bstrateg|competit|advantage|business model/,
  },
  {
    id: 'management',
    label: 'менеджмент и операции',
    labelEn: 'management and operations',
    labelFr: 'management et opérations',
    match: /менеджмент|управлен|руководител|менеджер|операцион|организаци\w* труда|консульт|\bmanag|executive|operating model|consult/,
  },
  {
    id: 'culture',
    label: 'культура и ценности',
    labelEn: 'culture and values',
    labelFr: 'culture et valeurs',
    match: /культур|ценност|ритуал|обряд|\bнорм|идентичност|\bcultur|\bvalue[s]?\b|ritual|identit/,
  },
  {
    id: 'change',
    label: 'изменения и трансформация',
    labelEn: 'change and transformation',
    labelFr: 'changement et transformation',
    match: /изменени|трансформац|реорганиз|переход|перемен|инновац|падени|упадок|\bchang|transform|transition|reorgani|innovat|decline/,
  },
  {
    id: 'learning',
    label: 'обучение и практика',
    labelEn: 'learning and practice',
    labelFr: 'apprentissage et pratique',
    match: /обучени|обучающ|\bзнани|навык|практик|рефлекси|\blearn|knowledge|skill|practice|reflect/,
  },
  {
    id: 'thinking',
    label: 'мышление и ментальные модели',
    labelEn: 'thinking and mental models',
    labelFr: 'pensée et modèles mentaux',
    match: /мышлени|ментальн|когнитив|эвристик|заблужд|предубежд|иллюз|изобретат|\bтриз|озарени|незамеченн|самообман|слеп\w* пятн|\bthink|mental model|cognitiv|heuristic|\bbias|blind|self-deception|inventive/,
  },
  {
    id: 'decision',
    label: 'решения и выбор',
    labelEn: 'decisions and choosing',
    labelFr: 'décisions et choix',
    match: /решени|приоритиз|альтернатив|неопределенност|\bdecision|prioriti|trade-?off|uncertaint/,
  },
  {
    id: 'psychology',
    label: 'психология и мотивация',
    labelEn: 'psychology and motivation',
    labelFr: 'psychologie et motivation',
    match: /психолог|мотивац|эмоц|поведени|привыч|установк|\bмотив|\bpsycholog|motivat|emotion|behavio|\bhabit|mindset/,
  },
  {
    id: 'influence',
    label: 'влияние и переговоры',
    labelEn: 'influence and negotiation',
    labelFr: 'influence et négociation',
    match: /переговор|влияни|убежд|убедительн|аргумент|манипул|пресуппоз|несоглас|статус-кво|\bnegotiat|influenc|persuas|\bargument|pre-?suasion|dissent|status quo/,
  },
  {
    id: 'communication',
    label: 'разговор и обратная связь',
    labelEn: 'conversation and feedback',
    labelFr: 'conversation et retour',
    // Two deliberate omissions, both measured. «Обратная связь» means the
    // interpersonal feedback of a hard conversation *and* the feedback loop of
    // cybernetics, so it put «Кибернетику» and «Проект Феникс» next to
    // «Радикальную прямоту» — `systems` owns the loop. Bare «разговор» is
    // ordinary prose in a 50-word blurb («разговор с наставником» in «Цель»,
    // «для разговора о масштабе» in «Scaling Lean»), so the needle only keeps
    // the constructions where the conversation *is* the subject.
    match: /трудн\S* разговор|ключев\S* разговор|диалог|неудобн\S* прямо|прямот|фидбек|сторител|выступлени|презентаци|публичн\w* реч|наблюдени\S* без оценк|difficult conversation|crucial conversation|\bdialogue|listen|storytell|\bfeedback|public speaking|presentation|candou?r/,
  },
  {
    id: 'teams',
    label: 'команды и конфликты',
    labelEn: 'teams and conflict',
    labelFr: 'équipes et conflits',
    match: /команд|конфликт|довери|коучинг|фасилитац|совещан|сотруднич|дающ|берущ|взаимност|\bteam|conflict|\btrust\b|coach|facilitat|meeting|collaborat|giver|taker|reciprocit/,
  },
  {
    id: 'execution',
    label: 'процесс и поток',
    labelEn: 'process and flow',
    labelFr: 'processus et flux',
    match: /процесс|\bпоток|качеств|devops|развертыва|поставк|производств|ограничен|узк\w* мест|\bprocess|\bflow\b|quality|delivery|production|constraint|bottleneck/,
  },
  {
    id: 'philosophy',
    label: 'философия и смысл',
    labelEn: 'philosophy and meaning',
    labelFr: 'philosophie et sens',
    match: /философ|смысл|этик|эволюц|сознани|биолог|человеческ\w* природ|реальност|\bphilosoph|\bmeaning|ethic|evolution|conscious|biolog|human nature|reality/,
  },
  {
    id: 'evidence',
    label: 'данные и эксперименты',
    labelEn: 'evidence and experiments',
    labelFr: 'données et expérimentations',
    match: /метрик|измер|эксперимент|\bданн|гипотез|исследован|доказательн|эмпирич|\bmetric|measur|experiment|\bdata\b|hypothes|research|evidence|empiric/,
  },
];

/** Ids in declaration order — the order a page prints chips in. */
export const LIBRARY_THEME_IDS = LIBRARY_THEMES.map((theme) => theme.id);

/** A theme on more than this share of the shelf relates the library to itself.
 *  Calibrated against the first draft, whose `thinking` matcher sat on 61 of 154
 *  (40 %) — the same failure mode as the `ai` tag in `lib/talks-related.ts`. */
export const THEME_MAX_SHARE = 0.3;

/** A matcher that fires once names a shelf of one: it is a typo, not a theme. */
export const THEME_MIN_DF = 2;

const THEME_BY_ID = new Map(LIBRARY_THEMES.map((theme) => [theme.id, theme]));

/** Case-, ё- and dash-folded haystack. Both the title and the blurb go through
 *  it, in the same call, so a matcher cannot accidentally see one but not the
 *  other. */
export function foldLibraryText(value: string): string {
  return value
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[—–]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Theme ids a title + blurb support, in declaration order. */
export function themesOf(title: string, blurb: string): string[] {
  const hay = foldLibraryText(`${title} ${blurb}`);
  return LIBRARY_THEMES.filter((theme) => theme.match.test(hay)).map((theme) => theme.id);
}

export function themeLabel(id: string, lang: Locale): string {
  const theme = THEME_BY_ID.get(id);
  if (!theme) return id;
  if (lang === 'fr') return theme.labelFr;
  return lang === 'en' ? theme.labelEn : theme.label;
}
