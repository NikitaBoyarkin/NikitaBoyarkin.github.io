-- title: Трафик: реферры и класс источника
-- description: Referring domain × initial_referrer_class. Откуда приходят на сайт.
-- section: traffic
-- display: ActionsTable
-- date_range: -90d

SELECT
    coalesce(nullIf(toString(properties.$referring_domain), ''), '(direct)') AS referring_domain,
    coalesce(nullIf(toString(properties.initial_referrer_class), ''), '(unknown)') AS referrer_class,
    count() AS pageviews,
    uniq(person_id) AS visitors
FROM events
WHERE event = '$pageview'
  AND timestamp >= now() - INTERVAL 90 DAY
  AND {filters}
GROUP BY referring_domain, referrer_class
ORDER BY visitors DESC
LIMIT 200
