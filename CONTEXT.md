# Portfolio Site (NikitaBoyarkin.github.io)

Персональный портфолио-сайт продуктового/data-аналитика: статический Astro, GitHub Pages, PostHog-аналитика. Этот контекст описывает язык конверсионной поверхности главной, CTA и метрик трафика.

Системные термины (членство, доктрина, воронка найма, позиционирование) переехали в корневой контекст `../CONTEXT.md`; термины Volta — в `../volta-banking/CONTEXT.md`. См. таблицу в конце файла.

## Конверсионная поверхность

**Capabilities surface**:
Конверсионная «concrete»-поверхность главной, показывающая конкретные результаты (не абстрактные бейджи). Исторически — CapabilitiesGrid (удалён, ADR-0001); сейчас — featured project card + bento + доска проектов.
_Avoid_: skill grid, capabilities grid, бейджи навыков

**Featured project**:
Карточка флагманского кейса в hero (сейчас Volta Neobank — публичный `volta-banking`), несущая основной «concrete»-сигнал главной. Событие `featured_project`. С 16.09 флагман должен указывать на публичное репо (приватные репо не занимают featured-позицию).
_Avoid_: hero project, showcase card

**Bento**:
Сетка секций главной под hero: CareerSnapshot, Stack, ReadingBlock. События `bento_stack`/`bento_library`.
_Avoid_: bento grid (только имя секции), dashboard

**Shelf tile**:
Плитка источника в `ReadingBlock`: монограмма, метка «kind · status», название, автор и — если у источника есть URL — внешняя ссылка рядом (не внутри: вложенный `<a>` невалиден). События `library_tile` (переход на страницу источника) и `source_external` (уход на внешний URL).
_Avoid_: book card, library item

**Source kind**:
Закрытый набор: `book`, `course`, `paper`, `talk`. Источник истины — `SOURCE_KINDS` в `src/lib/source.ts`; Zod-схема берёт значения оттуда, тесты — тоже, поэтому набор нельзя расширить в одном месте.
_Avoid_: type, category, tag

**Source status**:
Закрытый набор: `reading`, `reference`, `done`. Ровно одна запись на полке может быть `reading` — именно её показывает строка «Читаю:» на `/about#now` (`NowReading`), а не отдельно набранный текст.
_Avoid_: progress, state

**Applied in**:
Поле, связывающее источник с проектом, где он применился. Деривативное: страница источника собирается из тела заметки, отдельного поля в frontmatter нет — расхождение невозможно.
_Avoid_: used_in, projects

**About dashboard**:
`/about` (RU и EN) как одностраничный дашборд: секции сгруппированы в 5 клиентских вкладок (`role=tab`/`tabpanel`), так что вся информация страницы доступна по одному URL. Id вкладок: `profile` (Кто я / How I work / Опыт), `now` (Сейчас / Локация), `value` (Чем могу быть полезен), `work` (Как со мной работать), `stack` (Стек / Активность). Легаси-якоря резолвятся в свою вкладку. Без JS все панели видны (правило `<noscript>`), а tablist скрыт.
_Avoid_: about page (страница целиком), about sections, tabs

## Поиск и обзор

**QuickFind**:
Панель поиска в шапке сайта (`SearchBox.astro`), открывается кликом или `/`. Ищет по телам страниц через **Search engine**, показывает до 8 строк, Enter ведёт на полную выдачу в Explorer. События — `search_used` / `search_no_results` / `search_result_click` с `surface: 'header'`.
_Avoid_: search bar, поиск в шапке (как термин), глобальный поиск

**Search engine**:
Pagefind: индекс собирается из готового `dist/` шагом `pagefind --site dist` внутри `bun run build`, грузится в браузер чанками. Источник истины для того, что вообще индексируется — атрибут `data-pagefind-body` (allow-list, ставится пропом `searchType` в `Base.astro`); страница без него в поиск не попадает. Русский и английский — отдельные индексы по `<html lang>`. Основание — ADR-0002.
_Avoid_: движок поиска, поисковый индекс (как файл), Pagefind-сервер (его нет)

