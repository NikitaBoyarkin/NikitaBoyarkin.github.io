# SQL-аналитика портфолио

HogQL-запросы как **данные**, а не строки внутри Python. Источник истины —
`queries/*.sql`; дашборд «08 · SQL-аналитика» в проекте `451732` собирается из них
командой `sync.py --apply`.

Зачем: до 2026-11-28 HogQL жил только в `monitoring/dashboards/create_dashboards.py`
(`_utm_conversion_sql()`, `_site_split_sql()` и inline-тайлы) — такой запрос нельзя
прочитать, запустить руками или отревьюить в диффе.

## Контракт файла

```sql
-- title: Воронка: главная → проект → контакт
-- description: Последовательная воронка по людям за окно дашборда.
-- section: funnel
-- display: ActionsTable
-- date_range: -90d

WITH ... WHERE timestamp >= now() - INTERVAL 90 DAY AND {filters} ...
```

| Правило | Почему |
|---|---|
| `{filters}` в `WHERE` рядом с `timestamp` | иначе дата-пикер дашборда не двигает тайл (урок дашборда 06) |
| явный `LIMIT` | HogQL молча режет результат на 100 строках |
| `uniq(person_id)`, не `distinct_id` | у человека много distinct_id |
| `if(countIf(cond) = 0, NULL, minIf(timestamp, cond))` | `minIf`/`maxIf` без совпадений отдают 1970-01-01, а не NULL — воронки схлопываются (проверено: 472/419 вместо 20/2) |
| `{{contact_events}}` | список берётся из `CONTACT_EVENTS` в `create_dashboards.py`, не копируется |

`display` — тип визуализации `DataVisualizationNode`: `ActionsLineGraph`,
`ActionsBarValue`, `ActionsTable`, `ActionsStackedBar`.

## Запросы

| id | Файл | Вопрос | display |
|---|---|---|---|
| 10 | `10_traffic_daily.sql` | pageviews и посетители по дням | ActionsLineGraph |
| 11 | `11_top_pages.sql` | топ страниц | ActionsBarValue |
| 12 | `12_sources.sql` | referring domain × класс источника | ActionsTable |
| 13 | `13_utm_campaigns.sql` | UTM-кампании: визиты, посетители, просмотры проектов | ActionsTable |
| 20 | `20_funnel_visit_project_contact.sql` | главная → проект → контакт, с порядком шагов | ActionsTable |
| 21 | `21_time_to_contact.sql` | медиана и p90 времени до контакта | ActionsTable |
| 22 | `22_contact_by_surface.sql` | контактные события × surface × locale | ActionsBarValue |
| 30 | `30_project_views_by_surface.sql` | `project_viewed` по surface | ActionsBarValue |
| 31 | `31_read_depth.sql` | глубина чтения 25/50/75/100 по типу контента | ActionsStackedBar |
| 32 | `32_search_quality.sql` | поиск с результатами vs пустой, CTR результатов | ActionsTable |
| 33 | `33_talks_engagement.sql` | `talk_open` → `talk_dwell` → `cta_click` по докладам | ActionsTable |
| 40 | `40_event_volume.sql` | объём и last_seen по каждому событию | ActionsTable |
| 41 | `41_taxonomy_coverage.sql` | доля pageview без `site`/`locale` по неделям | ActionsLineGraph |
| 42 | `42_bot_traffic.sql` | `$virt_traffic_type` и имена ботов | ActionsBarValue |

## Команды

```bash
set -a && source monitoring/.env && set +a   # нужен personal API key (phx_...)

python3 run.py --list                        # инвентарь
python3 run.py --list --csv                  # инвентарь одной таблицей id,section,title
python3 run.py --run 20 --days 90            # один запрос в таблицу
python3 run.py --run 20 --csv                # CSV: строка заголовка + данные
python3 run.py --run all --json              # все, JSON
python3 sync.py                              # dry-run: что будет создано (ключ не нужен)
python3 sync.py --apply                      # создать/обновить дашборд и тайлы
python3 sync.py --verify                     # read-only прогон сохранённых запросов
```

`sync.py --apply` идемпотентен по тому, что собирает `render()`: **(SQL, description,
display, date_range)**. Изменённое `-- description:`, `-- display:` или `-- date_range:`
в файле доезжает до тайла тем же `PATCH`, что и SQL. `-- title:` — ключ синка: два файла
с одинаковым заголовком или файл без `-- title:` останавливают прогон с exit ≠ 0 и списком
файлов. Идемпотентность держится на том, что PostHog возвращает `display` и
`source.filters.dateRange` в том же виде, в каком их отправили.

`--run all --csv` — **не одна таблица**: блок на запрос, каждый начинается строкой
заголовка, где первый столбец `query_id`, дальше столбцы этого запроса. Схемы у запросов
разные, поэтому `pandas.read_csv` на таком файле падает (`Expected 3 fields ... saw 4`) —
читайте через `csv.reader` и разбиение по строкам, где первая колонка `query_id`.
Одиночный `--run <id> --csv` печатает просто заголовок + данные, без `query_id`.

`POSTHOG_API_KEY` в шелле по умолчанию — `phc_...` (project token). Для API нужен
`phx_...`; оба скрипта проверяют префикс и падают с подсказкой, а не с 401.

## Отличия от нативных дашбордов

Дашборд — контрольный SQL-слой, а не замена существующих: «01 · Трафик»,
«02 · Воронка», «05 · Здоровье аналитики» остаются на нативных `TrendsQuery` /
`FunnelsQuery` с их стандартными определениями. Здесь те же вопросы считаются
одним SQL, который можно прочитать и отревьюить.

## Ограничения

- `run.py` подставляет окно само и заменяет `{filters}` на `1 = 1` — тест-аккаунты
  в ручном прогоне не отфильтрованы. Дашборд фильтрует их штатно.
- `CONTACT_EVENTS` содержит имена, которых нет в таксономии 30 дней
  (`telegram_header`, `linkedin_contact`, `value_github`): общий список не
  переписывается здесь, а `42`/`40` показывают реальную картину.
- Порядок тайлов на дашборде PostHog раскладывает сам (`layouts: {}`); ручная
  сетка — через `dashboard-update`, если понадобится.
