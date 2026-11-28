-- title: Здоровье: объём по событиям
-- description: Событий и людей по каждому событию, первое и последнее появление в окне.
-- section: health
-- display: ActionsTable
-- date_range: -30d

SELECT
    event,
    count() AS events,
    uniq(person_id) AS people,
    min(timestamp) AS first_seen,
    max(timestamp) AS last_seen
FROM events
WHERE timestamp >= now() - INTERVAL 30 DAY
  AND {filters}
GROUP BY event
ORDER BY events DESC
LIMIT 300