**Search record**:
Запись `search-index.json`: тип, локаль, заголовок, описание, теги, дата. Отвечает только на «что свежее в этом типе» при пустом запросе (фасетный обзор) и на fuzzy-фолбэк по заголовкам. Тела страниц в ней нет — это работа **Search engine**.
_Avoid_: элемент индекса, карточка поиска, документ

**Explorer**:
`/explorer/?q=` — страница-обзор всех сущностей: один раз грузит `explorer-index.json` и фильтрует/сортирует локально, состояние живёт в URL. Это отдельный продукт (навигация по связям), а не вторая реализация QuickFind.
_Avoid_: поиск, каталог, все результаты (как синоним Explorer)

**Search surface**:
Значение пропа `surface` в событиях поиска, разделяющее входы: `header` (QuickFind), `explorer` (Explorer), `glossary` (фильтр словаря). Без него серии в PostHog сливаются и нельзя сказать, какой вход дал запрос.
_Avoid_: источник, канал, место

## Контакт и CTA

**Hero CTA**:
CTA-строки в hero больше нет (удалена вместе с компонентом `HeroCta`); «concrete»-сигнал hero несёт featured project card (событие `featured_project`). Резюме и `/cv/` удалены с сайта 24.10.2026, поэтому кнопки «CV» нет; контактные CTA — чипы в навигации (`github_footer`, `linkedin_footer`). A/B `hero_cta_variant` снят 13.09.
_Avoid_: hero CTA variant, A/B CTA

**Contact action**:
Любое событие, означающее контакт-инициативу: `github_footer`, `linkedin_footer`, `telegram_footer`, `booking_click`, `linkedin_contact`. Переходы в проекты (`featured_project`, `bento_*`, `headline_all_projects`) контактом НЕ являются. Это click-уровень (что нажали), а не исход контакта — исход ведётся в **Contact stage** (корневой контекст).
_Avoid_: click, conversion event (неспецифично)

## Локализация

**Locale**:
Языковая версия сайта, в которой посетитель читает страницы и навигацию; закрытый набор объявленных локалей. Не настройка профиля и не автоматический перевод на лету.
_Avoid_: язык (как сущность), версия сайта, перевод

**Locale variant**:
Представление одной и той же страницы в конкретной локали, связанное с другими её вариантами как альтернативы. Переключение локали сохраняет текущую страницу и её контекст навигации.
_Avoid_: перевод страницы, копия страницы

**Translation fallback**:
Состояние, когда вариант страницы в выбранной локали ещё не имеет переведённого тела: оболочка локализована, тело показано на исходном языке с явным указанием этого. Не редирект и не 404.
_Avoid_: дефолтный язык, языковый редирект

## Метрики

**Traffic gate**:
Порог ≥100 уник. визитов/90д, ниже которого конверсионные метрики статистически незначимы. Ниже порога конверсия трекается, но не принимаются решения (track-only).
_Avoid_: порог значимости (общий термин)

## Переехавшие термины (указатели)

Разделы не удалены намеренно: сайтовые PRD ссылаются на термины по имени этого файла (`CONTEXT.md` North Star → `docs/prd-volta-structure.md:151`, `CONTEXT.md` red flag class → `docs/prd-volta-structure.md:97`). Указатель разрешает ссылку и называет нового владельца. **Не дочищать.** Основание: ADR-0006 в корне коллекции.

| Термин | Где теперь |
|---|---|
| Portfolio system | `../CONTEXT.md` |
| Red flag (F-флаг) | `../CONTEXT.md` |
| North Star (контакты рекрутёров/мес) | `../CONTEXT.md` |
| Contact stage | `../CONTEXT.md` |
| Staged contacts log | `../CONTEXT.md` |
| Track-only metric | `../CONTEXT.md` |
| Distribution loop | `../CONTEXT.md` |
| Career-change positioning | `../CONTEXT.md` |
| Synthetic-as-feature | `../CONTEXT.md` |
| Project map (Volta) | `../volta-banking/CONTEXT.md` |
| Volta layer | `../volta-banking/CONTEXT.md` |
| Curated hub charts | `../volta-banking/CONTEXT.md` |
