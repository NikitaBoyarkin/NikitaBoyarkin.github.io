-- title: Контент: качество поиска
-- description: Запросы с результатами против пустых, клики по результатам — по surface.
-- section: content
-- display: ActionsTable
-- date_range: -90d

SELECT
    coalesce(nullIf(toString(properties.surface), ''), '(none)') AS surface,
    countIf(event = 'search_used') AS searches_with_results,
    countIf(event = 'search_no_results') AS searches_empty,
    countIf(event = 'search_result_click') AS result_clicks,
    round(countIf(event = 'search_result_click') / nullIf(countIf(event = 'search_used'), 0), 3) AS click_through
FROM events
WHERE event IN ('search_used', 'search_no_results', 'search_result_click')
  AND timestamp >= now() - INTERVAL 90 DAY
  AND {filters}
GROUP BY surface
ORDER BY searches_with_results DESC
LIMIT 50
