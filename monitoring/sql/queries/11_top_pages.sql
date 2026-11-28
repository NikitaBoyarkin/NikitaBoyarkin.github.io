-- title: Трафик: топ страниц
-- description: Самые просматриваемые пути за окно дашборда. Вход в контент.
-- section: traffic
-- display: ActionsBarValue
-- date_range: -90d

SELECT
    toString(properties.$pathname) AS path,
    count() AS pageviews,
    uniq(person_id) AS visitors
FROM events
WHERE event = '$pageview'
  AND timestamp >= now() - INTERVAL 90 DAY
  AND {filters}
GROUP BY path
ORDER BY pageviews DESC
LIMIT 100
