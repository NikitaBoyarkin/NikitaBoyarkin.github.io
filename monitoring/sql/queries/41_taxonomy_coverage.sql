-- title: Здоровье: покрытие разметки по неделям
-- description: Доля pageview без site и без locale — индикатор дрейфа super properties.
-- section: health
-- display: ActionsLineGraph
-- date_range: -90d

SELECT
    toStartOfWeek(timestamp, 1) AS week,
    count() AS pageviews,
    countIf(coalesce(toString(properties.site), '') = '') AS missing_site,
    countIf(coalesce(toString(properties.locale), '') = '') AS missing_locale,
    round(countIf(coalesce(toString(properties.site), '') = '') / count(), 3) AS share_missing_site
FROM events
WHERE event = '$pageview'
  AND timestamp >= now() - INTERVAL 90 DAY
  AND {filters}
GROUP BY week
ORDER BY week DESC
LIMIT 200
