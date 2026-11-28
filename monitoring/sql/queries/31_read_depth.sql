-- title: Контент: глубина чтения
-- description: События read_depth по порогам 25/50/75/100 и типу контента.
-- section: content
-- display: ActionsStackedBar
-- date_range: -90d

SELECT
    coalesce(nullIf(toString(properties.content_type), ''), '(none)') AS content_type,
    toInt(properties.depth) AS depth_threshold,
    count() AS events,
    uniq(person_id) AS people
FROM events
WHERE event = 'read_depth'
  AND timestamp >= now() - INTERVAL 90 DAY
  AND {filters}
GROUP BY content_type, depth_threshold
ORDER BY content_type, depth_threshold
LIMIT 500
