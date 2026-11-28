-- title: Трафик: UTM-кампании текущего визита
-- description: visit_utm_* по кампаниям и источникам; визиты, посетители, просмотры проектов.
-- section: traffic
-- display: ActionsTable
-- date_range: -90d

SELECT
    coalesce(nullIf(toString(properties.visit_utm_campaign), ''), '(без кампании)') AS campaign,
    coalesce(nullIf(toString(properties.visit_utm_source), ''), '(без источника)') AS source,
    uniq(person_id) AS visitors,
    countIf(event = '$pageview') AS pageviews,
    countIf(event = 'project_viewed') AS project_views
FROM events
WHERE timestamp >= now() - INTERVAL 90 DAY
  AND event IN ('$pageview', 'project_viewed')
  AND {filters}
GROUP BY campaign, source
ORDER BY visitors DESC
LIMIT 200
