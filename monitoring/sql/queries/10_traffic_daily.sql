-- title: Трафик: просмотры и посетители по дням
-- description: Pageviews и уникальные посетители по дням. Базовая линия трафика.
-- section: traffic
-- display: ActionsLineGraph
-- date_range: -90d

SELECT
    toDate(timestamp) AS day,
    count() AS pageviews,
    uniq(person_id) AS visitors
FROM events
WHERE event = '$pageview'
  AND timestamp >= now() - INTERVAL 90 DAY
  AND {filters}
GROUP BY day
ORDER BY day DESC
LIMIT 5000
