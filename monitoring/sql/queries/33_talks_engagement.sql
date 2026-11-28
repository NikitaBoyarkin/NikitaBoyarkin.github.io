-- title: Контент: вовлечение в доклады
-- description: talk_open → talk_dwell → cta_click по каждому докладу; cta_click без talk_id в него не попадает.
-- section: content
-- display: ActionsTable
-- date_range: -90d

SELECT
    toString(properties.talk_id) AS talk_id,
    countIf(event = 'talk_open') AS opens,
    uniq(if(event = 'talk_open', person_id, NULL)) AS people,
    countIf(event = 'talk_dwell') AS dwell_events,
    countIf(event = 'cta_click') AS cta_clicks
FROM events
WHERE event IN ('talk_open', 'talk_dwell', 'cta_click')
  AND timestamp >= now() - INTERVAL 90 DAY
  AND {filters}
GROUP BY talk_id
ORDER BY opens DESC
LIMIT 200
